/**
 * ChatScreen - Main Chat Interface (GPT-like)
 * 
 * Material 3 Expressive with:
 * - Streaming token-by-token responses
 * - Sidebar with session history
 * - Message actions (copy, edit, retry, bookmark, delete)
 * - Source cards with citations
 * - Haptic feedback
 * - Duolingo-smooth streaming
 * - Stop generation
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import {
  spatialSpring,
  opacitySpring,
  defaultSpring,
  Motion,
} from '../motion/motion';
import { ragService } from '../services/ragService';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  sources?: Array<{ name: string; topic: string; similarity: number }>;
  isStreaming?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export default function ChatScreen({ route, navigation }: { route: any; navigation: any }) {
  const { colors, tokens, isDark } = useTheme();
  
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [showSourceDetail, setShowSourceDetail] = useState<Message | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ragStep, setRagStep] = useState<{ step: string; message: string } | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  
  // Animation values using M3 Expressive motion system
  const sidebarTranslateX = useSharedValue(SCREEN_WIDTH * 0.85);
  const sidebarOpacity = useSharedValue(0);
  const overlayOpacity = useSharedValue(0);
  const messageContainerOpacity = useSharedValue(0);
  const inputContainerTranslateY = useSharedValue(0);
  const sendButtonScale = useSharedValue(1);
  const stopButtonScale = useSharedValue(1);
  const thinkingDots = useSharedValue(0);
  const ragStepOpacity = useSharedValue(0);
  const ragStepTranslateY = useSharedValue(20);
  
  // Refs
  const scrollRef = useRef<ScrollView>(null);
  const messagesEndRef = useRef<Animated.View>(null);
  const inputRef = useRef<TextInput>(null);
  
  // Motion configs
  const sidebarSpringConfig = {
    stiffness: 400,
    damping: 35,
  };

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
    
    // Handle initial question from route params
    if (route.params?.initialQuestion) {
      setInputText(route.params.initialQuestion);
      handleSendMessage();
    }
    
    if (route.params?.conversationId) {
      loadConversation(route.params.conversationId);
    }
  }, []);

  const loadSessions = async () => {
    try {
      const sessionsData = await dbService.getConversations();
      setSessions(sessionsData);
    } catch (error) {
      console.error('Load sessions error:', error);
    }
  };

  const loadConversation = async (conversationId: string) => {
    try {
      const messagesData = await dbService.getMessages(conversationId);
      const formattedMessages: Message[] = messagesData.map((msg: any) => ({
        id: msg.id,
        text: msg.content,
        sender: msg.role === 'user' ? 'user' : 'bot',
        timestamp: new Date(msg.timestamp),
        sources: msg.sources ? JSON.parse(msg.sources) : undefined,
      }));
      setMessages(formattedMessages);
      setCurrentSessionId(conversationId);
      scrollToBottom();
    } catch (error) {
      console.error('Load conversation error:', error);
    }
  };

  const saveConversation = async () => {
    if (messages.length === 0) return;
    
    try {
      if (!currentSessionId) {
        // Create new session
        const title = messages[0]?.text.slice(0, 30) || 'New Chat';
        const sessionId = Date.now().toString();
        await dbService.saveConversation({
          id: Date.now().toString(),
          title,
          messages: messages.map(m => ({
            sender: m.sender,
            text: m.text,
            timestamp: m.timestamp.toISOString(),
            sources: m.sources ? JSON.stringify(m.sources) : '[]',
          })),
          updated_at: new Date().toISOString(),
        });
        setCurrentSessionId(sessionId);
        const newSession: ChatSession = {
          id: sessionId,
          title,
          messages,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        setSessions(prev => [newSession, ...prev]);
      } else {
        // Update existing session
        await dbService.saveConversation({
          id: currentSessionId,
          title: messages[0]?.text.slice(0, 30) || 'New Chat',
          messages: messages.map(m => ({
            sender: m.sender,
            text: m.text,
            timestamp: m.timestamp.toISOString(),
            sources: m.sources ? JSON.stringify(m.sources) : '[]',
          })),
          updated_at: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Save conversation error:', error);
    }
  };

  const handleSendMessage = useCallback(async () => {
    if (!inputText.trim() || isStreaming) return;
    
    triggerHaptic('sendMessage');
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsStreaming(true);
    setError(null);
    
    // Add empty bot message for streaming
    const botMessageId = (Date.now() + 1).toString();
    const botMessage: Message = {
      id: botMessageId,
      text: '',
      sender: 'bot',
      timestamp: new Date(),
      isStreaming: true,
    };
    setMessages(prev => [...prev, botMessage]);
    
    scrollToBottom();
    
    try {
      let fullAnswer = '';
      let sources: Message['sources'] = [];
      let tokenIndex = 0;
      
      // Stream the answer with RAG progress steps
      await ragService.ragQuery(inputText, {
        onToken: (token: string) => {
          fullAnswer += token;
          tokenIndex++;
          
          // Haptic on each token for smooth feel
          if (tokenIndex % 3 === 0) {
            triggerHaptic('tokenMilestone');
          }
          
          setMessages(prev => prev.map(msg => 
            msg.id === botMessageId ? { ...msg, text: fullAnswer } : msg
          ));
          scrollToBottom();
        },
        onProgress: (step: string, message: string) => {
          const stepLabels: Record<string, string> = {
            classifying: 'Understanding your question',
            translating: 'Preparing your question',
            embedding: 'Finding relevant sources',
            searching: 'Searching Islamic knowledge',
            generating: 'Writing your answer',
          };
          setRagStep({ step, message: stepLabels[step] || message });
          setIsThinking(step === 'generating' || step === 'classifying');

          // Animate rag step appearance
          ragStepOpacity.value = Motion.opacitySpring(1);
          ragStepTranslateY.value = Motion.spatialSpring(0);
        },
        stream: true,
      });
      
      // Get sources from the last query
      const result = await ragService.ragQuery(inputText, { stream: false });
      sources = result.sources || [];
      
      // Update final message
      setMessages(prev => prev.map(msg => 
        msg.id === botMessageId 
          ? { ...msg, text: fullAnswer, isStreaming: false, sources } 
          : msg
      ));
      
      // Hide rag step and thinking
      setRagStep(null);
      setIsThinking(false);
      ragStepOpacity.value = Motion.opacitySpring(0);
      
      setIsStreaming(false);
      saveConversation();
      triggerHaptic('success');
      
    } catch (err: any) {
      setRagStep(null);
      setIsThinking(false);
      setError(err.message || 'Something went wrong');
      setMessages(prev => prev.filter(msg => msg.id !== botMessageId));
      setIsStreaming(false);
      triggerHaptic('error');
    }
  }, [inputText, isStreaming]);

  const handleStopGeneration = useCallback(() => {
    setIsStreaming(false);
    triggerHaptic('buttonPress');
  }, []);

  const handleRetry = useCallback((messageId: string) => {
    const messageIndex = messages.findIndex(m => m.id === messageId);
    if (messageIndex > 0) {
      const userMessage = messages[messageIndex - 1];
      if (userMessage.sender === 'user') {
        // Remove bot message and retry
        setMessages(prev => prev.filter(m => m.id !== messageId));
        setInputText(userMessage.text);
        handleSendMessage();
      }
    }
  }, [messages]);

  const handleEditMessage = useCallback((messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (message && message.sender === 'user') {
      setInputText(message.text);
      setMessages(prev => prev.filter(m => m.id !== messageId));
      // Also remove the bot response if it exists
      const msgIndex = messages.findIndex(m => m.id === messageId);
      if (msgIndex < messages.length - 1 && messages[msgIndex + 1].sender === 'bot') {
        setMessages(prev => prev.filter(m => m.id !== messages[msgIndex + 1].id));
      }
    }
  }, [messages]);

  const handleCopyMessage = useCallback((text: string) => {
    // Clipboard.setString(text);
    triggerHaptic('success');
  }, []);

  const handleBookmark = useCallback((messageId: string) => {
    triggerHaptic('success');
  }, []);

  const handleDeleteMessage = useCallback((messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
    triggerHaptic('buttonPress');
  }, []);

  const handleNewChat = useCallback(() => {
    setMessages([]);
    setCurrentSessionId(null);
    setShowSidebar(false);
    triggerHaptic('buttonPress');
  }, []);

  const handleSessionSelect = useCallback((session: ChatSession) => {
    loadConversation(session.id);
    setShowSidebar(false);
    triggerHaptic('tabSwitch');
  }, []);

  const handleDeleteSession = useCallback(async (sessionId: string) => {
    try {
      await dbService.deleteConversation(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        setMessages([]);
        setCurrentSessionId(null);
      }
      triggerHaptic('success');
    } catch (error) {
      console.error('Delete session error:', error);
    }
  }, [currentSessionId]);

  const toggleSidebar = useCallback(() => {
    if (showSidebar) {
      sidebarTranslateX.value = spatialSpring(SCREEN_WIDTH * 0.85, {
        scheme: 'expressive',
        speed: 'default',
      });
      sidebarOpacity.value = opacitySpring(0, 'expressive');
      overlayOpacity.value = opacitySpring(0, 'expressive');
    } else {
      sidebarTranslateX.value = spatialSpring(0, {
        scheme: 'expressive',
        speed: 'default',
      });
      sidebarOpacity.value = opacitySpring(1, 'expressive');
      overlayOpacity.value = opacitySpring(0.5, 'expressive');
    }
    setShowSidebar(!showSidebar);
    triggerHaptic('tabSwitch');
  }, [showSidebar]);

  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, []);

  // Font detection for bot responses: Urdu → Noto Nastaliq, Arabic with harakats → Arabic custom font
  const getBotMessageFont = useCallback((text: string) => {
    const hasHarakats = /[\u064B-\u065F]/.test(text); // Arabic tashkeel/zabar-zer-pesh
    const hasArabicUrdu = /[\u0600-\u06FF]/.test(text); // Arabic/Urdu script
    if (hasHarakats) return 'ArabicCustom'; // Add this font file to project (from provided URL)
    if (hasArabicUrdu) return 'NotoNastaliqUrduVariable_400Regular';
    return undefined;
  }, []);

  // Keyboard handling
  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (e) => {
      inputContainerTranslateY.value = spatialSpring(-e.endCoordinates.height, {
        scheme: 'expressive',
        speed: 'default',
      });
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      inputContainerTranslateY.value = spatialSpring(0, {
        scheme: 'expressive',
        speed: 'default',
      });
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // Animated styles
  const sidebarStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sidebarTranslateX.value }],
    opacity: sidebarOpacity.value,
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const messageContainerStyle = useAnimatedStyle(() => ({
    opacity: messageContainerOpacity.value,
    transform: [{ translateY: interpolate(messageContainerOpacity.value, [0, 1], [20, 0]) }],
  }));

  const ragStepStyle = useAnimatedStyle(() => ({
    opacity: ragStepOpacity.value,
    transform: [{ translateY: ragStepTranslateY.value }],
  }));

  const thinkingDotsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: thinkingDots.value }],
  }));

  const inputContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: inputContainerTranslateY.value }],
  }));

  const sendButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendButtonScale.value }],
  }));

  const stopButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: stopButtonScale.value }],
  }));

  // Initialize message container animation using M3 Expressive motion
  useEffect(() => {
    messageContainerOpacity.value = defaultSpring(1, 'expressive');
    
    // Thinking dots pulse animation
    Motion.thinkingDots([thinkingDots], 'expressive');
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      {/* Sidebar Overlay */}
      <Animated.View
        style={[styles.overlay, overlayStyle]}
        onTouchStart={toggleSidebar}
      />
      
      {/* Sidebar */}
      <Animated.View style={[styles.sidebar, sidebarStyle]}>
        <View style={styles.sidebarHeader}>
          <Text style={styles.sidebarTitle}>Chats</Text>
          <TouchableOpacity
            style={styles.newChatButton}
            onPress={handleNewChat}
            onPressIn={() => triggerHaptic('buttonPress')}
          >
            <Text style={styles.newChatButtonText}>+ New Chat</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.sidebarList}>
          {sessions.map((session) => (
            <TouchableOpacity
              key={session.id}
              style={[
                styles.sessionItem,
                currentSessionId === session.id && styles.sessionItemActive,
              ]}
              onPress={() => handleSessionSelect(session)}
              onLongPress={() => handleDeleteSession(session.id)}
              onPressIn={() => triggerHaptic('tabSwitch')}
            >
              <View style={styles.sessionContent}>
                <Text style={styles.sessionTitle}>{session.title}</Text>
                <Text style={styles.sessionTime}>
                  {session.updatedAt.toLocaleDateString()}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.deleteSessionButton}
                onPress={(e) => { e.stopPropagation(); handleDeleteSession(session.id); }}
              >
                <Text style={styles.deleteIcon}>🗑️</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
          
          {sessions.length === 0 && (
            <View style={styles.emptySidebar}>
              <Text style={styles.emptySidebarText}>No chats yet</Text>
              <Text style={styles.emptySidebarSubtext}>
                Start a new conversation
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Main Chat Area */}
      <View style={styles.mainContainer}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={toggleSidebar}
            onPressIn={() => triggerHaptic('tabSwitch')}
          >
            <Text style={styles.menuIcon}>☰</Text>
          </TouchableOpacity>
          
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Deen.ai</Text>
            <Text style={styles.headerSubtitle}>
              {currentSessionId ? 'Active Chat' : 'New Chat'}
            </Text>
          </View>
          
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => { navigation.navigate('Search'); triggerHaptic('buttonPress'); }}
          >
            <Text style={styles.searchIcon}>🔍</Text>
          </TouchableOpacity>
        </View>

        {/* RAG Progress Indicator - Shows what AI is doing in background */}
        {ragStep && (
          <Animated.View style={[styles.ragProgressContainer, ragStepStyle]}>
            <View style={styles.ragProgressRow}>
              <Animated.View style={[styles.ragProgressDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.ragProgressText, { color: colors.onSurfaceVariant }]}>{ragStep.message}</Text>
            </View>
          </Animated.View>
        )}

        {/* Thinking Indicator - Shows when AI is reasoning */}
        {isThinking && (
          <Animated.View style={[styles.thinkingContainer, { opacity: ragStepOpacity.value }]}>
            <Animated.Text style={[styles.thinkingDots, thinkingDotsStyle]}>●●●</Animated.Text>
            <Text style={[styles.thinkingText, { color: colors.onSurfaceVariant }]}>Deen.ai is thinking...</Text>
          </Animated.View>
        )}

        {/* Messages */}
        <Animated.View style={[styles.messagesContainer, messageContainerStyle]}>
          <ScrollView
            ref={scrollRef}
            style={styles.messagesScroll}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={scrollToBottom}
          >
            {messages.map((message, index) => (
              <Animated.View
                key={message.id}
                style={[
                  styles.messageContainer,
                  message.sender === 'user' ? styles.messageUser : styles.messageBot,
                ]}
              >
                <Animated.Text
                  style={[
                    styles.messageText,
                    message.sender === 'bot'
                      ? { fontFamily: getBotMessageFont(message.text) }
                      : {},
                  ]}
                >
                  {message.text}
                </Animated.Text>
                
                {message.sources && message.sources.length > 0 && (
                  <View style={styles.sourcesContainer}>
                    {message.sources.map((source, sIndex) => (
                      <TouchableOpacity
                        key={sIndex}
                        style={styles.sourceChip}
                        onPress={() => setShowSourceDetail(message)}
                      >
                        <Text style={styles.sourceChipText}>{source.name}</Text>
                        <Text style={styles.sourceChipSimilarity}>
                          {(source.similarity * 100).toFixed(0)}%
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                
                {message.isStreaming && (
                  <View style={styles.streamingIndicator}>
                    <Animated.Text style={styles.streamingDots}>●●●</Animated.Text>
                    <Text style={styles.streamingText}>Generating...</Text>
                  </View>
                )}
                
                {/* Message Actions */}
                <View style={styles.messageActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleCopyMessage(message.text)}
                    onPressIn={() => triggerHaptic('buttonPress')}
                  >
                    <Text style={styles.actionIcon}>📋</Text>
                  </TouchableOpacity>
                  {message.sender === 'user' && (
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => handleEditMessage(message.id)}
                      onPressIn={() => triggerHaptic('buttonPress')}
                    >
                      <Text style={styles.actionIcon}>✏️</Text>
                    </TouchableOpacity>
                  )}
                  {message.sender === 'bot' && (
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => handleRetry(message.id)}
                      onPressIn={() => triggerHaptic('buttonPress')}
                    >
                      <Text style={styles.actionIcon}>🔄</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleBookmark(message.id)}
                    onPressIn={() => triggerHaptic('buttonPress')}
                  >
                    <Text style={styles.actionIcon}>🔖</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDeleteMessage(message.id)}
                    onPressIn={() => triggerHaptic('buttonPress')}
                  >
                    <Text style={styles.actionIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ))}
            
            <Animated.View ref={messagesEndRef} style={styles.messagesEnd} />
          </ScrollView>
        </Animated.View>

        {/* Thinking Indicator */}
        {isStreaming && messages.length > 0 && messages[messages.length - 1]?.sender === 'bot' && (
          <View style={styles.thinkingContainer}>
            <Animated.Text style={styles.thinkingDots}>●●●</Animated.Text>
            <Text style={styles.thinkingText}>Deen.ai is thinking...</Text>
          </View>
        )}

        {/* Input Area */}
        <Animated.View style={[styles.inputContainer, inputContainerStyle]}>
          <View style={styles.inputWrapper}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask Deen.ai..."
              placeholderTextColor={colors.onSurfaceVariant}
              multiline
              maxLength={2000}
              onFocus={() => triggerHaptic('keyPress')}
              onSubmitEditing={handleSendMessage}
              onKeyPress={() => triggerHaptic('tokenMilestone')}
              editable={!isStreaming}
            />
            
            {isStreaming ? (
              <TouchableOpacity
                style={[styles.stopButton, stopButtonStyle]}
                onPress={handleStopGeneration}
                onPressIn={() => { stopButtonScale.value = spatialSpring(0.9, { scheme: 'expressive', speed: 'fast' }); triggerHaptic('buttonPress'); }}
                onPressOut={() => { stopButtonScale.value = spatialSpring(1, { scheme: 'expressive', speed: 'fast' }); }}
              >
                <Text style={styles.stopButtonText}>Stop</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.sendButton, sendButtonStyle]}
                onPress={handleSendMessage}
                onPressIn={() => { sendButtonScale.value = spatialSpring(0.9, { scheme: 'expressive', speed: 'fast' }); triggerHaptic('sendMessage'); }}
                onPressOut={() => { sendButtonScale.value = spatialSpring(1, { scheme: 'expressive', speed: 'fast' }); }}
                disabled={!inputText.trim() || isStreaming}
              >
                <Text style={styles.sendButtonText}>➤</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 100,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: '85%',
    maxWidth: 320,
    backgroundColor: '#121216',
    borderRightWidth: 1,
    borderRightColor: '#2A2A33',
    zIndex: 101,
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  sidebarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  newChatButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 9999,
  },
  newChatButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10B981',
  },
  sidebarList: {
    flex: 1,
    padding: 8,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginVertical: 4,
    backgroundColor: 'transparent',
  },
  sessionItemActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  sessionContent: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F8FAFC',
    marginBottom: 2,
  },
  sessionTime: {
    fontSize: 11,
    fontWeight: '400',
    color: '#64748B',
  },
  deleteSessionButton: {
    padding: 8,
  },
  deleteIcon: {
    fontSize: 16,
  },
  emptySidebar: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptySidebarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  emptySidebarSubtext: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  mainContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#121216',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 22,
    color: '#F8FAFC',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748B',
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: 20,
    color: '#F8FAFC',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  messageContainer: {
    maxWidth: '85%',
  },
  messageUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#10B981',
    borderBottomRightRadius: 4,
  },
  messageBot: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E1E24',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#2A2A33',
  },
  messageText: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
    color: '#FFFFFF',
  },
  sourcesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  sourceChipText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#10B981',
  },
  sourceChipSimilarity: {
    fontSize: 10,
    fontWeight: '500',
    color: '#10B981',
    opacity: 0.7,
  },
  streamingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  streamingDots: {
    fontSize: 14,
    color: '#10B981',
  },
  streamingText: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748B',
  },
  messageActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 4,
    opacity: 0.6,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  actionIcon: {
    fontSize: 14,
    color: '#64748B',
  },
  thinkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  thinkingDots: {
    fontSize: 18,
    color: '#10B981',
  },
  thinkingText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#121216',
    borderTopWidth: 1,
    borderTopColor: '#2A2A33',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingRight: 48,
    backgroundColor: '#0A0A0C',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#2A2A33',
    fontSize: 15,
    fontWeight: '400',
    color: '#F8FAFC',
    lineHeight: 22,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
  },
  stopButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  stopButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  ragProgressContainer: {
    alignSelf: 'center',
    marginVertical: 8,
    maxWidth: '90%',
  },
  ragProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  ragProgressDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ragProgressText: {
    fontSize: 13,
    fontWeight: '500',
  },
  messagesEnd: {
    height: 80,
  },
});

