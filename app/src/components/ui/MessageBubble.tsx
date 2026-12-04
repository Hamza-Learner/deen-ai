/**
 * MessageBubble - Premium chat message with avatar, timestamp, and actions
 * Zero emojis - uses Material Icons vector icons
 */
import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import MarkdownDisplay from 'react-native-markdown-display';
import { Copy, RotateCcw, BookOpen } from 'lucide-react-native';
import { useTheme, triggerHaptic, useBorderRadius } from '../../theme/ThemeProvider';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type MessageSender = 'user' | 'bot';

interface MessageBubbleProps {
  text: string;
  sender: MessageSender;
  timestamp?: string;
  sources?: Array<{ name: string; topic?: string; similarity?: number }>;
  isStreaming?: boolean;
  onCopy?: () => void;
  onRegenerate?: () => void;
  onViewSources?: () => void;
  language?: 'urdu_script' | 'roman_urdu' | 'hindi_script' | 'gujarati_script' | 'english';
  style?: any;
}

const BUBBLE_MAX_WIDTH = SCREEN_WIDTH * 0.85;

export function MessageBubble({
  text,
  sender,
  timestamp,
  sources,
  isStreaming = false,
  onCopy,
  onRegenerate,
  onViewSources,
  language = 'english',
  style,
}: MessageBubbleProps) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('lg2');
  const isUrduRTL = language === 'urdu_script';
  const isBot = sender === 'bot';

  const scale = useSharedValue(0.95);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    scale.value = withSpring(1, { stiffness: 300, damping: 30, mass: 1 });
    opacity.value = withTiming(1, { duration: 250 });
  }, []);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handleLongPress = useCallback(() => {
    triggerHaptic('longPress');
  }, []);

  const bgColor = isBot ? colors.surfaceContainer : colors.primary;
  const textColor = isBot ? colors.onSurface : '#FFFFFF';
  const alignSelf = isBot ? 'flex-start' : 'flex-end';

  const markdownStyle = {
    container: { flex: 1 },
    text: {
      fontSize: 16,
      lineHeight: 24,
      color: textColor,
      fontFamily: isUrduRTL ? 'Noto Nastaliq Urdu' : undefined,
      textAlignVertical: 'center',
    },
    heading1: { fontSize: 24, fontWeight: '700', marginVertical: 12, color: textColor },
    heading2: { fontSize: 20, fontWeight: '600', marginVertical: 10, color: textColor },
    heading3: { fontSize: 18, fontWeight: '600', marginVertical: 8, color: textColor },
    bold: { fontWeight: '700' },
    italic: { fontStyle: 'italic' },
    list: { marginVertical: 6, marginLeft: 20 },
    listItem: { marginBottom: 4 },
    blockquote: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
      paddingLeft: 12,
      marginVertical: 8,
      color: colors.onSurfaceVariant,
    },
    table: { borderWidth: 1, borderColor: colors.outline, borderRadius: 12, overflow: 'hidden' },
    tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
    tableCell: { padding: 8, flex: 1 },
    code: {
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      fontFamily: 'monospace',
      fontSize: 13,
      color: colors.primary,
    },
  };

  return (
    <View style={[styles.wrapper, { alignSelf, marginHorizontal: 12, marginTop: 4 }, style]}>
      <Animated.View style={[styles.bubbleContainer, bubbleStyle, { backgroundColor: bgColor, borderRadius }]}>
        {isBot && !isStreaming && (
          <View style={styles.headerRow}>
            <AvatarMini color={colors.primary} />
            <Text style={styles.botLabel}>Deen.ai</Text>
          </View>
        )}
        <View style={styles.messageContent}>
          {text.trim() ? (
            <MarkdownDisplay
              style={markdownStyle.container}
              textStyle={markdownStyle.text}
              heading1Style={markdownStyle.heading1}
              heading2Style={markdownStyle.heading2}
              heading3Style={markdownStyle.heading3}
              boldStyle={markdownStyle.bold}
              italicStyle={markdownStyle.italic}
              listStyle={markdownStyle.list}
              listItemStyle={markdownStyle.listItem}
              blockquoteStyle={markdownStyle.blockquote}
              tableStyle={markdownStyle.table}
              tableRowStyle={markdownStyle.tableRow}
              tableCellStyle={markdownStyle.tableCell}
              codeStyle={markdownStyle.code}
            >
              {text}
            </MarkdownDisplay>
          ) : (
            <Animated.View style={styles.typingIndicator}>
              <Animated.View style={[styles.typingDot, { backgroundColor: textColor }]} />
              <Animated.View style={[styles.typingDot, { backgroundColor: textColor, marginHorizontal: 4 }]} />
              <Animated.View style={[styles.typingDot, { backgroundColor: textColor }]} />
            </Animated.View>
          )}
        </View>

        {timestamp && (
          <Text style={[styles.timestamp, { color: isBot ? '#64748B' : 'rgba(255,255,255,0.7)' }]}>
            {timestamp}
          </Text>
        )}

        {!isStreaming && (
          <View style={styles.actionsRow}>
            {onCopy && (
              <TouchableOpacity style={styles.actionButton} onPress={onCopy} onLongPress={handleLongPress} activeOpacity={0.6}>
                <Copy size={16} color={isBot ? colors.onSurfaceVariant : 'rgba(255,255,255,0.7)'} strokeWidth={2} />
              </TouchableOpacity>
            )}
            {isBot && onRegenerate && (
              <TouchableOpacity style={styles.actionButton} onPress={onRegenerate} onLongPress={handleLongPress} activeOpacity={0.6}>
                <RotateCcw size={16} color={isBot ? colors.onSurfaceVariant : 'rgba(255,255,255,0.7)'} strokeWidth={2} />
              </TouchableOpacity>
            )}
            {isBot && sources && sources.length > 0 && onViewSources && (
              <TouchableOpacity style={styles.actionButton} onPress={onViewSources} onLongPress={handleLongPress} activeOpacity={0.6}>
                <BookOpen size={16} color={isBot ? colors.onSurfaceVariant : 'rgba(255,255,255,0.7)'} strokeWidth={2} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', alignItems: 'flex-start' },
  bubbleContainer: {
    maxWidth: BUBBLE_MAX_WIDTH,
    padding: 14,
    borderCurve: 'continuous',
    overflow: 'hidden',
    minHeight: 48,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  botLabel: { fontSize: 11, fontWeight: '600', color: '#10B981', letterSpacing: 0.5 },
  messageContent: { flex: 1 },
  timestamp: { fontSize: 11, marginTop: 6, alignSelf: 'flex-start' },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  actionButton: { padding: 6, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  typingIndicator: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  typingDot: { width: 8, height: 8, borderRadius: 4 },
});

function AvatarMini({ color }: { color: string }) {
  return (
    <View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: color }, { alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ fontSize: 12, color: '#FFFFFF', fontWeight: '700' }}>D</Text>
    </View>
  );
}
