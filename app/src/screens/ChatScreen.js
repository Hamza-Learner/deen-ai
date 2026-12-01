import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import {
  COLORS,
  FONT_SIZES,
  TYPOGRAPHY,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  LAYOUT,
} from '../theme/designTokens';
import { ragService } from '../services/ragService';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ChatScreen({ route, navigation }) {
  const { initialQuestion, conversationId } = route?.params || {};
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState(initialQuestion || '');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [sources, setSources] = useState([]);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const msgContainerRef = useRef(null);

  const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  useEffect(() => {
    if (initialQuestion) {
      sendMessage(initialQuestion);
    }
    scrollToBottom();
  }, [initialQuestion]);

  const scrollToBottom = () => {
    if (msgContainerRef.current) {
      msgContainerRef.current.scrollToEnd({ animated: true });
    }
  };

  const addMessage = (text, sender, sourcesList = []) => {
    setMessages((prev) => [...prev, { id: Date.now() + Math.random(), text, sender, sources: sourcesList }]);
    if (sourcesList.length > 0) {
      setSources(sourcesList);
      setShowSource(true);
    }
    scrollToBottom();
  };

  const sendMessage = async (text) => {
    if (!text.trim() || isStreaming) return;
    setError(null);

    addMessage(text, 'user');
    setInputText('');
    setIsStreaming(true);

    try {
      let fullAnswer = '';
      const onToken = (token) => {
        fullAnswer += token;
        // Update last message incrementally
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last.sender === 'bot' && last.id === prev[prev.length - 1].id) {
            return prev.map((m) => (m.id === last.id ? { ...m, text: fullAnswer } : m));
          }
          return prev;
        });
        scrollToBottom();
      };

      // Add empty bot message first
      const botId = Date.now() + Math.random() + 1;
      setMessages((prev) => [...prev, { id: botId, text: '', sender: 'bot' }]);

      const result = await ragService.ragQuery(text, {
        onProgress: (step, message) => {
          console.log(`[${step}] ${message}`);
        },
        onToken,
        stream: true,
      });

      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, text: result.answer, sources: result.sources } : m))
      );
      setSources(result.sources);
      setShowSource(true);

      // Save to local DB
      try {
        await dbService.saveConversation({
          id: botId.toString(),
          title: text.slice(0, 30),
          messages: [
            { sender: 'user', text },
            { sender: 'bot', text: result.answer },
          ],
          updated_at: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('Save conversation failed:', e);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setIsStreaming(false);
    }
  };

  const toggleSource = (source) => {
    setShowSource(!showSource);
  };

  const renderMessage = (msg) => {
    const isUser = msg.sender === 'user';
    return (
      <View
        key={msg.id}
        style={{
          alignSelf: isUser ? 'flex-end' : 'flex-start',
          maxWidth: SCREEN_WIDTH * 0.82,
          marginVertical: SPACING.xs,
        }}
      >
        <Animated.View
          style={{
            padding: SPACING.md,
            borderRadius: BORDER_RADIUS.lg2,
            ...(isUser
              ? {
                  backgroundColor: COLORS.primary,
                  ...SHADOWS.sm,
                }
              : {
                  backgroundColor: COLORS.darkSurfaceElevated,
                  borderWidth: 1,
                  borderColor: COLORS.darkBorder,
                  ...SHADOWS.sm,
                }),
          opacity: msg.text ? 1 : 0.6,
        }}
      >
        <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: isUser ? '#FFFFFF' : COLORS.darkTextPrimary, lineHeight: FONT_SIZES.md * 1.6 }}>
          {msg.text}
        </Text>
        <Text style={{ fontSize: FONT_SIZES.xs, color: isUser ? 'rgba(255,255,255,0.7)' : COLORS.darkTextMuted, marginTop: SPACING.xs, alignSelf: 'flex-start' }}>
          Just now
        </Text>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.md, paddingTop: STATUS_BAR_HEIGHT + SPACING.sm, paddingBottom: SPACING.sm, backgroundColor: COLORS.darkSurfaceElevated, borderBottomWidth: 1, borderBottomColor: COLORS.darkBorder }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>←</Text>
        </TouchableOpacity>
        <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, flex: 1, textAlign: 'center' }}>Ask deen.ai</Text>
        <TouchableOpacity onPress={() => setShowSource(!showSource)}>
          <Text style={{ fontSize: FONT_SIZES.md, color: COLORS.primary }}>📖</Text>
        </TouchableOpacity>
      </View>

      {/* Source Detail Overlay */}
      {showSource && sources.length > 0 && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: COLORS.overlayDark, zIndex: 10 }}>
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.darkSurfaceElevated2, borderTopWidth: 1, borderTopColor: COLORS.darkBorder, borderTopLeftRadius: BORDER_RADIUS.xl, borderTopRightRadius: BORDER_RADIUS.xl, padding: SPACING.md, maxHeight: '60%' }}>
            <TouchableOpacity onPress={() => setShowSource(false)} style={{ marginBottom: SPACING.md }}>
              <Text style={{ color: COLORS.primary, fontFamily: TYPOGRAPHY.fontMedium }}>× Close Sources</Text>
            </TouchableOpacity>
            {sources.map((src, i) => (
              <TouchableOpacity key={i} style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm }} onPress={() => toggleSource(src)}>
                <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, marginBottom: SPACING.xs }}>{src.name}</Text>
                {src.topic && <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextSecondary }}>{src.topic}</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <ScrollView
        ref={msgContainerRef}
        contentContainerStyle={{ paddingHorizontal: SPACING.md, paddingBottom: SPACING.xl }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {error && (
          <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderLeftWidth: 3, borderLeftColor: COLORS.error, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.error, fontFamily: TYPOGRAPHY.fontMedium }}>{error}</Text>
          </View>
        )}

        {messages.map(renderMessage)}

        {isStreaming && (
          <View style={{ alignSelf: 'flex-start', marginBottom: SPACING.md }}>
            <View style={{ flexDirection: 'row', gap: SPACING.xs, padding: SPACING.md, backgroundColor: COLORS.darkSurfaceElevated2, borderRadius: BORDER_RADIUS.md }}>
              <View style={{ width: 8, height: 8, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }}>
                <Animated.View style={{ width: 8, height: 8, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              </View>
              <View style={{ width: 8, height: 8, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              <View style={{ width: 8, height: 8, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
            </View>
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.primary, marginLeft: SPACING.md }}>Retrieving sources…</Text>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 0 }}>
        <View style={{ borderTopWidth: 1, borderTopColor: COLORS.darkBorder, backgroundColor: COLORS.darkSurface, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', gap: SPACING.sm, backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.full, paddingHorizontal: SPACING.sm, alignItems: 'center' }}>
            <TextInput
              style={{ flex: 1, color: COLORS.darkTextPrimary, fontSize: FONT_SIZES.md, paddingVertical: SPACING.sm }}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type your question in English…"
              placeholderTextColor={COLORS.darkTextMuted}
              onSubmitEditing={sendMessage}
            />
            <TouchableOpacity
              style={{ backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full, width: LAYOUT.COMPOSER_HEIGHT - 16, height: LAYOUT.COMPOSER_HEIGHT - 16, alignItems: 'center', justifyContent: 'center', ...SHADOWS.sm }}
              disabled={isStreaming || !inputText.trim()}
              onPress={() => sendMessage(inputText)}
            >
              <Text style={{ color: '#FFFFFF', fontSize: FONT_SIZES.md }}>{isStreaming ? '⏳' : '↑'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
