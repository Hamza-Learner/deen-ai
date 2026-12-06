/**
 * ChatScreen - Main Chat Interface
 * Matches deen_ai_response_ux.jsx pixel-for-pixel
 * Real RAG backend streaming with DeepSeek-style thinking + Duolingo-smooth 60fps character streaming
 * Auto-collapse thinking on first answer token -> clean post-stream card reveal
 * Full Light/Dark theme awareness, zero emojis, lucide vector icons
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
  StatusBar,
  SafeAreaView,
  Animated,
  Modal,
  Easing,
  Dimensions,
  Clipboard,
  InteractionManager,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Markdown from 'react-native-markdown-display';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import {
  Sparkles,
  PanelLeft,
  Sun,
  Moon,
  ArrowUp,
  Square,
  ChevronDown,
  BookOpen,
  ScrollText,
  Copy,
  Check,
  RotateCcw,
  Plus,
  Brain,
  X,
  Pencil,
  Trash2,
} from 'lucide-react-native';

import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { triggerTypeHaptic, triggerStreamWordHaptic } from '../motion/motion';
import { ragService } from '../services/ragService';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Source {
  name: string;
  topic: string;
  sim: number;
  excerpt?: string;
}

interface Scripture {
  type: 'quran' | 'hadith';
  ref: string;
  arabic: string;
  translation: string;
  isRtl?: boolean;
}

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp?: Date;
  phase?: 'thinking' | 'streaming' | 'done';
  activeStage?: string;
  thinkSeconds?: string;
  thinkingText?: string;
  thinkingOpen?: boolean;
  sources?: Source[];
  scriptures?: Scripture[];
  followUps?: string[];
  isRtl?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  time: string;
  messages: Message[];
}

const RAG_STEP_LABELS: Record<string, string> = {
  classifying: 'Classifying query...',
  translating: 'Translating query...',
  embedding: 'Searching corpus...',
  searching: 'Searching Islamic corpus...',
  loading_corpus: 'Searching Islamic knowledge...',
  dedup: 'Filtering passages...',
  filter: 'Filtering relevance...',
  credibility: 'Verifying sources...',
  reranking: 'Re-ranking passages...',
  rerank: 'Synthesizing ruling...',
  generating: 'Reasoning...',
  complete: 'Answer ready',
};

const QURAN_MARKERS = ['surah', 'ayah', 'quran', 'kanz-ul-iman', 'سورۃ', 'سورت', 'آیت', 'آیۃ', 'قرآن', 'پارہ', '﴿', '﴾'];
const HADITH_MARKERS = ['hadith', 'bukhari', 'muslim', 'tirmidhi', 'abu dawood', 'nasai', 'ibn majah', 'mishkat', 'tabarani', 'ahmad', 'bayhaqi', 'حدیث', 'رواہ', 'بخاری', 'مسلم', 'ترمذی', 'نبی کریم ﷺ', 'رسول اللہ ﷺ', 'فرمایا'];

function detectQuranBlock(text: string): boolean {
  const lower = text.toLowerCase();
  return QURAN_MARKERS.some((m) => lower.includes(m));
}

function detectHadithBlock(text: string): boolean {
  const lower = text.toLowerCase();
  return HADITH_MARKERS.some((m) => lower.includes(m));
}

const URDU_EXCLUSIVE_REGEX = /[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1\u06C2\u06C3\u06CC\u06D2\u06D3]/;
const ARABIC_MARKERS_REGEX = /[\u0643\u064A\u0647\u0629\u0649\u0670\u0671﴿﴾]|(?:[\u064B-\u065F].*){2,}/;

function detectUrduScript(text: string): boolean {
  if (URDU_EXCLUSIVE_REGEX.test(text)) return true;
  if (ARABIC_MARKERS_REGEX.test(text)) return false;
  return /[\u0600-\u06FF\u0750-\u077F]/.test(text);
}

function classifyScript(text: string, preferUrdu = true): 'urdu' | 'arabic' | 'latin' {
  if (!text) return 'latin';
  if (URDU_EXCLUSIVE_REGEX.test(text)) return 'urdu';
  if (ARABIC_MARKERS_REGEX.test(text)) return 'arabic';
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) return preferUrdu ? 'urdu' : 'arabic';
  return 'latin';
}

function parseIslamicBlocks(text: string): Scripture[] {
  const blocks: Scripture[] = [];
  const seenKeys = new Set<string>();
  const lines = text.split('\n');
  let currentBlock: string[] = [];
  let currentType: 'quran' | 'hadith' | null = null;
  let currentRef = '';

  const pushUnique = (sc: Scripture) => {
    const key = `${sc.type}|${sc.arabic.slice(0, 60)}|${sc.translation.slice(0, 60)}`;
    if (!seenKeys.has(key) && (sc.arabic || sc.translation)) {
      seenKeys.add(key);
      blocks.push(sc);
    }
  };

  const flushBlock = () => {
    if (currentBlock.length > 0 && currentType) {
      const fullText = currentBlock.join('\n').trim();
      const arabicLines = fullText
        .split('\n')
        .filter((line) => classifyScript(line, false) === 'arabic')
        .map((l) => l.replace(/\*\*/g, '').trim());
      const translationLines = fullText
        .split('\n')
        .filter((line) => classifyScript(line, false) !== 'arabic')
        .map((l) => l.replace(/\*\*/g, '').trim());
      pushUnique({
        type: currentType,
        ref: currentRef.replace(/\*\*/g, '').trim() || (currentType === 'quran' ? 'Quran' : 'Hadith'),
        arabic: arabicLines.join('\n'),
        translation: translationLines.join('\n'),
        isRtl: detectUrduScript(translationLines.join(' ')),
      });
    }
    currentBlock = [];
    currentType = null;
    currentRef = '';
  };

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('>')) {
      const content = trimmed.replace(/^>\s*/, '');
      currentBlock.push(content);
      if (detectQuranBlock(content)) currentType = 'quran';
      else if (detectHadithBlock(content)) currentType = 'hadith';
    } else if (trimmed.startsWith('**Reference:**') || trimmed.startsWith('Reference:')) {
      currentRef = trimmed.replace(/\*\*Reference:\*\*/i, '').replace(/^Reference:/i, '').trim();
    } else {
      if (trimmed === '' && currentBlock.length > 0) {
        flushBlock();
      } else if (/﴿[^﴾]+﴾/.test(trimmed)) {
        const nextLine = (lines[i + 1] || '').replace(/\*\*/g, '').trim();
        pushUnique({
          type: 'quran',
          ref: 'Quran',
          arabic: trimmed.replace(/\*\*/g, ''),
          translation: nextLine && classifyScript(nextLine, false) !== 'arabic' ? nextLine : '',
          isRtl: detectUrduScript(nextLine),
        });
      }
    }
  }
  flushBlock();
  return blocks;
}

function normalizeSources(rawSources: any[]): Source[] {
  if (!Array.isArray(rawSources)) return [];
  return rawSources.map((s) => {
    const rawSim = typeof s.sim === 'number'
      ? s.sim
      : typeof s.similarity === 'number'
        ? (s.similarity <= 1 ? Math.round(s.similarity * 100) : Math.round(s.similarity))
        : typeof s.score === 'number'
          ? (s.score <= 1 ? Math.round(s.score * 100) : Math.round(s.score))
          : 90;
    return {
      name: s.name || s.source || 'Islamic Source',
      topic: s.topic || 'Reference',
      sim: Math.max(0, Math.min(100, rawSim)),
      excerpt: s.excerpt || s.text_excerpt || s.text || 'Verified passage retrieved from local Islamic corpus.',
    };
  });
}

function normalizeMarkdownForChatGPT(raw: string, isStreaming: boolean): string {
  if (!raw) return '';
  let text = raw.replace(/\r\n/g, '\n');
  // Fix ATX headings missing a space (#Title -> # Title)
  text = text.replace(/^[ \t]*(#{1,6})([^\s#\n])/gm, '$1 $2');
  // Ensure clean line break before headings
  text = text.replace(/([^\n])\n(#{1,6}\s)/g, '$1\n\n$2');
  // Fix bullet list items missing a space
  text = text.replace(/^[ \t]*[-•]([ \t]*)([^\s*\-\n])/gm, '- $2');
  text = text.replace(/^[ \t]*•\s+/gm, '- ');
  // Trim inner content of bold spans
  text = text.replace(/\*\*([^*\n]+?)\*\*/g, (_, inner) => `**${inner.trim()}**`);

  if (isStreaming) {
    // During streaming, ensure ** pairs are balanced
    const boldMatches = text.match(/\*\*/g);
    if (boldMatches && boldMatches.length % 2 === 1) {
      text += '**';
    }
  }
  return text;
}

function extractAstText(node: any): string {
  if (!node) return '';
  let out = typeof node.content === 'string' ? node.content : '';
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      out += ' ' + extractAstText(child);
    }
  }
  return out;
}

function buildMarkdownRules(isDark: boolean, isRtl: boolean, textColor: string) {
  const rtlFont = 'NotoNastaliqUrdu-Regular';
  const rtlBoldFont = 'NotoNastaliqUrdu-Bold';
  const arabicFont = 'Amiri-Regular';
  const arabicBoldFont = 'Amiri-Bold';

  const getScriptFont = (content: string, isBold: boolean) => {
    const script = classifyScript(content, isRtl);
    if (script === 'arabic') {
      return {
        fontFamily: isBold ? arabicBoldFont : arabicFont,
        fontWeight: undefined,
        fontSize: 20,
        lineHeight: 42,
        paddingVertical: 2,
        writingDirection: 'rtl' as const,
      };
    }
    if (script === 'urdu') {
      return {
        fontFamily: isBold ? rtlBoldFont : rtlFont,
        fontWeight: undefined,
        fontSize: isRtl ? 17.5 : 16.5,
        lineHeight: isRtl ? 42 : 38,
        paddingVertical: 2,
        writingDirection: 'rtl' as const,
      };
    }
    return null;
  };

  return {
    text: (node: any, _children: any, _parent: any, mdStyles: any, inheritedStyles: any = {}) => {
      const content = node.content || '';
      const fontOverride = getScriptFont(content, false);
      return (
        <Text key={node.key} style={[inheritedStyles, mdStyles.text, fontOverride]}>
          {content}
        </Text>
      );
    },
    strong: (node: any, children: any, _parent: any, mdStyles: any, inheritedStyles: any = {}) => {
      const content = extractAstText(node);
      const fontOverride = getScriptFont(content, true);
      return (
        <Text
          key={node.key}
          style={[
            inheritedStyles,
            mdStyles.text,
            mdStyles.strong,
            fontOverride ? { ...fontOverride, fontWeight: undefined } : null,
          ]}
        >
          {children}
        </Text>
      );
    },
    em: (node: any, children: any, _parent: any, mdStyles: any, inheritedStyles: any = {}) => {
      const content = extractAstText(node);
      const fontOverride = getScriptFont(content, false);
      return (
        <Text
          key={node.key}
          style={[
            inheritedStyles,
            mdStyles.text,
            mdStyles.em,
            fontOverride ? { ...fontOverride, fontWeight: undefined } : null,
          ]}
        >
          {children}
        </Text>
      );
    },
    paragraph: (node: any, children: any, _parent: any, mdStyles: any) => {
      return (
        <Text key={node.key} style={[mdStyles.paragraph, { color: textColor }]}>
          {children}
        </Text>
      );
    },
    heading1: (node: any, children: any, _parent: any, mdStyles: any) => {
      return (
        <Text
          key={node.key}
          style={[mdStyles.heading1, { color: isDark ? '#F8FAFC' : '#0F172A' }]}
        >
          {children}
        </Text>
      );
    },
    heading2: (node: any, children: any, _parent: any, mdStyles: any) => {
      return (
        <Text
          key={node.key}
          style={[mdStyles.heading2, { color: isDark ? '#38BDF8' : '#0284C7' }]}
        >
          {children}
        </Text>
      );
    },
    heading3: (node: any, children: any, _parent: any, mdStyles: any) => {
      return (
        <Text
          key={node.key}
          style={[mdStyles.heading3, { color: isDark ? '#34D399' : '#047857' }]}
        >
          {children}
        </Text>
      );
    },
    blockquote: (node: any, children: any, _parent: any, mdStyles: any) => {
      const blockText = extractAstText(node);
      const isQuran = detectQuranBlock(blockText);
      const isHadith = !isQuran && detectHadithBlock(blockText);

      if (isQuran || isHadith) {
        const badgeColor = isQuran
          ? (isDark ? '#34D399' : '#047857')
          : (isDark ? '#818CF8' : '#4338CA');
        const cardStyle = isQuran
          ? (isDark ? styles.inlineQuranDark : styles.inlineQuranLight)
          : (isDark ? styles.inlineHadithDark : styles.inlineHadithLight);

        return (
          <View key={node.key} style={[styles.inlineScriptureCard, cardStyle]}>
            <View style={styles.inlineScriptureBadge}>
              {isQuran ? (
                <BookOpen size={13} color={badgeColor} strokeWidth={2} />
              ) : (
                <ScrollText size={13} color={badgeColor} strokeWidth={2} />
              )}
              <Text style={[styles.inlineScriptureLabel, { color: badgeColor }]}>
                {isQuran ? 'QURANIC VERSE' : 'HADITH NARRATION'}
              </Text>
            </View>
            <View style={styles.inlineScriptureBody}>{children}</View>
          </View>
        );
      }

      return (
        <View key={node.key} style={mdStyles._VIEW_SAFE_blockquote}>
          {children}
        </View>
      );
    },
    bullet_list: (node: any, children: any, _parent: any, mdStyles: any) => {
      return <View key={node.key} style={mdStyles.bullet_list}>{children}</View>;
    },
    ordered_list: (node: any, children: any, _parent: any, mdStyles: any) => {
      return <View key={node.key} style={mdStyles.ordered_list}>{children}</View>;
    },
    list_item: (node: any, children: any, parent: any, mdStyles: any) => {
      const isOrdered = Array.isArray(parent) && parent.some((el: any) => el.type === 'ordered_list');
      const marker = isOrdered ? `${(node.index ?? 0) + 1}.` : '•';
      return (
        <View key={node.key} style={[mdStyles.list_item, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
          <Text style={[isOrdered ? mdStyles.ordered_list_icon : mdStyles.bullet_list_icon, { color: isOrdered ? '#10B981' : '#0EA5E9' }]}>
            {marker}
          </Text>
          <View style={isOrdered ? mdStyles.ordered_list_content : mdStyles.bullet_list_content}>{children}</View>
        </View>
      );
    },
  };
}

function buildMarkdownStyles(
  isDark: boolean,
  isRtl: boolean,
  textColor: string,
  mutedColor: string,
  cardBorder: string
) {
  const rtlFont = 'NotoNastaliqUrdu-Regular';
  const rtlBoldFont = 'NotoNastaliqUrdu-Bold';
  const rtlSafeWeight = (w: '600' | '700' | '800') =>
    isRtl ? { fontFamily: rtlBoldFont, fontWeight: undefined } : { fontWeight: w };

  return StyleSheet.create({
    body: {
      color: textColor,
      fontSize: isRtl ? 17.5 : 14.5,
      lineHeight: isRtl ? 42 : 24,
      textAlign: isRtl ? 'right' : 'left',
      ...(isRtl ? { fontFamily: rtlFont, fontWeight: undefined, writingDirection: 'rtl' as const } : {}),
    },
    text: {
      color: textColor,
    },
    paragraph: {
      marginTop: 0,
      marginBottom: isRtl ? 14 : 8,
    },
    heading1: {
      fontSize: isRtl ? 20 : 18.5,
      lineHeight: isRtl ? 46 : 26,
      color: isDark ? '#F8FAFC' : '#0F172A',
      marginTop: 12,
      marginBottom: 8,
      paddingBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? 'rgba(14,165,233,0.22)' : 'rgba(14,165,233,0.18)',
      ...rtlSafeWeight('700'),
    },
    heading2: {
      fontSize: isRtl ? 18.5 : 16,
      lineHeight: isRtl ? 42 : 23,
      color: isDark ? '#38BDF8' : '#0284C7',
      marginTop: 10,
      marginBottom: 6,
      ...rtlSafeWeight('700'),
    },
    heading3: {
      fontSize: isRtl ? 17.5 : 15,
      lineHeight: isRtl ? 40 : 22,
      color: isDark ? '#34D399' : '#047857',
      marginTop: 8,
      marginBottom: 4,
      ...rtlSafeWeight('600'),
    },
    strong: {
      color: isDark ? '#FFFFFF' : '#0F172A',
      ...rtlSafeWeight('700'),
    },
    em: {
      fontStyle: isRtl ? 'normal' : 'italic',
      color: isDark ? '#CBD5E1' : '#334155',
    },
    blockquote: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(236, 253, 245, 0.90)',
      borderLeftWidth: isRtl ? 0 : 3.5,
      borderRightWidth: isRtl ? 3.5 : 0,
      borderLeftColor: '#10B981',
      borderRightColor: '#10B981',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginVertical: 8,
    },
    bullet_list: {
      marginVertical: 6,
    },
    ordered_list: {
      marginVertical: 6,
    },
    list_item: {
      marginVertical: 3,
      flexDirection: isRtl ? 'row-reverse' : 'row',
    },
    bullet_list_icon: {
      color: '#0EA5E9',
      marginLeft: isRtl ? 8 : 0,
      marginRight: isRtl ? 0 : 8,
      lineHeight: isRtl ? 36 : 24,
      fontSize: 15,
      ...rtlSafeWeight('700'),
    },
    bullet_list_content: {
      flex: 1,
    },
    ordered_list_icon: {
      color: '#10B981',
      marginLeft: isRtl ? 8 : 0,
      marginRight: isRtl ? 0 : 8,
      lineHeight: isRtl ? 36 : 24,
      fontSize: 13.5,
      ...rtlSafeWeight('700'),
    },
    ordered_list_content: {
      flex: 1,
    },
    code_inline: {
      backgroundColor: isDark ? 'rgba(56,189,248,0.12)' : 'rgba(14,165,233,0.10)',
      color: isDark ? '#7DD3FC' : '#0369A1',
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: 6,
      fontSize: 13,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    fence: {
      backgroundColor: isDark ? '#0B0E17' : '#F1F5F9',
      borderColor: cardBorder,
      borderWidth: 1,
      borderRadius: 12,
      padding: 12,
      marginVertical: 8,
      color: isDark ? '#E2E8F0' : '#1E293B',
      fontSize: 12.5,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    code_block: {
      backgroundColor: isDark ? '#0B0E17' : '#F1F5F9',
      borderColor: cardBorder,
      borderWidth: 1,
      borderRadius: 12,
      padding: 12,
      marginVertical: 8,
      color: isDark ? '#E2E8F0' : '#1E293B',
      fontSize: 12.5,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    hr: {
      backgroundColor: cardBorder,
      height: 1,
      marginVertical: 12,
    },
    table: {
      borderWidth: 1,
      borderColor: cardBorder,
      borderRadius: 10,
      marginVertical: 8,
      overflow: 'hidden',
    },
    thead: {
      backgroundColor: isDark ? 'rgba(14,165,233,0.14)' : 'rgba(14,165,233,0.08)',
    },
    th: {
      padding: 8,
      color: isDark ? '#F8FAFC' : '#0F172A',
      borderBottomWidth: 1,
      borderColor: cardBorder,
      ...rtlSafeWeight('700'),
    },
    tr: {
      borderBottomWidth: 1,
      borderColor: cardBorder,
    },
    td: {
      padding: 8,
      color: textColor,
    },
    link: {
      color: isDark ? '#38BDF8' : '#0284C7',
      textDecorationLine: 'underline',
    },
    textgroup: {
      color: textColor,
    },
  });
}

interface MessageRowProps {
  msg: Message;
  isLast: boolean;
  prevUserText?: string;
  isDark: boolean;
  isBusy: boolean;
  isMsgCopied: boolean;
  copiedId: string | null;
  textColor: string;
  mutedColor: string;
  cardBg: string;
  cardBorder: string;
  userBubbleBg: string;
  userTextColor: string;
  orbitSpin: any;
  shimmerColor: any;
  cursorAnim: Animated.Value;
  ltrMarkdownStyles: any;
  rtlMarkdownStyles: any;
  ltrMarkdownRules: any;
  rtlMarkdownRules: any;
  onToggleThinking: (id: string) => void;
  onCopy: (id: string, text: string) => void;
  onSelectSource: (src: Source) => void;
  onRunQuery: (query: string, replaceBotId?: string | null) => void;
  thinkScrollRef: React.RefObject<ScrollView | null>;
}

const MessageRow = React.memo(function MessageRow({
  msg,
  isLast,
  prevUserText,
  isDark,
  isBusy,
  isMsgCopied,
  copiedId,
  textColor,
  mutedColor,
  cardBg,
  cardBorder,
  userBubbleBg,
  userTextColor,
  orbitSpin,
  shimmerColor,
  cursorAnim,
  ltrMarkdownStyles,
  rtlMarkdownStyles,
  ltrMarkdownRules,
  rtlMarkdownRules,
  onToggleThinking,
  onCopy,
  onSelectSource,
  onRunQuery,
  thinkScrollRef,
}: MessageRowProps) {
  if (msg.sender === 'user') {
    const userScript = classifyScript(msg.text, true);
    const userFontStyle =
      userScript === 'arabic'
        ? styles.userBubbleTextArabic
        : userScript === 'urdu'
        ? styles.userBubbleTextRtl
        : styles.userBubbleText;
    return (
      <View style={styles.userRow}>
        <View
          style={[
            styles.userBubble,
            { backgroundColor: userBubbleBg, borderColor: cardBorder },
          ]}
        >
          <Text
            style={[
              userFontStyle,
              { color: userTextColor },
            ]}
          >
            {msg.text}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.botBlock}>
      {/* Bot Header with Spinning Orbital Ring */}
      <View style={styles.botHeader}>
        <View style={styles.orbitalWrap}>
          {(msg.phase === 'thinking' || msg.phase === 'streaming') && (
            <Animated.View
              style={[
                styles.orbitalRingWrap,
                { transform: [{ rotate: orbitSpin }] },
              ]}
            >
              <Svg width={28} height={28}>
                <Defs>
                  <SvgLinearGradient id={`ring-${msg.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#0EA5E9" />
                    <Stop offset="50%" stopColor="#6366F1" />
                    <Stop offset="85%" stopColor="#10B981" />
                    <Stop offset="100%" stopColor="transparent" />
                  </SvgLinearGradient>
                </Defs>
                <Circle
                  cx={14}
                  cy={14}
                  r={12}
                  stroke={`url(#ring-${msg.id})`}
                  strokeWidth={2.5}
                  fill="none"
                  strokeDasharray="52 24"
                  strokeLinecap="round"
                />
              </Svg>
            </Animated.View>
          )}
          <View
            style={[
              styles.botAvatarInner,
              {
                backgroundColor: isDark
                  ? 'rgba(14,165,233,0.15)'
                  : 'rgba(14,165,233,0.10)',
              },
            ]}
          >
            <Sparkles
              size={12}
              color={isDark ? '#38BDF8' : '#0284C7'}
              strokeWidth={2}
            />
          </View>
        </View>

        <Text style={[styles.botBrandName, { color: textColor }]}>Deen.ai</Text>

        {msg.phase === 'thinking' && (
          <Animated.Text style={[styles.stageShimmerText, { color: shimmerColor }]}>
            {msg.activeStage || 'Classifying query...'}
          </Animated.Text>
        )}
      </View>

      {/* DeepSeek-style Collapsible Thinking Block */}
      <View style={styles.botIndented}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onToggleThinking(msg.id)}
          style={[
            styles.thinkingPill,
            msg.phase === 'thinking'
              ? isDark
                ? styles.thinkingPillActiveDark
                : styles.thinkingPillActiveLight
              : { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <Brain
            size={12}
            color={
              msg.phase === 'thinking'
                ? isDark
                  ? '#7DD3FC'
                  : '#0369A1'
                : mutedColor
            }
            strokeWidth={2}
          />
          <Text
            style={[
              styles.thinkingPillText,
              {
                color:
                  msg.phase === 'thinking'
                    ? isDark
                      ? '#7DD3FC'
                      : '#0369A1'
                    : mutedColor,
              },
            ]}
          >
            {msg.phase === 'thinking'
              ? `Thinking (${msg.thinkSeconds || '0.0'}s)`
              : `Thought for ${msg.thinkSeconds || '0.0'}s`}
          </Text>
          <View
            style={{
              transform: [{ rotate: msg.thinkingOpen ? '180deg' : '0deg' }],
            }}
          >
            <ChevronDown
              size={14}
              color={
                msg.phase === 'thinking'
                  ? isDark
                    ? '#7DD3FC'
                    : '#0369A1'
                  : mutedColor
              }
              strokeWidth={2}
            />
          </View>
        </TouchableOpacity>

        {msg.thinkingOpen && (
          <View
            style={[
              styles.thinkingTraceBox,
              {
                borderLeftColor: isDark
                  ? 'rgba(56,189,248,0.40)'
                  : 'rgba(14,165,233,0.40)',
              },
            ]}
          >
            <ScrollView
              ref={msg.phase === 'thinking' ? thinkScrollRef : undefined}
              nestedScrollEnabled
              style={styles.thinkingTraceScroll}
              onContentSizeChange={
                msg.phase === 'thinking'
                  ? () => thinkScrollRef.current?.scrollToEnd({ animated: false })
                  : undefined
              }
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={[
                  styles.thinkingTraceText,
                  { color: isDark ? '#94A3B8' : '#475569' },
                ]}
              >
                {msg.thinkingText || 'Reasoning...'}
                {msg.phase === 'thinking' && (
                  <Animated.Text
                    style={{
                      opacity: cursorAnim,
                      color: '#0EA5E9',
                    }}
                  >
                    {' ▌'}
                  </Animated.Text>
                )}
              </Text>
            </ScrollView>
          </View>
        )}
      </View>

      {/* Answer: ChatGPT-style live Markdown + distinct Quran/Hadith cards */}
      {Boolean(msg.text) && (
        <View style={styles.botIndented}>
          <Markdown
            style={msg.isRtl ? rtlMarkdownStyles : ltrMarkdownStyles}
            rules={msg.isRtl ? rtlMarkdownRules : ltrMarkdownRules}
            onLinkPress={() => false}
          >
            {normalizeMarkdownForChatGPT(msg.text, msg.phase === 'streaming')}
          </Markdown>
        </View>
      )}

      {/* Post-Stream Quran & Hadith Cards */}
      {msg.phase === 'done' && msg.scriptures && msg.scriptures.length > 0 && (
        <View style={[styles.botIndented, styles.scripturesStack]}>
          {msg.scriptures.map((sc, sIdx) => {
            const isQuran = sc.type === 'quran';
            const scKey = `${msg.id}-sc-${sIdx}`;
            const labelColor = isQuran
              ? isDark
                ? '#34D399'
                : '#047857'
              : isDark
                ? '#818CF8'
                : '#4338CA';
            return (
              <View
                key={scKey}
                style={[
                  styles.scriptureCard,
                  isQuran
                    ? isDark
                      ? styles.quranCardDark
                      : styles.quranCardLight
                    : isDark
                      ? styles.hadithCardDark
                      : styles.hadithCardLight,
                ]}
              >
                <View style={styles.scriptureHeader}>
                  <View style={styles.scriptureHeaderLeft}>
                    {isQuran ? (
                      <BookOpen size={14} color={labelColor} strokeWidth={2} />
                    ) : (
                      <ScrollText size={14} color={labelColor} strokeWidth={2} />
                    )}
                    <Text style={[styles.scriptureRefText, { color: labelColor }]}>
                      {isQuran ? 'QURAN' : 'HADITH'} • {sc.ref}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => onCopy(scKey, `${sc.arabic}\n${sc.translation}`)}
                    style={styles.iconPadBtn}
                  >
                    {copiedId === scKey ? (
                      <Check size={14} color="#10B981" strokeWidth={2} />
                    ) : (
                      <Copy size={14} color={mutedColor} strokeWidth={2} />
                    )}
                  </TouchableOpacity>
                </View>

                {Boolean(sc.arabic) && (
                  <Text style={[styles.scriptureArabic, { color: textColor }]}>
                    {sc.arabic}
                  </Text>
                )}

                {Boolean(sc.translation) && (
                  <Text
                    style={[
                      styles.scriptureTranslation,
                      sc.isRtl && styles.scriptureTranslationRtl,
                      { color: isDark ? '#CBD5E1' : '#334155' },
                    ]}
                  >
                    {sc.translation}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Sources + Actions + Follow-ups */}
      {msg.phase === 'done' && (
        <View style={[styles.botIndented, styles.postDoneStack]}>
          {msg.sources && msg.sources.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sourcesScrollContent}
            >
              {msg.sources.map((src, srcIdx) => (
                <TouchableOpacity
                  key={`${src.name}-${srcIdx}`}
                  onPress={() => onSelectSource(src)}
                  activeOpacity={0.75}
                  style={[
                    styles.sourceChip,
                    { backgroundColor: cardBg, borderColor: cardBorder },
                  ]}
                >
                  <Text style={[styles.sourceChipName, { color: textColor }]}>
                    {src.name}
                  </Text>
                  <Text style={styles.sourceChipSim}>{src.sim}%</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => onCopy(msg.id, msg.text)}
              style={styles.actionIconBtn}
            >
              {isMsgCopied ? (
                <Check size={14} color="#10B981" strokeWidth={2} />
              ) : (
                <Copy size={14} color={mutedColor} strokeWidth={2} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              disabled={isBusy}
              onPress={() => {
                if (prevUserText) onRunQuery(prevUserText, msg.id);
              }}
              style={[styles.actionIconBtn, isBusy && { opacity: 0.4 }]}
            >
              <RotateCcw size={14} color={mutedColor} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {msg.followUps && msg.followUps.length > 0 && isLast && (
            <View style={styles.followUpsWrap}>
              {msg.followUps.map((fq) => (
                <TouchableOpacity
                  key={fq}
                  onPress={() => onRunQuery(fq)}
                  activeOpacity={0.75}
                  style={[
                    styles.followUpChip,
                    { backgroundColor: cardBg, borderColor: cardBorder },
                  ]}
                >
                  <Text style={[styles.followUpText, { color: textColor }]}>
                    {fq}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
});

interface ComposerBarProps {
  cardBg: string;
  textColor: string;
  mutedColor: string;
  isBusy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

const ComposerBar = React.memo(function ComposerBar({
  cardBg,
  textColor,
  mutedColor,
  isBusy,
  onSend,
  onStop,
}: ComposerBarProps) {
  const [localText, setLocalText] = useState('');
  const canSend = localText.trim().length > 0 && !isBusy;

  const handleChange = useCallback((val: string) => {
    setLocalText(val);
    if (val.length > 0) {
      triggerTypeHaptic();
    }
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = localText.trim();
    if (!trimmed || isBusy) return;
    setLocalText('');
    onSend(trimmed);
  }, [localText, isBusy, onSend]);

  return (
    <View style={styles.composerOuter}>
      <LinearGradient
        colors={[
          'rgba(56,189,248,0.50)',
          'rgba(129,140,248,0.40)',
          'rgba(52,211,153,0.50)',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.composerGradientBorder}
      >
        <View style={[styles.composerInner, { backgroundColor: cardBg }]}>
          <TextInput
            value={localText}
            onChangeText={handleChange}
            onSubmitEditing={handleSubmit}
            placeholder="Ask Deen.ai anything..."
            placeholderTextColor={mutedColor}
            editable={!isBusy}
            multiline
            style={[styles.composerInput, { color: textColor }]}
          />

          {isBusy ? (
            <TouchableOpacity
              onPress={onStop}
              activeOpacity={0.8}
              style={styles.stopBtn}
            >
              <Square size={14} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              disabled={!canSend}
              onPress={handleSubmit}
              activeOpacity={0.8}
              style={{ opacity: canSend ? 1 : 0.35 }}
            >
              <LinearGradient
                colors={['#0EA5E9', '#6366F1', '#10B981']}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
                style={styles.sendBtn}
              >
                <ArrowUp size={16} color="#FFFFFF" strokeWidth={2.2} />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
    </View>
  );
});

export default function ChatScreen({ route }: { route?: any; navigation?: any }) {
  const { isDark, toggleTheme, hapticsEnabled } = useTheme();

  // Exact palette from deen_ai_response_ux.jsx
  const pageBg = isDark ? '#07080D' : '#F4F6FB';
  const headerBg = isDark ? 'rgba(15, 17, 26, 0.85)' : 'rgba(255, 255, 255, 0.85)';
  const cardBg = isDark ? '#0F111A' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.10)';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';
  const userBubbleBg = isDark ? '#161925' : '#EAEFF8';
  const userTextColor = isDark ? '#F1F5F9' : '#0F172A';

  const statusBarPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 6 : 8;

  const [messages, setMessages] = useState<Message[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<Source | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Session history modal (accessible by tapping header sidebar button)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ id: string; title: string } | null>(null);
  const [renameInput, setRenameInput] = useState('');

  const feedRef = useRef<ScrollView>(null);
  const messagesRef = useRef<Message[]>(messages);
  messagesRef.current = messages;
  const thinkScrollRef = useRef<ScrollView>(null);
  const rafRef = useRef<number>(0);
  const timerIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const thinkingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const thinkingStartRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastScrollAtRef = useRef<number>(0);
  const lastHandledConvRef = useRef<string | null>(null);
  const lastHandledQuestionRef = useRef<string | null>(null);
  const activeSessionRef = useRef<string | null>(null);
  const activeBotIdRef = useRef<string | null>(null);
  const botSavedRef = useRef<boolean>(false);
  const runSeqRef = useRef<number>(0);
  const thinkingPendingRef = useRef<string>('');
  const activeStagePendingRef = useRef<string>('');

  const ltrMarkdownStyles = useMemo(
    () => buildMarkdownStyles(isDark, false, textColor, mutedColor, cardBorder),
    [isDark, textColor, mutedColor, cardBorder]
  );
  const rtlMarkdownStyles = useMemo(
    () => buildMarkdownStyles(isDark, true, textColor, mutedColor, cardBorder),
    [isDark, textColor, mutedColor, cardBorder]
  );
  const ltrMarkdownRules = useMemo(
    () => buildMarkdownRules(isDark, false, textColor),
    [isDark, textColor]
  );
  const rtlMarkdownRules = useMemo(
    () => buildMarkdownRules(isDark, true, textColor),
    [isDark, textColor]
  );

  // Streaming buffer refs for 60fps character drain
  const targetAnswerRef = useRef('');
  const ragFinishedRef = useRef(false);
  const finalResultRef = useRef<{
    answer: string;
    fullThinking: string;
    sources: Source[];
    totalSecs: string;
    isRtl: boolean;
  } | null>(null);

  // Animations matching deen_ai_response_ux.jsx
  const orbitAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const cursorAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isBusy) {
      orbitAnim.setValue(0);
      shimmerAnim.setValue(0);
      cursorAnim.setValue(1);
      return;
    }
    const orbitLoop = Animated.loop(
      Animated.timing(orbitAnim, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const cursorLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, { toValue: 0.2, duration: 450, useNativeDriver: true }),
        Animated.timing(cursorAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
      ])
    );
    orbitLoop.start();
    cursorLoop.start();
    return () => {
      orbitLoop.stop();
      cursorLoop.stop();
    };
  }, [isBusy, orbitAnim, cursorAnim]);

  const orbitSpin = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const shimmerColor = '#0EA5E9';

  const playTick = useCallback(
    (kind: 'send' | 'stream' | 'done' = 'stream') => {
      if (!hapticsEnabled) return;
      if (kind === 'send') triggerHaptic('sendMessage');
      else if (kind === 'done') triggerHaptic('success');
      else triggerStreamWordHaptic();
    },
    [hapticsEnabled]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    const id = setTimeout(() => setToast(null), 2200);
    timerIdsRef.current.push(id);
  }, []);

  const clearTimers = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (thinkingIntervalRef.current) {
      clearInterval(thinkingIntervalRef.current);
      thinkingIntervalRef.current = null;
    }
    timerIdsRef.current.forEach((id) => clearTimeout(id));
    timerIdsRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const scrollToBottom = useCallback(() => {
    const now = Date.now();
    if (now - lastScrollAtRef.current < 120) return;
    lastScrollAtRef.current = now;
    feedRef.current?.scrollToEnd({ animated: false });
  }, []);

  const toggleThinking = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, thinkingOpen: !m.thinkingOpen } : m))
    );
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const sessionsData = await dbService.getConversations();
      if (Array.isArray(sessionsData)) {
        setSessions(
          sessionsData
            .filter((s: any) => s && s.id)
            .map((s: any) => {
              const rawTime = Number(s.updated_at) || Date.parse(s.updated_at) || Date.now();
              return {
                id: String(s.id),
                title: String(s.title || 'Islamic Conversation'),
                time: new Date(rawTime).toLocaleDateString(),
                messages: [],
              };
            })
        );
      }
    } catch (e) {
      console.error('Load sessions error:', e);
    }
  }, []);

  const loadConversation = useCallback(async (conversationId: string) => {
    if (!conversationId) return;
    try {
      runSeqRef.current += 1;
      clearTimers();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsBusy(false);
      const messagesData = await dbService.getMessages(conversationId);
      const safeMessages = Array.isArray(messagesData) ? messagesData : [];
      const formatted: Message[] = safeMessages.map((msg: any, index: number) => {
        const rawSources = msg?.sources;
        const parsedSources = typeof rawSources === 'string'
          ? (() => { try { return JSON.parse(rawSources); } catch { return []; } })()
          : Array.isArray(rawSources) ? rawSources : [];
        const contentRaw = msg?.content ?? msg?.text ?? msg?.answer ?? '';
        const content = typeof contentRaw === 'string' ? contentRaw : String(contentRaw || '');
        const rawRole = msg?.role || msg?.sender;
        const isUser = rawRole === 'user';
        const rawTs = Number(msg?.timestamp) || Date.parse(msg?.timestamp) || Date.now();
        return {
          id: msg?.id ? String(msg.id) : `loaded-${index}-${rawTs}`,
          text: content,
          sender: isUser ? 'user' : 'bot',
          timestamp: new Date(rawTs),
          sources: normalizeSources(parsedSources),
          phase: 'done',
          thinkSeconds: '0.0',
          thinkingText: '',
          thinkingOpen: false,
          scriptures: isUser ? [] : parseIslamicBlocks(content),
          followUps: [],
          isRtl: detectUrduScript(content),
        };
      });
      setMessages(formatted);
      setCurrentSessionId(conversationId);
      setDrawerOpen(false);
      timerIdsRef.current.push(setTimeout(() => feedRef.current?.scrollToEnd({ animated: false }), 60));
    } catch (e: any) {
      setDrawerOpen(false);
      showToast('Could not load conversation');
    }
  }, [clearTimers, showToast]);

  const saveConversation = useCallback(async (sessionId: string, title: string) => {
    try {
      await dbService.saveConversation(sessionId, title, Date.now());
      setSessions((prev) => {
        const exists = prev.find((s) => s.id === sessionId);
        if (exists) return prev.map((s) => (s.id === sessionId ? { ...s, title, time: 'Just now' } : s));
        return [{ id: sessionId, title, time: 'Just now', messages: [] }, ...prev];
      });
    } catch (e) {
      console.error('Save conversation error:', e);
    }
  }, []);

  const saveMessage = useCallback(
    async (sessionId: string, id: string, role: 'user' | 'bot', text: string, sources?: Source[]) => {
      try {
        await dbService.saveMessage(sessionId, id, role, text, Date.now(), JSON.stringify(sources || []));
      } catch (e) {
        console.error('Save message error:', e);
      }
    },
    []
  );

  const openRenameModal = useCallback((session: ChatSession) => {
    triggerHaptic('buttonPress');
    setRenameTarget({ id: session.id, title: session.title });
    setRenameInput(session.title);
  }, []);

  const submitRename = useCallback(async () => {
    const trimmed = renameInput.trim();
    if (!renameTarget || !trimmed) return;
    try {
      await dbService.renameConversation(renameTarget.id, trimmed);
      setSessions((prev) =>
        prev.map((s) => (s.id === renameTarget.id ? { ...s, title: trimmed } : s))
      );
      setRenameTarget(null);
      setRenameInput('');
      triggerHaptic('success');
      showToast('Session renamed');
    } catch {
      showToast('Failed to rename session');
    }
  }, [renameTarget, renameInput, showToast]);

  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      triggerHaptic('buttonPress');
      try {
        await dbService.deleteConversation(sessionId);
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        if (currentSessionId === sessionId || activeSessionRef.current === sessionId) {
          runSeqRef.current += 1;
          clearTimers();
          if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
          }
          setIsBusy(false);
          setCurrentSessionId(null);
          activeSessionRef.current = null;
          activeBotIdRef.current = null;
          setMessages([]);
        }
        showToast('Session deleted');
      } catch {
        showToast('Failed to delete session');
      }
    },
    [currentSessionId, clearTimers, showToast]
  );

  const stopGeneration = useCallback(() => {
    runSeqRef.current += 1;
    clearTimers();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsBusy(false);
    playTick('send');
    const pendingThink = thinkingPendingRef.current;
    thinkingPendingRef.current = '';
    const partial = targetAnswerRef.current.trim();
    if (!botSavedRef.current && partial && activeSessionRef.current && activeBotIdRef.current) {
      botSavedRef.current = true;
      saveMessage(activeSessionRef.current, activeBotIdRef.current, 'bot', partial, []);
    }
    setMessages((prev) =>
      prev.map((m) =>
        m.phase === 'thinking' || m.phase === 'streaming'
          ? {
            ...m,
            phase: 'done',
            thinkingOpen: false,
            thinkingText: (m.thinkingText || '') + pendingThink,
            text: m.text || partial || 'Generation stopped.',
          }
          : m
      )
    );
  }, [clearTimers, playTick, saveMessage]);

  const startNewChat = useCallback(() => {
    runSeqRef.current += 1;
    clearTimers();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsBusy(false);
    setCurrentSessionId(null);
    activeSessionRef.current = null;
    activeBotIdRef.current = null;
    setMessages([]);
    setDrawerOpen(false);
    playTick('send');
  }, [clearTimers, playTick]);

  const copyText = useCallback(
    (id: string, text: string) => {
      try {
        Clipboard.setString(text);
      } catch {
        // Ignore clipboard fallback
      }
      setCopiedId(id);
      playTick('send');
      showToast('Copied to clipboard');
      const tid = setTimeout(() => setCopiedId(null), 1500);
      timerIdsRef.current.push(tid);
    },
    [playTick, showToast]
  );

  const runQuery = useCallback(
    async (rawQuery: string, replaceBotId: string | null = null) => {
      const queryText = rawQuery.trim();
      if (!queryText || isBusy) return;

      clearTimers();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      playTick('send');
      setIsBusy(true);

      const sessionId = currentSessionId || Date.now().toString();
      if (!currentSessionId) {
        setCurrentSessionId(sessionId);
        saveConversation(sessionId, queryText.slice(0, 42));
      }

      const botId = replaceBotId || `bot-${Date.now() + 1}`;
      const thisRunSeq = ++runSeqRef.current;
      activeSessionRef.current = sessionId;
      activeBotIdRef.current = botId;
      botSavedRef.current = false;
      thinkingStartRef.current = performance.now();
      thinkingPendingRef.current = '';
      activeStagePendingRef.current = 'Classifying query...';
      targetAnswerRef.current = '';
      ragFinishedRef.current = false;
      finalResultRef.current = null;

      const botInitial: Message = {
        id: botId,
        sender: 'bot',
        phase: 'thinking',
        activeStage: 'Classifying query...',
        thinkSeconds: '0.0',
        thinkingText: '',
        thinkingOpen: true,
        text: '',
        isRtl: detectUrduScript(queryText),
        scriptures: [],
        sources: [],
        followUps: [],
      };

      if (replaceBotId) {
        setMessages((prev) => prev.map((m) => (m.id === replaceBotId ? botInitial : m)));
      } else {
        const userMsg: Message = { id: `u-${Date.now()}`, sender: 'user', text: queryText };
        setMessages((prev) => [...prev, userMsg, botInitial]);
        saveMessage(sessionId, userMsg.id, 'user', queryText);
      }
      timerIdsRef.current.push(setTimeout(scrollToBottom, 30));

      // Coalesced thinking timer (200ms) so JS thread stays responsive and Stop tap is instant
      thinkingIntervalRef.current = setInterval(() => {
        if (thisRunSeq !== runSeqRef.current) return;
        const elapsed = ((performance.now() - thinkingStartRef.current) / 1000).toFixed(1);
        const pendingThink = thinkingPendingRef.current;
        const pendingStage = activeStagePendingRef.current;
        thinkingPendingRef.current = '';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId && m.phase === 'thinking'
              ? {
                ...m,
                thinkSeconds: elapsed,
                activeStage: pendingStage || m.activeStage,
                thinkingText: pendingThink ? (m.thinkingText || '') + pendingThink : m.thinkingText,
              }
              : m
          )
        );
        if (pendingThink) scrollToBottom();
      }, 200);

      // Smooth word/character-cadence Markdown drain with per-word micro-haptics
      let ansPos = 0;
      let lastAnsTime = performance.now();
      let drainStarted = false;

      const stepAnswer = () => {
        if (thisRunSeq !== runSeqRef.current) return;
        const now = performance.now();
        const target = targetAnswerRef.current;

        if (now - lastAnsTime >= 52 && ansPos < target.length) {
          lastAnsTime = now;
          const remaining = target.length - ansPos;
          // Advance cleanly to next word boundary (or bounded batch when catching up)
          const minStep = remaining > 180 ? 12 : remaining > 80 ? 7 : 3;
          let nextPos = Math.min(target.length, ansPos + minStep);
          while (
            nextPos < target.length &&
            nextPos - ansPos < 18 &&
            !/\s|[.,!?;:\u060C\u061B\u06D4]/.test(target[nextPos])
          ) {
            nextPos++;
          }
          const deltaSlice = target.slice(ansPos, nextPos);
          ansPos = nextPos;

          const slice = target.slice(0, ansPos);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId
                ? {
                  ...m,
                  phase: 'streaming',
                  thinkingOpen: false,
                  text: slice,
                  isRtl: detectUrduScript(slice) || m.isRtl,
                }
                : m
            )
          );

          if (/[\s\u0600-\u06FFa-zA-Z0-9]/.test(deltaSlice)) {
            triggerStreamWordHaptic();
          }
          scrollToBottom();
        }

        if (!ragFinishedRef.current || ansPos < targetAnswerRef.current.length) {
          rafRef.current = requestAnimationFrame(stepAnswer);
        } else if (finalResultRef.current) {
          const finalData = finalResultRef.current;
          const finishId = setTimeout(() => {
            setIsBusy(false);
            playTick('done');
            const scriptures = parseIslamicBlocks(finalData.answer);
            const followUps = finalData.isRtl
              ? ['What about silver nisab?', 'What are the Fard acts inside Namaz?']
              : ['Explain in more detail', 'Show in Urdu (اردو)'];

            setMessages((prev) =>
              prev.map((m) =>
                m.id === botId
                  ? {
                    ...m,
                    phase: 'done',
                    text: finalData.answer,
                    thinkingText: finalData.fullThinking || m.thinkingText,
                    thinkSeconds: finalData.totalSecs,
                    thinkingOpen: false,
                    isRtl: finalData.isRtl,
                    scriptures,
                    sources: finalData.sources,
                    followUps,
                  }
                  : m
              )
            );
            if (!botSavedRef.current && finalData.answer) {
              botSavedRef.current = true;
              saveMessage(sessionId, botId, 'bot', finalData.answer, finalData.sources);
            }
            timerIdsRef.current.push(setTimeout(scrollToBottom, 40));
          }, 120);
          timerIdsRef.current.push(finishId);
        }
      };

      const ensureDrainStarted = () => {
        if (thisRunSeq !== runSeqRef.current) return;
        if (!drainStarted) {
          drainStarted = true;
          if (thinkingIntervalRef.current) {
            clearInterval(thinkingIntervalRef.current);
            thinkingIntervalRef.current = null;
          }
          const flushedThinking = thinkingPendingRef.current;
          thinkingPendingRef.current = '';
          const totalSecs = ((performance.now() - thinkingStartRef.current) / 1000).toFixed(1);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId
                ? {
                  ...m,
                  phase: 'streaming',
                  thinkSeconds: totalSecs,
                  thinkingOpen: false,
                  thinkingText: flushedThinking ? (m.thinkingText || '') + flushedThinking : m.thinkingText,
                }
                : m
            )
          );
          rafRef.current = requestAnimationFrame(stepAnswer);
        }
      };

      try {
        const snapshot = messagesRef.current;
        let priorList: Message[] = snapshot;
        if (replaceBotId) {
          const targetIdx = snapshot.findIndex((m) => m.id === replaceBotId);
          if (targetIdx > 0) {
            // Exclude the bot message being regenerated and its preceding user message (passed as queryText)
            const cutIdx = snapshot[targetIdx - 1]?.sender === 'user' ? targetIdx - 1 : targetIdx;
            priorList = snapshot.slice(0, cutIdx);
          }
        }
        const historyPayload = priorList
          .filter((m) => m.id !== botId && m.text && m.text.trim().length > 0 && m.phase !== 'thinking')
          .slice(-10)
          .map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          }));

        const result = await ragService.ragQuery(queryText, {
          history: historyPayload,
          onProgress: (step: string, message: string) => {
            if (thisRunSeq !== runSeqRef.current) return;
            const label = RAG_STEP_LABELS[step] || message || 'Reasoning...';
            activeStagePendingRef.current = label;
          },
          onThinkingToken: (token: string) => {
            if (thisRunSeq !== runSeqRef.current) return;
            thinkingPendingRef.current += token;
          },
          onToken: (token: string) => {
            if (thisRunSeq !== runSeqRef.current) return;
            targetAnswerRef.current += token;
            ensureDrainStarted();
          },
          stream: true,
          signal: abortControllerRef.current?.signal,
        });

        if (thisRunSeq !== runSeqRef.current) return;

        const fullAnswer = (result?.answer || targetAnswerRef.current || '').trim();
        const fullThinking = result?.fullThinking || '';
        const sources = normalizeSources(result?.sources || []);
        const totalSecs = ((performance.now() - thinkingStartRef.current) / 1000).toFixed(1);
        const isRtl = detectUrduScript(fullAnswer);

        if (fullAnswer.length > targetAnswerRef.current.length) {
          targetAnswerRef.current = fullAnswer;
        }
        // Persist bot answer immediately so it is never lost if user leaves before drain finishes
        if (!botSavedRef.current && fullAnswer) {
          botSavedRef.current = true;
          saveMessage(sessionId, botId, 'bot', fullAnswer, sources);
        }
        finalResultRef.current = {
          answer: fullAnswer,
          fullThinking,
          sources,
          totalSecs,
          isRtl,
        };
        ragFinishedRef.current = true;
        ensureDrainStarted();
      } catch (err: any) {
        if (thisRunSeq !== runSeqRef.current) return;
        if (thinkingIntervalRef.current) {
          clearInterval(thinkingIntervalRef.current);
          thinkingIntervalRef.current = null;
        }
        cancelAnimationFrame(rafRef.current);
        setIsBusy(false);
        const isAborted = err?.name === 'AbortError';
        const errMsg = isAborted ? targetAnswerRef.current : (err?.message || 'Unable to process query right now.');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? {
                ...m,
                phase: 'done',
                thinkingOpen: false,
                text: errMsg || m.text || 'Generation stopped.',
              }
              : m
          )
        );
        if (!isAborted) {
          showToast('Error generating response');
        }
      }
    },
    [isBusy, clearTimers, playTick, currentSessionId, saveConversation, saveMessage, scrollToBottom, showToast]
  );

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      loadSessions();
    });
    return () => task.cancel();
  }, [loadSessions]);

  useEffect(() => {
    const convId = route?.params?.conversationId;
    if (convId && convId !== lastHandledConvRef.current) {
      lastHandledConvRef.current = convId;
      loadConversation(convId);
    }
  }, [route?.params?.conversationId, loadConversation]);

  useEffect(() => {
    const initQ = route?.params?.initialQuestion;
    if (initQ && initQ !== lastHandledQuestionRef.current) {
      lastHandledQuestionRef.current = initQ;
      runQuery(initQ);
    }
  }, [route?.params?.initialQuestion, runQuery]);

  const filteredSessions = useMemo(() => {
    if (!sessionSearch) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(sessionSearch.toLowerCase()));
  }, [sessions, sessionSearch]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Bar */}
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: headerBg,
              borderBottomColor: cardBorder,
              paddingTop: statusBarPad,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.topBarLeft}
            activeOpacity={0.75}
            onPress={() => {
              setDrawerOpen(true);
              InteractionManager.runAfterInteractions(() => {
                loadSessions();
              });
            }}
          >
            <LinearGradient
              colors={['rgba(14,165,233,0.20)', 'rgba(99,102,241,0.20)', 'rgba(16,185,129,0.20)']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={styles.brandIconBox}
            >
              <PanelLeft size={16} color="#0EA5E9" strokeWidth={2} />
            </LinearGradient>
            <View>
              <Text style={[styles.topBarTitle, { color: textColor }]}>Deen.ai</Text>
              <Text style={[styles.topBarSubtitle, { color: mutedColor }]}>
                Ask Islamic Questions
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.topBarActions}>
            <TouchableOpacity
              onPress={() => toggleTheme()}
              activeOpacity={0.7}
              style={[styles.headerBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            >
              {isDark ? (
                <Sun size={14} color="#FBBF24" strokeWidth={2} />
              ) : (
                <Moon size={14} color="#334155" strokeWidth={2} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={startNewChat}
              activeOpacity={0.7}
              style={[styles.headerBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            >
              <Plus size={16} color={textColor} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Chat Feed */}
        <ScrollView
          ref={feedRef}
          style={styles.feedScroll}
          contentContainerStyle={[
            styles.feedContent,
            messages.length === 0 && styles.feedContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && (
            <View style={styles.emptyState}>
              <LinearGradient
                colors={['rgba(14,165,233,0.20)', 'rgba(16,185,129,0.20)']}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
                style={styles.emptyBadge}
              >
                <Sparkles size={20} color="#0EA5E9" strokeWidth={2} />
              </LinearGradient>
              <Text style={[styles.emptyTitle, { color: textColor }]}>
                Ask any Islamic question
              </Text>
              <Text style={[styles.emptyDesc, { color: mutedColor }]}>
                Ask in English, Urdu, or Roman Urdu for authentic Quran, Hadith, and Hanafi Fiqh answers.
              </Text>
            </View>
          )}

          {messages.map((msg, idx) => (
            <MessageRow
              key={msg.id}
              msg={msg}
              isLast={idx === messages.length - 1}
              prevUserText={idx > 0 ? messages[idx - 1]?.text : undefined}
              isDark={isDark}
              isBusy={isBusy}
              isMsgCopied={copiedId === msg.id}
              copiedId={copiedId}
              textColor={textColor}
              mutedColor={mutedColor}
              cardBg={cardBg}
              cardBorder={cardBorder}
              userBubbleBg={userBubbleBg}
              userTextColor={userTextColor}
              orbitSpin={orbitSpin}
              shimmerColor={shimmerColor}
              cursorAnim={cursorAnim}
              ltrMarkdownStyles={ltrMarkdownStyles}
              rtlMarkdownStyles={rtlMarkdownStyles}
              ltrMarkdownRules={ltrMarkdownRules}
              rtlMarkdownRules={rtlMarkdownRules}
              onToggleThinking={toggleThinking}
              onCopy={copyText}
              onSelectSource={setActiveSource}
              onRunQuery={runQuery}
              thinkScrollRef={thinkScrollRef}
            />
          ))}
        </ScrollView>

        {/* Bottom Isolated Composer (zero feed re-renders while typing) */}
        <ComposerBar
          cardBg={cardBg}
          textColor={textColor}
          mutedColor={mutedColor}
          isBusy={isBusy}
          onSend={runQuery}
          onStop={stopGeneration}
        />

        {/* Toast Overlay */}
        {toast && (
          <View
            style={[
              styles.toastContainer,
              {
                backgroundColor: isDark ? '#161925' : '#0F172A',
                borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#1E293B',
              },
            ]}
          >
            <Check size={14} color="#34D399" strokeWidth={2.5} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* Source Detail Bottom Sheet Modal */}
        <Modal
          visible={Boolean(activeSource)}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setActiveSource(null)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setActiveSource(null)}
            style={styles.sheetBackdrop}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => { }}
              style={[
                styles.sheetCard,
                { backgroundColor: cardBg, borderTopColor: cardBorder },
              ]}
            >
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: textColor }]}>
                  {activeSource?.name}
                </Text>
                <TouchableOpacity
                  onPress={() => setActiveSource(null)}
                  style={styles.iconPadBtn}
                >
                  <X size={16} color={mutedColor} strokeWidth={2} />
                </TouchableOpacity>
              </View>
              <Text style={styles.sheetMeta}>
                {activeSource?.topic} • {activeSource?.sim}% match
              </Text>
              <View
                style={[
                  styles.sheetExcerptBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.05)'
                      : '#F1F5F9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sheetExcerptText,
                    { color: isDark ? '#CBD5E1' : '#334155' },
                  ]}
                >
                  {activeSource?.excerpt}
                </Text>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Session History Drawer Modal */}
        <Modal
          visible={drawerOpen}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={styles.drawerWrap}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setDrawerOpen(false)}
              style={styles.drawerOverlay}
            />
            <View style={[styles.drawerContent, { backgroundColor: cardBg }]}>
              <View style={[styles.drawerHeader, { borderBottomColor: cardBorder }]}>
                <Text style={[styles.drawerTitle, { color: textColor }]}>
                  Session History
                </Text>
                <TouchableOpacity
                  onPress={() => setDrawerOpen(false)}
                  style={styles.iconPadBtn}
                >
                  <X size={20} color={textColor} strokeWidth={2} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={[
                  styles.drawerSearch,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                    borderColor: cardBorder,
                    color: textColor,
                  },
                ]}
                value={sessionSearch}
                onChangeText={setSessionSearch}
                placeholder="Search sessions..."
                placeholderTextColor={mutedColor}
              />
              <ScrollView style={styles.drawerList}>
                {filteredSessions.map((session) => (
                  <View
                    key={session.id}
                    style={[
                      styles.drawerSessionRow,
                      {
                        backgroundColor: isDark ? '#161925' : '#F4F6FB',
                        borderColor:
                          currentSessionId === session.id
                            ? '#0EA5E9'
                            : cardBorder,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.drawerSessionTap}
                      onPress={() => loadConversation(session.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[styles.drawerSessionTitle, { color: textColor }]}
                        numberOfLines={1}
                      >
                        {session.title}
                      </Text>
                      <Text style={[styles.drawerSessionTime, { color: mutedColor }]}>
                        {session.time}
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.drawerSessionActions}>
                      <TouchableOpacity
                        onPress={() => openRenameModal(session)}
                        style={styles.drawerActionBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      >
                        <Pencil size={14} color={mutedColor} strokeWidth={2} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteSession(session.id)}
                        style={styles.drawerActionBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      >
                        <Trash2 size={14} color="#EF4444" strokeWidth={2} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                {filteredSessions.length === 0 && (
                  <Text style={[styles.drawerEmpty, { color: mutedColor }]}>
                    No sessions yet
                  </Text>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Rename Session Modal */}
        <Modal
          visible={Boolean(renameTarget)}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setRenameTarget(null)}
        >
          <View style={styles.renameBackdrop}>
            <View style={[styles.renameCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
              <Text style={[styles.renameTitle, { color: textColor }]}>Rename Session</Text>
              <TextInput
                value={renameInput}
                onChangeText={setRenameInput}
                placeholder="Enter session title..."
                placeholderTextColor={mutedColor}
                autoFocus
                style={[
                  styles.renameField,
                  {
                    color: textColor,
                    borderColor: cardBorder,
                    backgroundColor: isDark ? '#161925' : '#F8FAFC',
                  },
                ]}
              />
              <View style={styles.renameActions}>
                <TouchableOpacity
                  onPress={() => setRenameTarget(null)}
                  style={[styles.renameBtn, { borderColor: cardBorder, borderWidth: 1 }]}
                >
                  <Text style={[styles.renameBtnText, { color: mutedColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={submitRename}
                  style={[styles.renameBtn, { backgroundColor: '#0EA5E9' }]}
                >
                  <Text style={[styles.renameBtnText, { color: '#FFFFFF' }]}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flex: 1 },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIconBox: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.30)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 17,
  },
  topBarSubtitle: {
    fontSize: 11,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsBar: {
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  pillsContent: {
    paddingHorizontal: 14,
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  scenarioPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
  },
  scenarioPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  feedScroll: {
    flex: 1,
  },
  feedContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 20,
    paddingBottom: 24,
  },
  feedContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emptyBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.30)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 12,
    marginTop: 4,
    maxWidth: 260,
    textAlign: 'center',
    lineHeight: 18,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userBubble: {
    maxWidth: '82%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderBottomRightRadius: 6,
    borderWidth: 1,
  },
  userBubbleText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  userBubbleTextRtl: {
    fontSize: 16.5,
    lineHeight: 38,
    paddingVertical: 2,
    textAlign: 'right',
    fontFamily: 'NotoNastaliqUrdu-Regular',
  },
  userBubbleTextArabic: {
    fontSize: 18,
    lineHeight: 38,
    paddingVertical: 2,
    textAlign: 'right',
    fontFamily: 'Amiri-Regular',
  },
  botBlock: {
    width: '100%',
    gap: 10,
  },
  botHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orbitalWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orbitalRingWrap: {
    position: 'absolute',
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botAvatarInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botBrandName: {
    fontSize: 12,
    fontWeight: '700',
  },
  stageShimmerText: {
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  botIndented: {
    paddingLeft: 38,
  },
  thinkingPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
  },
  thinkingPillActiveDark: {
    backgroundColor: 'rgba(14, 165, 233, 0.10)',
    borderColor: 'rgba(56, 189, 248, 0.30)',
  },
  thinkingPillActiveLight: {
    backgroundColor: '#F0F9FF',
    borderColor: 'rgba(14, 165, 233, 0.25)',
  },
  thinkingPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  thinkingTraceBox: {
    marginTop: 8,
    paddingLeft: 12,
    paddingVertical: 4,
    borderLeftWidth: 2,
  },
  thinkingTraceScroll: {
    maxHeight: 160,
  },
  thinkingTraceText: {
    fontSize: 12,
    lineHeight: 19,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  answerTextLtr: {
    fontSize: 14.5,
    lineHeight: 24,
  },
  answerTextRtl: {
    fontSize: 18,
    lineHeight: 40,
    textAlign: 'right',
    fontFamily: 'NotoNastaliqUrdu-Regular',
  },
  scripturesStack: {
    gap: 10,
  },
  scriptureCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    gap: 8,
  },
  quranCardDark: {
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderColor: 'rgba(16, 185, 129, 0.20)',
    borderLeftColor: '#34D399',
  },
  quranCardLight: {
    backgroundColor: 'rgba(236, 253, 245, 0.70)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
    borderLeftColor: '#10B981',
  },
  hadithCardDark: {
    backgroundColor: 'rgba(99, 102, 241, 0.06)',
    borderColor: 'rgba(129, 140, 248, 0.20)',
    borderLeftColor: '#818CF8',
  },
  hadithCardLight: {
    backgroundColor: 'rgba(238, 242, 255, 0.70)',
    borderColor: 'rgba(99, 102, 241, 0.25)',
    borderLeftColor: '#6366F1',
  },
  scriptureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scriptureHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  scriptureRefText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    flexShrink: 1,
  },
  iconPadBtn: {
    padding: 4,
    borderRadius: 6,
  },
  scriptureArabic: {
    fontSize: 21,
    lineHeight: 45,
    textAlign: 'right',
    paddingTop: 4,
    fontFamily: 'Amiri-Regular',
  },
  scriptureTranslation: {
    fontSize: 12,
    lineHeight: 19,
  },
  scriptureTranslationRtl: {
    textAlign: 'right',
    fontFamily: 'NotoNastaliqUrdu-Regular',
    lineHeight: 26,
  },
  postDoneStack: {
    gap: 10,
  },
  sourcesScrollContent: {
    gap: 8,
    paddingBottom: 2,
    flexDirection: 'row',
  },
  sourceChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sourceChipName: {
    fontSize: 12,
    fontWeight: '600',
  },
  sourceChipSim: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionIconBtn: {
    padding: 6,
    borderRadius: 8,
  },
  followUpsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  followUpChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
  followUpText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  composerOuter: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 16,
  },
  composerGradientBorder: {
    padding: 1.5,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  composerInner: {
    borderRadius: 22.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  composerInput: {
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 6,
    paddingVertical: 4,
    maxHeight: 96,
  },
  stopBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 84,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.50)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 20,
    gap: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0EA5E9',
  },
  sheetExcerptBox: {
    padding: 12,
    borderRadius: 12,
  },
  sheetExcerptText: {
    fontSize: 12,
    lineHeight: 19,
  },
  drawerWrap: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  drawerContent: {
    width: '82%',
    maxWidth: 320,
    height: '100%',
    elevation: 24,
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    borderBottomWidth: 1,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  drawerSearch: {
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 14,
  },
  drawerList: {
    paddingHorizontal: 20,
  },
  drawerSessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  drawerSessionTap: {
    flex: 1,
    gap: 2,
  },
  drawerSessionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  drawerSessionTime: {
    fontSize: 11,
  },
  drawerSessionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  drawerActionBtn: {
    padding: 6,
    borderRadius: 8,
  },
  drawerEmpty: {
    fontSize: 14,
    marginTop: 20,
    textAlign: 'center',
  },
  inlineScriptureCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginVertical: 8,
    gap: 6,
  },
  inlineQuranDark: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.24)',
    borderLeftColor: '#34D399',
  },
  inlineQuranLight: {
    backgroundColor: 'rgba(236, 253, 245, 0.85)',
    borderColor: 'rgba(16, 185, 129, 0.28)',
    borderLeftColor: '#10B981',
  },
  inlineHadithDark: {
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderColor: 'rgba(129, 140, 248, 0.24)',
    borderLeftColor: '#818CF8',
  },
  inlineHadithLight: {
    backgroundColor: 'rgba(238, 242, 255, 0.85)',
    borderColor: 'rgba(99, 102, 241, 0.28)',
    borderLeftColor: '#6366F1',
  },
  inlineScriptureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineScriptureLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  inlineScriptureBody: {
    gap: 4,
  },
  renameBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  renameCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  renameTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  renameField: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  renameActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  renameBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  renameBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
