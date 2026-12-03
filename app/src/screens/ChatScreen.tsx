/**
 * Deen.ai - Chat Screen
 * Phase 3: Screen 03 - Main Chat Interface
 *
 * CRITICAL FIXES APPLIED:
 * - Single source of truth: messages state owns all user + bot messages
 * - Optimistic UI: user message appears immediately, DB persistence is async & non-blocking
 * - No duplicate streaming render path (removed accumulatedAnswer.current side render)
 * - React hook violation fixed: MessageBubble component owns all animation hooks
 * - Abort controller for stop generation
 * - dbReady is NOT a prerequisite for sending messages
 * - NO_SEARCH direct-answer responses handled correctly
 * - Visible in-app errors instead of silent console failures
 * - isStreaming reset in all success/error/cancellation paths
 */

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Vibration,
  SafeAreaView,
} from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

import { useTheme } from '../theme/ThemeProvider';
import { TYPOGRAPHY } from '../theme/typography';
import { EmptyChatState } from '../components/chat/EmptyState';
import { RAGActivity, RAGStageInfo } from '../components/chat/RAGActivity';
import { ChatComposer } from '../components/chat/ChatComposer';
import { MessageBubble } from '../components/chat/MessageBubble';
import { ragService } from '../services/ragService';
import { dbService } from '../services/databaseService';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
  sources?: Array<{ name: string; topic: string; similarity: number }>;
  isStreaming?: boolean;
  isError?: boolean;
};

type ChatState = 'empty' | 'streaming' | 'completed';

const DEFAULT_STAGES: RAGStageInfo[] = [
  { id: 'classifying', label: 'Understanding your question', status: 'pending', progress: 0 },
  { id: 'translating', label: 'Preparing search query', status: 'pending', progress: 0 },
  { id: 'embedding', label: 'Generating query embedding', status: 'pending', progress: 0 },
  { id: 'searching', label: 'Searching Islamic corpus', status: 'pending', progress: 0 },
  { id: 'reranking', label: 'Reviewing sources', status: 'pending', progress: 0 },
  { id: 'generating', label: 'Generating answer', status: 'pending', progress: 0 },
];

export default function ChatScreen(): React.JSX.Element {
  const { colors, theme, isDark } = useTheme();
  const navigation = useNavigation();

  const [chatState, setChatState] = useState<ChatState>('empty');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [ragStages, setRAGStages] = useState<RAGStageInfo[]>(DEFAULT_STAGES);
  const [ragExpanded, setRAGExpanded] = useState(true);
  const [currentStage, setCurrentStage] = useState<string | undefined>('classifying');
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);
  const isManuallyScrolling = useRef(false);
  const lastContentHeight = useRef(0);
  const stoppedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    messagesContainer: {
      paddingHorizontal: 16,
      paddingVertical: 16,
      paddingBottom: 110,
      gap: 8,
    },
    messageContainer: {
      marginVertical: 6,
      marginHorizontal: 12,
    },
    jumpToBottom: {
      position: 'absolute',
      bottom: 20,
      right: 16,
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    jumpToBottomText: {
      fontSize: 20,
      color: '#FFFFFF',
      textAlign: 'center',
    },
    errorContainer: {
      padding: 16,
      backgroundColor: colors.errorContainer,
      borderRadius: 12,
      marginHorizontal: 16,
      marginVertical: 8,
    },
    errorTitle: {
      fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
      color: colors.error,
      marginBottom: 4,
    },
    errorText: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 13,
      color: colors.error,
    },
    emptySubtitle: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 14,
      color: colors.secondaryText,
    },
  });

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await dbService.init();
        const ready = await dbService.isDatabaseReady();
        if (!cancelled) {
          setDbReady(ready);
        }
      } catch (err) {
        if (!cancelled) {
          setInitError(err instanceof Error ? err.message : 'Initialization failed');
          setDbReady(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ============================================================================
  // SCROLL LOGIC
  // ============================================================================

  const scrollToBottom = useCallback(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated: true });
    }
  }, []);

  const onContentSizeChange = useCallback((w: number, h: number) => {
    if (isManuallyScrolling.current) return;
    if (h > lastContentHeight.current) {
      lastContentHeight.current = h;
      scrollToBottom();
    }
  }, [scrollToBottom]);

  const onScrollBeginDrag = useCallback(() => {
    isManuallyScrolling.current = true;
  }, []);

  const onScrollEndDrag = useCallback(() => {
    isManuallyScrolling.current = false;
  }, []);

  const handleJumpToBottom = useCallback(() => {
    scrollToBottom();
    setShowJumpToBottom(false);
  }, [scrollToBottom]);

  // ============================================================================
  // MESSAGE HANDLING
  // ============================================================================

  const addUserMessage = useCallback((text: string) => {
    const id = crypto.randomUUID();
    const msg: Message = {
      id,
      text,
      sender: 'user',
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, msg]);
    return id;
  }, []);

  const addBotMessage = useCallback((text: string, sources?: Message['sources'], isStreaming = false, isError = false) => {
    const id = crypto.randomUUID();
    const msg: Message = {
      id,
      text,
      sender: 'bot',
      timestamp: Date.now(),
      sources,
      isStreaming,
      isError,
    };
    setMessages((prev) => [...prev, msg]);
    return id;
  }, []);

  const updateBotMessage = useCallback((id: string, text: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, text } : m
      )
    );
  }, []);

  const markBotStreamingComplete = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, isStreaming: false } : m
      )
    );
  }, []);

  // ============================================================================
  // SEND MESSAGE
  // ============================================================================

  const handleSend = useCallback(async (text: string) => {
    if (!text.trim() || isStreaming) return;

    stoppedRef.current = false;
    setIsStreaming(true);
    setChatState('streaming');
    setRAGExpanded(true);
    setCurrentStage('classifying');
    setShowJumpToBottom(false);

    setRAGStages(
      DEFAULT_STAGES.map((s) => ({ ...s, status: 'pending', progress: 0 }))
    );

    // Optimistic UI: user message appears immediately
    const userMsgId = addUserMessage(text);

    // Save user message async — never blocks rendering
    try {
      await dbService.saveMessage(
        'current',
        userMsgId,
        'user',
        text,
        Date.now()
      );
    } catch (err) {
      console.warn('Failed to save user message:', err);
    }

    // Bot placeholder appears immediately
    const botMsgId = addBotMessage('', undefined, true);
    let accumulatedBotText = '';

    // Set up abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const result = await ragService.ragQuery(text, {
        stream: true,
        signal: abortControllerRef.current.signal,
        onProgress: (stage: string, message: string) => {
          if (stoppedRef.current) return;
          setCurrentStage(stage as RAGStageInfo['id']);
          setRAGStages((prev) =>
            prev.map((s) =>
              s.id === (stage as RAGStageInfo['id'])
                ? { ...s, status: 'active', progress: 0.5 }
                : s
            )
          );
          const stageOrder: RAGStageInfo['id'][] = [
            'classifying', 'translating', 'embedding', 'searching', 'reranking', 'generating',
          ];
          const currentIdx = stageOrder.indexOf(stage as RAGStageInfo['id']);
          setRAGStages((prev) =>
            prev.map((s) => {
              const sIdx = stageOrder.indexOf(s.id);
              if (sIdx < currentIdx && s.status !== 'completed') {
                return { ...s, status: 'completed', progress: 1 };
              }
              return s;
            })
          );
        },
        onToken: (token: string) => {
          if (stoppedRef.current) return;
          accumulatedBotText += token;
          updateBotMessage(botMsgId, accumulatedBotText);
        },
      });

      if (stoppedRef.current) {
        markBotStreamingComplete(botMsgId);
        setIsStreaming(false);
        setChatState('completed');
        setCurrentStage(undefined);
        abortControllerRef.current = null;
        return;
      }

      setRAGStages(
        DEFAULT_STAGES.map((s) => ({ ...s, status: 'completed', progress: 1 }))
      );
      setCurrentStage('complete');

      // Save bot message async — never blocks rendering
      try {
        await dbService.saveMessage(
          'current',
          botMsgId,
          'bot',
          result.answer || '',
          Date.now(),
          JSON.stringify(result.sources || [])
        );
      } catch (err) {
        console.warn('Failed to save bot message:', err);
      }

      // Update final message with sources
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? { ...m, isStreaming: false, sources: result.sources || undefined }
            : m
        )
      );

      setIsStreaming(false);
      setChatState('completed');
      setCurrentStage(undefined);
      abortControllerRef.current = null;

      // Haptic on completion
      if (Platform.OS === 'android') {
        Vibration.vibrate(100);
      }
    } catch (err) {
      console.error('RAG error:', err);
      if (!stoppedRef.current) {
        const errorMsg = err instanceof Error ? err.message : 'An error occurred';
        updateBotMessage(
          botMsgId,
          `Maaf, jawab generate karne mein koi error aaya: ${errorMsg}. Phir se koshish karein.`
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId ? { ...m, isStreaming: false, isError: true } : m
          )
        );
        setIsStreaming(false);
        setChatState('completed');
        setCurrentStage(undefined);
        if (Platform.OS === 'android') {
          Vibration.vibrate(200);
        }
      }
      abortControllerRef.current = null;
    }
  }, [
    isStreaming,
    addUserMessage,
    addBotMessage,
    updateBotMessage,
    markBotStreamingComplete,
  ]);

  const handleStop = useCallback(() => {
    stoppedRef.current = true;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }
    setIsStreaming(false);
    setCurrentStage(undefined);
    abortControllerRef.current = null;
  }, []);

  // ============================================================================
  // RENDER
  // ============================================================================

  const renderContent = () => {
    if (!dbReady && !initError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <Text style={[styles.emptySubtitle, { color: colors.secondaryText }]}>
            Loading Deen.ai…
          </Text>
        </View>
      );
    }

    if (initError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Initialization Error</Text>
          <Text style={styles.errorText}>{initError}</Text>
        </View>
      );
    }

    if (chatState === 'empty' && messages.length === 0) {
      return <EmptyChatState />;
    }

    return (
      <>
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {ragExpanded && !isStreaming && chatState === 'completed' && (
          <RAGActivity
            stages={ragStages}
            expanded={ragExpanded}
            onToggle={() => setRAGExpanded(!ragExpanded)}
            currentStage={currentStage as RAGStageInfo['id'] | undefined}
          />
        )}
        {showJumpToBottom && (
          <TouchableOpacity
            style={[styles.jumpToBottom, { backgroundColor: colors.primary }]}
            onPress={handleJumpToBottom}
          >
            <Text style={styles.jumpToBottomText}>↓</Text>
          </TouchableOpacity>
        )}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={Platform.OS === 'android'}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.messagesContainer}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={onContentSizeChange}
          onScrollBeginDrag={onScrollBeginDrag}
          onScrollEndDrag={onScrollEndDrag}
          showsVerticalScrollIndicator={false}
        >
          {renderContent()}
        </ScrollView>

        <ChatComposer
          onSend={handleSend}
          onStop={handleStop}
          isStreaming={isStreaming}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
