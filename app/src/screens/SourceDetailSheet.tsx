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
  withRepeat,
  useAnimatedGestureHandler,
  Easing,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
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

export default function SourceDetailSheet({ source, onClose }: SourceDetailSheetProps) {
  const { colors, tokens, isDark } = useTheme();
  
  const [showTranslation, setShowTranslation] = useState(true);
  const [fontSize, setFontSize] = useState(18);
  const [isBookmarked, setIsBookmarked] = useState(false);
  
  const SHEET_HEIGHT = SCREEN_HEIGHT * 0.85;

  // Animation values
  const translateY = useSharedValue(SHEET_HEIGHT);
  const opacity = useSharedValue(0);
  const handleOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const dragTranslation = useSharedValue(0);

  // Drag gesture handler
  const dragGesture = useAnimatedGestureHandler({
    onStart: (_, ctx: any) => {
      ctx.startY = translateY.value;
    },
    onActive: (event, ctx: any) => {
      const translation = event.translationY;
      const newY = ctx.startY + translation;
      translateY.value = Math.max(0, Math.min(newY, SCREEN_HEIGHT));
    },
    onEnd: (event) => {
      const velocity = event.velocityY;
      const currentY = translateY.value;
      
      if (velocity > 500 || currentY > SHEET_HEIGHT * 0.5) {
        // Close sheet
        translateY.value = withSpring(SCREEN_HEIGHT, { stiffness: 400, damping: 35 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(onClose)();
      } else {
        // Snap back
        translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
      }
    },
  });

  useEffect(() => {
    // Open animation
    translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(1, { duration: 300 });
    handleOpacity.value = withDelay(200, withTiming(1, { duration: 300 }));
    contentOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
  }, []);

  const handleClose = useCallback(() => {
    translateY.value = withSpring(SCREEN_HEIGHT, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(0, { duration: 200 });
    setTimeout(() => onClose(), 300);
  }, [onClose]);

  const handleFontSizeChange = useCallback((size: number) => {
    setFontSize(size);
    triggerHaptic('toggle');
  }, []);

  const handleCopy = useCallback(() => {
    // Clipboard.setString(source.arabic + '\n\n' + source.translation);
    triggerHaptic('success');
  }, []);

  const handleShare = useCallback(() => {
    // Share.share({ title: source.title, message: source.arabic + '\n\n' + source.translation });
    triggerHaptic('buttonPress');
  }, []);

  const handleBookmark = useCallback(() => {
    setIsBookmarked(!isBookmarked);
    triggerHaptic('success');
  }, []);

  // Animated styles
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const handleStyle = useAnimatedStyle(() => ({
    opacity: handleOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: interpolate(contentOpacity.value, [0, 1], [20, 0]) }],
  }));

  const dragIndicatorStyle = useAnimatedStyle(() => ({
    backgroundColor: (interpolate(translateY.value, [0, SHEET_HEIGHT * 0.3], ['#10B981', '#64748B'] as unknown as number[]) as unknown) as string,
  }));

  return (
    <GestureHandlerRootView style={styles.container}>
      <Animated.View style={{ ...styles.overlay, opacity }}>
        <PanGestureHandler onGestureEvent={dragGesture}>
          <Animated.View style={[styles.sheet, sheetStyle]}>
            {/* Drag Handle */}
            <Animated.View style={[styles.handle, handleStyle]}>
              <Animated.View style={[styles.dragIndicator, dragIndicatorStyle]} />
            </Animated.View>

            {/* Header */}
            <Animated.View style={[styles.header, contentStyle]}>
              <View style={styles.headerContent}>
                <View style={styles.headerMeta}>
                  <View style={[styles.sourceBadge, { backgroundColor: sourceColors[source.source] }]}>
                    <Text style={styles.sourceBadgeText}>{sourceIcons[source.source]}</Text>
                  </View>
                  <View style={styles.headerInfo}>
                    <Text style={styles.sourceType}>{sourceLabels[source.source]}</Text>
                    <Text style={styles.sourceTopic}>{source.topic}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={handleClose}
                  onPressIn={() => triggerHaptic('buttonPress')}
                >
                  <Text style={styles.closeIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Source Title & Reference */}
              <Animated.View style={[styles.titleSection, contentStyle]}>
                <Text style={styles.sourceTitle}>{source.title}</Text>
                <Text style={styles.sourceReference}>{source.reference}</Text>
              </Animated.View>

              {/* Font Size Slider */}
              <Animated.View style={[styles.fontSizeSection, contentStyle]}>
                <Text style={styles.fontSizeLabel}>Font Size</Text>
                <View style={styles.sliderContainer}>
                  <Text style={styles.fontSizeValue}>{fontSize}px</Text>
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
              </Animated.View>

              {/* Content */}
              <Animated.View style={[styles.content, contentStyle]}>
                {/* Arabic Text */}
                <View style={styles.arabicContainer}>
                  <Text style={[
                    styles.arabicText,
                    { fontSize, fontFamily: 'NotoNastaliqUrduVariable_400Regular' }
                  ]}>
                    {source.arabic}
                  </Text>
                </View>

                {/* Translation Toggle */}
                {showTranslation && (
                  <View style={styles.translationContainer}>
                    <Text style={styles.translationText}>{source.translation}</Text>
                  </View>
                )}

                {/* Reference */}
                <View style={styles.referenceContainer}>
                  <Text style={styles.referenceText}>— {source.reference}</Text>
                </View>
              </Animated.View>

              {/* Actions Bar */}
              <Animated.View style={[styles.actionsBar, contentStyle]}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleCopy}
                  onPressIn={() => triggerHaptic('buttonPress')}
                >
                  <Text style={styles.actionIcon}>📋</Text>
                  <Text style={styles.actionLabel}>Copy</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, isBookmarked && styles.actionButtonActive]}
                  onPress={() => { setIsBookmarked(!isBookmarked); triggerHaptic('success'); }}
                >
                  <Text style={styles.actionIcon}>{isBookmarked ? '🔖' : '🔖'}</Text>
                  <Text style={styles.actionLabel}>Bookmark</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleShare}
                  onPressIn={() => triggerHaptic('buttonPress')}
                >
                  <Text style={styles.actionIcon}>📤</Text>
                  <Text style={styles.actionLabel}>Share</Text>
                </TouchableOpacity>
              </Animated.View>
            </Animated.View>
            </Animated.View>
          </PanGestureHandler>
        </Animated.View>
      </GestureHandlerRootView>
    );
  }

const sourceColors: Record<string, string> = {
  quran: '#10B981',
  hadith: '#F59E0B',
  fatawa: '#3B82F6',
  bahar: '#8B5CF6',
};

const sourceIcons: Record<string, string> = {
  quran: '📖',
  hadith: '📜',
  fatawa: '⚖️',
  bahar: '📖',
};

const sourceLabels: Record<string, string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  fatawa: 'Fatawa',
  bahar: 'Bahar-e-Shariat',
};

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
    backgroundColor: '#121216',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: '#2A2A33',
    zIndex: 101,
    display: 'flex',
    flexDirection: 'column',
  },
  handle: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  dragIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#64748B',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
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
  sourceBadgeText: {
    fontSize: 18,
  },
  headerInfo: {
    gap: 2,
  },
  sourceType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  sourceTopic: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: '#F8FAFC',
  },
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sourceTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  sourceReference: {
    fontSize: 13,
    fontWeight: '500',
    color: '#10B981',
  },
  fontSizeSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  fontSizeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F8FAFC',
  },
  sliderContainer: {
    flex: 1,
    marginHorizontal: 16,
  },
  fontSizeValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10B981',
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
    color: '#F8FAFC',
  },
  translationContainer: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  translationText: {
    fontSize: 15,
    fontWeight: '400',
    color: '#E2E8F0',
    lineHeight: 24,
  },
  referenceContainer: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#2A2A33',
  },
  referenceText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#10B981',
    textAlign: 'center',
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2A2A33',
    backgroundColor: '#121216',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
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
    color: '#F8FAFC',
  },
});

