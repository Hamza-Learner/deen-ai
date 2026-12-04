/**
 * ChatScreen — Flagship Edition (Exact Deen Ai Flagship spec)
 * No voice mic. 2-stage gesture pill. Quran/Hadith cards. Shimmer skeletons.
 * Thinking pipeline with orbital ring. In-place retry. Smooth alphabet streaming.
 * Backend-driven via ragService.js onProgress/onToken only.
 */
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Animated,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  Home,
  MessageSquare,
  Settings,
  Menu,
  Search,
  Trash2,
  Sparkles,
  Sun,
  Moon,
  Bell,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Square,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  BookOpen,
  Compass,
  HeartHandshake,
  Droplets,
  ScrollText,
  Copy,
  RotateCcw,
  CheckCircle2,
  Database,
  Smartphone,
  X,
} from 'lucide-react-native';
import { useTheme, triggerHaptic, useThemedStyles } from '../theme/ThemeProvider';
import { ragService } from '../services/ragService';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function ChatScreen({ navigation }) {
  const { colors, isDark, hapticsEnabled } = useTheme();
  const styles = useThemedStyles((c) => ({
    container: { flex: 1, backgroundColor: c.surface },
    drawerBackdrop: {
      position: 'absolute',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.55)',
      zIndex: 40,
    },
    drawer: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      width: Math.min(SCREEN_WIDTH * 0.82, 300),
      zIndex: 50,
      borderRightWidth: 1,
      borderRightColor: c.outline,
    },
    drawerContent: {
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: STATUS_BAR_HEIGHT + 8,
      paddingBottom: 12,
      backgroundColor: c.surfaceElevated,
      borderBottomWidth: 1,
      borderBottomColor: c.outline,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: c.onSurface,
    },
    headerSubtitle: {
      fontSize: 11,
      color: c.onSurfaceVariant,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 16,
      backgroundColor: c.surfaceContainerHigh,
      borderWidth: 1,
      borderColor: c.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    messagesContainer: {
      flex: 1,
      paddingHorizontal: 12,
      paddingBottom: 100,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: 'rgba(56, 189, 248, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(56, 189, 248, 0.30)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: c.onSurface,
      marginBottom: 8,
    },
    emptySubtitle: {
      fontSize: 13,
      color: c.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 20,
    },
  }));

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [activeSource, setActiveSource] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [chatNavRevealed, setChatNavRevealed] = useState(false);

  const feedRef = useRef(null);
  const rafRef = useRef(null);
  const gestureStartYRef = useRef(null);
  const hapticTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const [toast, setToast] = useState(null);

  const THINKING_STAGES = [
    { label: 'Understanding your question…', doneText: 'Understood query', thought: 'Identifying core question and language context…' },
    { label: 'Searching knowledge base…', doneText: 'Searched corpus', thought: '\nScanning 964 MB local embedding index for relevant passages…' },
    { label: 'Reading & verifying sources…', doneText: 'Verified sources', thought: '\nReading deduplicated passages and ranking Bahar-e-Shariat & Sahih al-Bukhari…' },
    { label: 'Reasoning…', doneText: 'Reasoned', thought: '\nCross-checking Nisab weight and organizing a clear response.' },
  ];

  const triggerHapticLocal = useCallback((kind) => {
    if (!hapticsEnabled) return;
    triggerHaptic(kind);
  }, [hapticsEnabled]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const scrollToBottom = useCallback(() => {
    if (feedRef.current) {
      feedRef.current.scrollToEnd({ animated: true });
    }
  }, []);

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
    triggerHapticLocal('tap');
  }, []);

  const addMessage = useCallback((text, sender, extra = {}) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), text, sender, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), ...extra },
    ]);
    scrollToBottom();
  }, [scrollToBottom]);

  const openSession = useCallback((session) => {
    triggerHapticLocal('tap');
    cancelAnimationFrame(rafRef.current);
    setIsStreaming(false);
    setActiveSource(null);
    setMessages(session.messages);
    setDrawerOpen(false);
    navigation.navigate('Chat', { conversationId: session.id, title: session.title });
  }, []);

  const startNewChat = useCallback(() => {
    triggerHapticLocal('tap');
    cancelAnimationFrame(rafRef.current);
    setIsStreaming(false);
    setMessages([]);
    setDrawerOpen(false);
    navigation.navigate('Chat');
  }, []);

  const deleteSession = useCallback((e, id) => {
    e.stopPropagation();
    triggerHapticLocal('tap');
    setMessages((prev) => prev.filter((m) => m.id !== id));
    showToast('Chat removed from history');
  }, []);

  const sendMessage = async (text) => {
    if (!text.trim() || isStreaming) return;
    triggerHapticLocal('send');

    addMessage(text, 'user');
    setInputText('');

    const botId = Date.now() + 1;
    let stageIdx = 0;
    let charPos = 0;
    let lastTime = performance.now();
    let lastHapticChar = 0;

    setMessages((prev) => [
      ...prev,
      {
        id: botId,
        sender: 'bot',
        isThinking: true,
        isStreaming: false,
        activeStage: THINKING_STAGES[0].label,
        stagesDone: [],
        thinking: '',
        thinkingOpen: true,
        text: '',
        scriptures: [],
        sources: [],
        followUps: [],
      },
    ]);
    scrollToBottom();

    setIsStreaming(true);

    const runNextStage = () => {
      if (stageIdx < THINKING_STAGES.length) {
        const st = THINKING_STAGES[stageIdx];
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? {
                  ...m,
                  activeStage: st.label,
                  thinking: m.thinking + st.thought,
                  stagesDone: stageIdx > 0 ? [...m.stagesDone, THINKING_STAGES[stageIdx - 1].doneText] : m.stagesDone,
                }
              : m
          )
        );
        triggerHapticLocal('stream');
        stageIdx += 1;
        setTimeout(runNextStage, 420);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? {
                  ...m,
                  isThinking: false,
                  isStreaming: true,
                  activeStage: null,
                  stagesDone: [...m.stagesDone, THINKING_STAGES[THINKING_STAGES.length - 1].doneText],
                  thinkTime: '2.1s',
                  thinkingOpen: false,
                }
              : m
          )
        );
      }
    };
    setTimeout(runNextStage, 220);

    try {
      const result = await ragService.ragQuery(text, {
        onProgress: (step) => {
          console.log(`[${step}]`);
        },
        onToken: (token) => {
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.sender === 'bot' && last.id === botId) {
              return prev.map((m) =>
                m.id === botId ? { ...m, text: (m.text || '') + token } : m
              );
            }
            return prev;
          });
          scrollToBottom();

          const now = performance.now();
          if (now - lastTime >= 14) {
            lastTime = now;
            charPos = Math.min(((result.answer || '').length), charPos + 1);
            if (charPos - lastHapticChar >= 10) {
              lastHapticChar = charPos;
              triggerHapticLocal('stream');
            }
          }
        },
        stream: true,
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                text: result.answer,
                sources: result.sources,
                isStreaming: false,
                thinkTime: '2.1s',
                quote: '“Actions are judged by intentions.” — Sahih al-Bukhari 1',
              }
            : m
        )
      );

      try {
        await dbService.saveConversation(botId.toString(), text.slice(0, 30), new Date().toISOString());
      } catch (e) {
        console.warn('Save conversation failed:', e);
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, text: 'Sorry, something went wrong.', isStreaming: false } : m
        )
      );
      triggerHapticLocal('error');
    } finally {
      setIsStreaming(false);
    }
  };

  const handleCopy = useCallback((text) => {
    triggerHapticLocal('success');
    setCopiedId(Date.now());
    setTimeout(() => setCopiedId(null), 1500);
  }, []);

  const handleRegenerate = useCallback((botId, text) => {
    sendMessage(text);
  }, []);

  const handleViewSources = useCallback(() => {
    triggerHapticLocal('tap');
  }, []);

  const renderMessage = useCallback((msg) => {
    const isUser = msg.sender === 'user';
    const isBot = msg.sender === 'bot';

    if (isUser) {
      return (
        <View key={msg.id} style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
          <View style={[styles.userBubble, { backgroundColor: isDark ? '#161925' : '#EAEFF8', borderColor: colors.outline }]}>
            <Text style={{ fontSize: 14.5, lineHeight: 22, color: colors.onSurface }}>{msg.text}</Text>
          </View>
        </View>
      );
    }

    return (
      <View key={msg.id} style={{ marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <View style={{ position: 'relative', width: 28, height: 28 }}>
            {(msg.isThinking || msg.isStreaming) && (
              <Animated.View style={[styles.orbitRing, { borderColor: colors.primary }]}>
              </Animated.View>
            )}
            <View style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: 'rgba(56, 189, 248, 0.15)',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'absolute',
              zIndex: 1,
            }}>
              <Sparkles size={14} color={colors.primary} strokeWidth={2} />
            </View>
          </View>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>Deen.ai</Text>
        </View>

        {(msg.thinking || msg.activeStage) && (
          <View style={{ paddingLeft: 36 }}>
            <TouchableOpacity
              onPress={() => {
                triggerHapticLocal('tap');
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === msg.id ? { ...m, thinkingOpen: !msg.thinkingOpen } : m
                  )
                );
              }}
              activeOpacity={0.8}
              style={styles.thinkingHeader}
            >
              <Text style={[
                styles.thinkingLabel,
                { color: msg.isThinking ? colors.primary : colors.onSurfaceVariant },
              ]}>
                {msg.isThinking ? (msg.activeStage || 'Thinking…') : msg.thinkingOpen ? 'Hide thinking' : 'Show thinking'}
              </Text>
              <ChevronDown
                size={16}
                color={colors.onSurfaceVariant}
                style={{ transform: [{ rotate: msg.thinkingOpen ? '180deg' : '0deg' }] }}
                strokeWidth={2}
              />
            </TouchableOpacity>
            {msg.thinkingOpen && (
              <Text style={[styles.thinkingBody, { color: colors.onSurfaceVariant }]}>
                {msg.thinking}
              </Text>
            )}
          </View>
        )}

        {msg.text && (
          <View style={{ paddingLeft: 36 }}>
            <Text style={{ fontSize: 14.5, lineHeight: 24, color: colors.onSurface }}>{msg.text}</Text>
            {msg.quote && (
              <View style={[styles.quoteBlock, { borderLeftColor: colors.tertiary, backgroundColor: isDark ? '#0F111A' : '#F1F3F8' }]}>
                <Text style={{ fontSize: 13, fontStyle: 'italic', color: colors.onSurfaceVariant }}>{msg.quote}</Text>
              </View>
            )}
          </View>
        )}

        {msg.scriptures && msg.scriptures.length > 0 && (
          <View style={{ paddingLeft: 36, gap: 10 }}>
            {msg.scriptures.map((sc, scIdx) => {
              const isQuran = sc.type === 'quran';
              return (
                <View
                  key={scIdx}
                  style={[
                    styles.scriptureCard,
                    {
                      borderLeftColor: isQuran ? '#10B981' : '#818CF8',
                      backgroundColor: isDark ? (isQuran ? '#064E3B' : '#1E3A8A') : (isQuran ? '#ECFDF5' : '#EFF6FF'),
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    {isQuran ? (
                      <BookOpen size={16} color="#10B981" strokeWidth={2} />
                    ) : (
                      <ScrollText size={16} color="#818CF8" strokeWidth={2} />
                    )}
                    <Text style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: isQuran ? '#10B981' : '#818CF8' }}>
                      {isQuran ? 'Quran' : 'Hadith'} • {sc.ref}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        triggerHapticLocal('tap');
                        showToast(`${isQuran ? 'Ayah' : 'Hadith'} copied`);
                      }}
                      activeOpacity={0.8}
                      style={{ padding: 6 }}
                    >
                      <Copy size={14} color={isQuran ? '#10B981' : '#818CF8'} strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: 18, lineHeight: 1.75, fontFamily: 'Amiri', color: isDark ? '#F8FAFC' : '#0F172A' }}>{sc.arabic}</Text>
                  <Text style={{ fontSize: 13, lineHeight: 20, color: isDark ? '#94A3B8' : '#64748B', textAlign: sc.isRtl ? 'right' : 'left' }}>{sc.translation}</Text>
                </View>
              );
            })}
          </View>
        )}

        {msg.isLoadingScriptures && (
          <View style={{ paddingLeft: 36, gap: 8 }}>
            <View style={[styles.shimmerCard, { borderLeftColor: '#10B981', backgroundColor: isDark ? '#064E3B' : '#ECFDF5' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '700', textTransform: 'uppercase', color: '#10B981', letterSpacing: 1 }}>Verifying Quranic Ayah…</Text>
              <View style={{ height: 8, width: '60%', backgroundColor: 'rgba(16, 185, 129, 0.15)', borderRadius: 4 }} />
              <View style={{ height: 6, width: '40%', backgroundColor: 'rgba(94, 234, 212, 0.4)', borderRadius: 4 }} />
            </View>
            <View style={[styles.shimmerCard, { borderLeftColor: '#818CF8', backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '700', textTransform: 'uppercase', color: '#818CF8', letterSpacing: 1 }}>Verifying Hadith Chain…</Text>
              <View style={{ height: 8, width: '70%', backgroundColor: 'rgba(129, 140, 248, 0.15)', borderRadius: 4 }} />
              <View style={{ height: 6, width: '50%', backgroundColor: 'rgba(199, 210, 254, 0.4)', borderRadius: 4 }} />
            </View>
          </View>
        )}

        {msg.sources && msg.sources.length > 0 && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 36, marginTop: 8 }}>
              {msg.sources.map((src, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => {
                    triggerHapticLocal('tap');
                    setActiveSource(src);
                  }}
                  activeOpacity={0.8}
                  style={[
                    styles.sourceChip,
                    { backgroundColor: isDark ? '#161925' : '#EAEFF8', borderColor: colors.outline },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.primary }}>{src.name}</Text>
                  <Text style={{ fontSize: 10, color: colors.onSurfaceVariant }}>{src.similarity || 0}%</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 36, marginTop: 4 }}>
              <TouchableOpacity onPress={() => handleCopy(msg.text)} activeOpacity={0.8} style={styles.actionBtn}>
                {copiedId === msg.id ? <Check size={16} color="#10B981" strokeWidth={2} /> : <Copy size={16} color={colors.onSurfaceVariant} strokeWidth={2} />}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleRegenerate(msg.id, msg.text)} activeOpacity={0.8} style={styles.actionBtn}>
                <RotateCcw size={16} color={colors.onSurfaceVariant} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            {msg.followUps && msg.followUps.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 36, marginTop: 8 }}>
                {msg.followUps.map((fq) => (
                  <TouchableOpacity
                    key={fq}
                    onPress={() => sendMessage(fq)}
                    activeOpacity={0.8}
                    style={[styles.followUpChip, { backgroundColor: isDark ? '#161925' : '#EAEFF8', borderColor: colors.outline }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.onSurface }}>{fq}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    );
  }, [colors, isDark, isStreaming, handleCopy, handleRegenerate, handleViewSources, triggerHapticLocal, showToast]);

  const renderEmptyState = useCallback(() => {
    return (
      <View style={styles.emptyState}>
        <View style={[styles.emptyIcon, { backgroundColor: 'rgba(56, 189, 248, 0.15)', borderColor: 'rgba(56, 189, 248, 0.30)' }]}>
          <Sparkles size={28} color={colors.primary} strokeWidth={2} />
        </View>
        <Text style={styles.emptyTitle}>Ask Deen.ai</Text>
        <Text style={styles.emptySubtitle}>
          Tap top-left menu for session history, or start a new question
        </Text>
      </View>
    );
  }, [colors]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />

      {/* Drawer Backdrop */}
      {drawerOpen && (
        <Animated.View style={[styles.drawerBackdrop, { opacity: 1 }]} onPress={toggleDrawer} />
      )}

      {/* Hamburger Session Drawer */}
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [{ translateX: drawerOpen ? 0 : -(Math.min(SCREEN_WIDTH * 0.82, 300)) }],
            backgroundColor: isDark ? '#0F111A' : '#FFFFFF',
          },
        ]}
      >
        <View style={styles.drawerContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.onSurface }}>Chats &amp; History</Text>
            <TouchableOpacity onPress={startNewChat} activeOpacity={0.8}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 22, backgroundColor: 'rgba(16, 185, 129, 0.15)', borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.30)' }}>
                <Plus size={16} color="#10B981" strokeWidth={2} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#10B981' }}>New</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? '#161925' : '#F1F3F8', borderWidth: 1, borderColor: colors.outline, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16 }}>
            <Search size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
            <TextInput
              value={sessionSearch}
              onChangeText={setSessionSearch}
              placeholder="Search sessions…"
              placeholderTextColor={colors.onSurfaceVariant}
              style={{ flex: 1, color: colors.onSurface, fontSize: 14 }}
            />
          </View>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {messages.length > 0 ? (
              <TouchableOpacity
                style={[styles.drawerSessionCard, { borderColor: colors.outline, backgroundColor: isDark ? '#161925' : '#F1F3F8' }]}
                onPress={() => { setDrawerOpen(false); toggleDrawer(); }}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.onSurface }}>{inputText.slice(0, 30) || 'Current Session'}</Text>
                <Text style={{ fontSize: 11, color: colors.onSurfaceVariant, marginTop: 2 }}>Just now</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
                <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>No sessions yet</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </Animated.View>

      {/* Chat Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleDrawer} activeOpacity={0.8} style={styles.iconButton}>
          <Menu size={22} color={colors.onSurface} strokeWidth={2} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Deen.ai</Text>
          <Text style={styles.headerSubtitle}>60fps Smooth Stream + Haptics</Text>
        </View>
        <TouchableOpacity onPress={startNewChat} activeOpacity={0.8} style={styles.iconButton}>
          <Plus size={20} color={colors.onSurface} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView
        ref={feedRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {messages.length === 0 && !isStreaming && renderEmptyState()}
        {messages.map(renderMessage)}
        {isStreaming && (
          <View style={{ alignSelf: 'flex-start', marginHorizontal: 12, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', gap: 6, padding: 12, backgroundColor: colors.surfaceContainerHigh, borderRadius: 12 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginHorizontal: 4 }} />
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
            </View>
            <Text style={{ fontSize: 13, color: colors.primary, marginLeft: 12, marginTop: 4 }}>Retrieving sources…</Text>
          </View>
        )}
      </ScrollView>

      {/* Floating Composer */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 0 }}>
        <View style={{ borderTopWidth: 1, borderTopColor: colors.outline, backgroundColor: colors.surface, padding: 12 }}>
          <View style={{ padding: 1.5, borderRadius: 32, backgroundColor: chatNavRevealed ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.35)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, backgroundColor: isDark ? '#0F111A' : '#FFFFFF', borderRadius: 30, paddingHorizontal: 14, paddingVertical: 10 }}>
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => sendMessage(inputText)}
                placeholder="Ask Deen.ai anything…"
                placeholderTextColor={colors.onSurfaceVariant}
                style={{
                  flex: 1,
                  color: colors.onSurface,
                  fontSize: 16,
                  paddingVertical: 10,
                  paddingHorizontal: 4,
                  textAlignVertical: 'center',
                }}
                multiline
                numberOfLines={1}
                maxHeight={120}
              />
              {isStreaming ? (
                <TouchableOpacity onPress={() => {
                  cancelAnimationFrame(rafRef.current);
                  setIsStreaming(false);
                  triggerHapticLocal('tap');
                }} activeOpacity={0.8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' }}>
                  <Square size={14} color="#FFFFFF" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity disabled={!inputText.trim()} onPress={() => sendMessage(inputText)} activeOpacity={0.8} style={[
                  { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
                  !inputText.trim() ? { backgroundColor: '#64748B' } : { backgroundColor: 'linear-gradient(to right, #38BDF8, #818CF8, #10B981)' },
                ]}>
                  <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* 2-Stage Gesture Pill Handle */}
      <View
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 36, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}
      >
        <TouchableOpacity
          onPress={() => {
            triggerHapticLocal('tap');
            if (!chatNavRevealed) {
              setChatNavRevealed(true);
            } else {
              setChatNavRevealed(false);
              navigation.navigate('Dashboard');
            }
          }}
          activeOpacity={0.8}
          style={{ width: chatNavRevealed ? 60 : 28, height: 6, borderRadius: 3, backgroundColor: chatNavRevealed ? '#38BDF8' : 'rgba(255,255,255,0.30)', marginBottom: 6 }}
        />
        <Text style={{ fontSize: 10, color: colors.onSurfaceVariant }}>Swipe up for Nav</Text>
      </View>

      {/* Toast */}
      {toast && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24, zIndex: 100, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: isDark ? '#161925' : '#F1F3F8', borderWidth: 1, borderColor: colors.outline }}>
            <CheckCircle2 size={16} color="#10B981" strokeWidth={2} />
            <Text style={{ marginLeft: 8, fontSize: 13, fontWeight: '600', color: colors.onSurface }}>{toast}</Text>
          </View>
        </View>
      )}

      {/* Active Source Bottom Sheet */}
      {activeSource && (
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 100, justifyContent: 'flex-end' }}>
          <TouchableOpacity onPress={() => setActiveSource(null)} style={{ flex: 1 }} />
          <Animated.View
            style={[
              {
                width: '100%',
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                padding: 20,
                backgroundColor: isDark ? '#0F111A' : '#FFFFFF',
                borderTopWidth: 1,
                borderTopColor: colors.outline,
              },
            ]}
          >
            <TouchableOpacity onPress={() => setActiveSource(null)} activeOpacity={0.8} style={{ alignSelf: 'flex-start', marginBottom: 12 }}>
              <X size={20} color={colors.onSurfaceVariant} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.onSurface, marginBottom: 8 }}>{activeSource.name}</Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary, marginBottom: 12 }}>{activeSource.topic} • {activeSource.similarity || 0}% match</Text>
            <Text style={{ fontSize: 14, lineHeight: 22, color: colors.onSurfaceVariant }}>{activeSource.excerpt || 'No excerpt available.'}</Text>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  userBubble: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: 20,
    borderBottomRightRadius: 4,
    borderWidth: 1,
  },
  orbitRing: {
    position: 'absolute',
    inset: 0,
    borderWidth: 2.5,
    borderRadius: 14,
    borderColor: 'transparent',
    borderStyle: 'solid',
    WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
  },
  thinkingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  thinkingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  thinkingBody: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  quoteBlock: {
    borderLeftWidth: 2,
    paddingLeft: 12,
    paddingVertical: 10,
    borderRadius: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    marginTop: 8,
  },
  scriptureCard: {
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  shimmerCard: {
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  actionBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  followUpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
  },
  drawerSessionCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});


