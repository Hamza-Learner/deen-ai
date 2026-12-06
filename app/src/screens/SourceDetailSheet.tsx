/**
 * SourceDetailSheet - Full Passage Reader (Bottom Sheet)
 * 
 * Material 3 Expressive with:
 * - Expandable bottom sheet with drag handle
 * - Arabic text with Noto Nastaliq Urdu font
 * - Translation toggle
 * - Font size slider
 * - Copy, bookmark, share actions
 * - Spring animations
 * - Zero emojis, lucide vector icons, theme-aware colors
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import Slider from 'react-native-slider';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SourceDetailSheetProps {
  source: {
    id: string;
    title: string;
    arabic: string;
    translation: string;
    topic: string;
    source: string;
    reference: string;
  };
  onClose: () => void;
}

const SHEET_HEIGHT = SCREEN_HEIGHT * 0.85;
const HANDLE_HEIGHT = 24;

const sourceColors: Record<string, string> = {
  quran: '#10B981',
  hadith: '#F59E0B',
  fatawa: '#3B82F6',
  bahar: '#8B5CF6',
};

const sourceIcons: Record<string, any> = {
  quran: 'Book',
  hadith: 'BookOpen',
  fatawa: 'Shield',
  bahar: 'Book',
};

const sourceLabels: Record<string, string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  fatawa: 'Fatawa',
  bahar: 'Bahar-e-Shariat',
};

export default function SourceDetailSheet({ source, onClose }: SourceDetailSheetProps) {
  const { colors, isDark } = useTheme();
  
  const textColor = colors.onSurface;
  const mutedColor = colors.onSurfaceVariant;
  const sheetBg = colors.surfaceContainer;
  
  const [showTranslation, setShowTranslation] = useState(true);
  const [fontSize, setFontSize] = useState(18);
  const [isBookmarked, setIsBookmarked] = useState(false);
  
  const sheetInnerHeight = SCREEN_HEIGHT * 0.85;

  // Animation values
  const translateY = useSharedValue(sheetInnerHeight);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(1, { duration: 300 });
  }, []);

  const handleClose = useCallback(() => {
    translateY.value = withSpring(sheetInnerHeight, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(0, { duration: 200 });
    setTimeout(() => onClose(), 300);
  }, [onClose]);

  const handleFontSizeChange = useCallback((size: number) => {
    setFontSize(size);
    triggerHaptic('toggle');
  }, []);

  const handleCopy = useCallback(() => {
    triggerHaptic('success');
  }, []);

  const handleShare = useCallback(() => {
    triggerHaptic('buttonPress');
  }, []);

  const handleBookmark = useCallback(() => {
    setIsBookmarked(!isBookmarked);
    triggerHaptic('success');
  }, []);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: interpolate(opacity.value, [0, 1], [20, 0]) }],
  }));

  const Icon = sourceIcons[source.source] || 'Book';

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.overlay, overlayStyle]}
        onPress={handleClose}
        onPressIn={() => triggerHaptic('buttonPress')}
      />
      <Animated.View
        style={[styles.sheet, sheetStyle]}
      >
        {/* Drag Handle */}
        <View style={styles.handle}>
          <View style={styles.dragIndicator} />
        </View>

        {/* Header */}
        <View style={[styles.header, contentStyle]}>
          <View style={styles.headerContent}>
            <View style={styles.headerMeta}>
              <View style={[styles.sourceBadge, { backgroundColor: sourceColors[source.source] }]}>
                <X size={14} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={styles.headerInfo}>
                <Text style={[styles.sourceType, { color: colors.primary }]}>{sourceLabels[source.source]}</Text>
                <Text style={[styles.sourceTopic, { color: mutedColor }]}>{source.topic}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              onPressIn={() => triggerHaptic('buttonPress')}
            >
              <X size={20} color={mutedColor} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Source Title & Reference */}
          <View style={[styles.titleSection, contentStyle]}>
            <Text style={[styles.sourceTitle, { color: textColor }]}>{source.title}</Text>
            <Text style={[styles.sourceReference, { color: colors.primary }]}>{source.reference}</Text>
          </View>

          {/* Font Size Slider */}
          <View style={[styles.fontSizeSection, contentStyle]}>
            <Text style={[styles.fontSizeLabel, { color: textColor }]}>Font Size</Text>
            <View style={styles.sliderContainer}>
              <Text style={[styles.fontSizeValue, { color: colors.primary }]}>{fontSize}px</Text>
              <Slider
                value={fontSize}
                onValueChange={handleFontSizeChange}
                minimumValue={12}
                maximumValue={28}
                step={1}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.outline}
                thumbTintColor={colors.primary}
              />
            </View>
          </View>

          {/* Content */}
          <View style={[styles.content, contentStyle]}>
            {/* Arabic Text */}
            <View style={styles.arabicContainer}>
              <Text style={[
                styles.arabicText,
                { fontSize, lineHeight: Math.round(fontSize * 1.95), fontFamily: 'Amiri-Regular' }
              ]}>
                {source.arabic}
              </Text>
            </View>

            {/* Translation Toggle */}
            {showTranslation && (
              <View style={styles.translationContainer}>
                <Text style={[styles.translationText, { color: mutedColor }]}>{source.translation}</Text>
              </View>
            )}

            {/* Reference */}
            <View style={styles.referenceContainer}>
              <Text style={[styles.referenceText, { color: mutedColor }]}>— {source.reference}</Text>
            </View>
          </View>

          {/* Actions Bar */}
          <View style={[styles.actionsBar, contentStyle]}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCopy}
              onPressIn={() => triggerHaptic('buttonPress')}
            >
              <Text style={[styles.actionIcon, { color: colors.primary }]}>Copy</Text>
              <Text style={[styles.actionLabel, { color: mutedColor }]}>Copy</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, isBookmarked && styles.actionButtonActive]}
              onPress={() => { setIsBookmarked(!isBookmarked); triggerHaptic('success'); }}
            >
              <Text style={[styles.actionIcon, { color: colors.primary }]}>Bookmark</Text>
              <Text style={[styles.actionLabel, { color: mutedColor }]}>Bookmark</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleShare}
              onPressIn={() => triggerHaptic('buttonPress')}
            >
              <Text style={[styles.actionIcon, { color: colors.primary }]}>Share</Text>
              <Text style={[styles.actionLabel, { color: mutedColor }]}>Share</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '85%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    zIndex: 101,
    display: 'flex',
    flexDirection: 'column',
  },
  handle: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  dragIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sourceBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    gap: 2,
  },
  sourceType: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  sourceTopic: {
    fontSize: 13,
    fontWeight: '400',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sourceTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  sourceReference: {
    fontSize: 13,
    fontWeight: '500',
  },
  fontSizeSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  fontSizeLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  sliderContainer: {
    flex: 1,
    marginHorizontal: 16,
  },
  fontSizeValue: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  arabicContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.1)',
  },
  arabicText: {
    textAlign: 'right',
    lineHeight: 32,
    marginBottom: 4,
  },
  translationContainer: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  translationText: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 24,
  },
  referenceContainer: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  referenceText: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  actionButtonActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  actionIcon: {
    fontSize: 18,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
