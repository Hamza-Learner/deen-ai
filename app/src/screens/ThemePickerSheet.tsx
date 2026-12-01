/**
 * ThemePickerSheet - Theme Selection Bottom Sheet
 * 
 * Material 3 Expressive with:
 * - Radio selection for Light/Dark/System
 * - Dynamic color seed picker
 * - Spring animations
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  Easing,
  interpolate,
  runOnJS,
  useAnimatedGestureHandler,
} from 'react-native-reanimated';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const THEME_OPTIONS = [
  { value: 'system', label: 'System', description: 'Follow device setting', icon: '📱' },
  { value: 'dark', label: 'Dark', description: 'Always dark mode', icon: '🌙' },
  { value: 'light', label: 'Light', description: 'Always light mode', icon: '☀️' },
];

const COLOR_SEEDS = [
  { name: 'Emerald (Default)', color: '#10B981', seed: undefined },
  { name: 'Blue', color: '#3B82F6', seed: '#3B82F6' },
  { name: 'Purple', color: '#8B5CF6', seed: '#8B5CF6' },
  { name: 'Pink', color: '#EC4899', seed: '#EC4899' },
  { name: 'Orange', color: '#F97316', seed: '#F97316' },
  { name: 'Teal', color: '#14B8A6', seed: '#14B8A6' },
  { name: 'Red', color: '#EF4444', seed: '#EF4444' },
  { name: 'Indigo', color: '#6366F1', seed: '#6366F1' },
];

interface ThemePickerSheetProps {
  currentMode: 'light' | 'dark' | 'system';
  onModeChange: (mode: 'light' | 'dark' | 'system') => void;
  dynamicColorSeed?: string;
  onColorSeedChange: (seed?: string) => void;
  onClose: () => void;
}

export default function ThemePickerSheet({ 
  currentMode, 
  onModeChange, 
  dynamicColorSeed, 
  onColorSeedChange, 
  onClose 
}: ThemePickerSheetProps) {
  const { colors, tokens, isDark } = useTheme();
  
  // Animation values
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);
  const handleOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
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
      if (velocity > 500 || currentY > SCREEN_HEIGHT * 0.5) {
        translateY.value = withSpring(SCREEN_HEIGHT, { stiffness: 400, damping: 35 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(onClose)();
      } else {
        translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
      }
    },
  });

  useEffect(() => {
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

  const handleModeChange = useCallback((mode: 'light' | 'dark' | 'system') => {
    onModeChange(mode);
    triggerHaptic('success');
  }, [onModeChange]);

  const handleColorSeedChange = useCallback((seed?: string) => {
    onColorSeedChange(seed);
    triggerHaptic('success');
  }, [onColorSeedChange]);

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

  return (
    <GestureHandlerRootView style={styles.container}>
      <Animated.View style={[styles.overlay, { opacity }]}>
        <PanGestureHandler onGestureEvent={dragGesture}>
          <Animated.View style={[styles.sheet, sheetStyle]}>
            {/* Drag Handle */}
            <Animated.View style={[styles.handle, handleStyle]}>
              <Animated.View style={styles.dragIndicator} />
            </Animated.View>

            {/* Header */}
            <Animated.View style={[styles.header, contentStyle]}>
              <Animated.Text style={styles.headerTitle}>Appearance</Animated.Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Animated.Text style={styles.closeIcon}>✕</Animated.Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Theme Mode Section */}
            <Animated.View style={[styles.section, contentStyle]}>
              <Animated.Text style={styles.sectionTitle}>Theme Mode</Animated.Text>
              <Animated.Text style={styles.sectionDescription}>
                Choose how Deen.ai appears on your device
              </Animated.Text>
              
              <View style={styles.optionsContainer}>
                {THEME_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionItem,
                      currentMode === option.value && styles.optionItemSelected,
                    ]}
                    onPress={() => handleModeChange(option.value as 'light' | 'dark' | 'system')}
                    onPressIn={() => triggerHaptic('buttonPress')}
                  >
                    <View style={styles.optionLeft}>
                      <Animated.Text style={styles.optionIcon}>{option.icon}</Animated.Text>
                      <View style={styles.optionTexts}>
                        <Animated.Text style={styles.optionLabel}>{option.label}</Animated.Text>
                        <Animated.Text style={styles.optionDescription}>{option.description}</Animated.Text>
                      </View>
                    </View>
                    <Animated.View style={[
                      styles.radioButton,
                      currentMode === option.value && styles.radioButtonSelected,
                    ]}>
                      <Animated.View style={[
                        styles.radioInner,
                        currentMode === option.value && styles.radioInnerSelected,
                      ]} />
                    </Animated.View>
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>

            {/* Color Seed Section */}
            <Animated.View style={[styles.section, contentStyle]}>
              <Animated.Text style={styles.sectionTitle}>Color Theme</Animated.Text>
              <Animated.Text style={styles.sectionDescription}>
                Personalize your app with a custom color seed
              </Animated.Text>
              
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.colorSeedsContent}
              >
                {COLOR_SEEDS.map((seed) => (
                  <TouchableOpacity
                    key={seed.name}
                    style={[
                      styles.colorSeedItem,
                      dynamicColorSeed === seed.seed && styles.colorSeedItemSelected,
                    ]}
                    onPress={() => handleColorSeedChange(seed.seed)}
                    onPressIn={() => triggerHaptic('buttonPress')}
                  >
                    <Animated.View style={[
                      styles.colorSeedCircle,
                      { backgroundColor: seed.color },
                      dynamicColorSeed === seed.seed && styles.colorSeedCircleSelected,
                    ]} />
                    <Animated.Text style={[
                      styles.colorSeedLabel,
                      dynamicColorSeed === seed.seed && styles.colorSeedLabelSelected,
                    ]}>{seed.name}</Animated.Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Animated.View>
          </Animated.View>
        </PanGestureHandler>
      </Animated.View>
    </GestureHandlerRootView>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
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
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
    marginBottom: 16,
  },
  optionsContainer: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  optionItemSelected: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionIcon: {
    fontSize: 24,
  },
  optionTexts: {
    gap: 2,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#F8FAFC',
  },
  optionDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#64748B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'transparent',
  },
  radioInnerSelected: {
    backgroundColor: '#10B981',
  },
  colorSeedsContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  colorSeedItem: {
    alignItems: 'center',
    gap: 8,
    width: 70,
  },
  colorSeedItemSelected: {
    // Selected styles handled by circle
  },
  colorSeedCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorSeedCircleSelected: {
    borderColor: '#10B981',
    transform: [{ scale: 1.1 }],
  },
  colorSeedLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
    width: 70,
  },
  colorSeedLabelSelected: {
    color: '#10B981',
    fontWeight: '600',
  },
});