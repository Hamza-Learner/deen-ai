/**
 * ThemePickerSheet - Theme Selection Bottom Sheet
 * 
 * Material 3 Expressive with:
 * - Radio selection for Light/Dark/System
 * - Dynamic color seed picker
 * - Spring animations
 * - Zero emojis, lucide vector icons, theme-aware colors
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { X, Moon, Sun, RefreshCw } from 'lucide-react-native';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const THEME_OPTIONS = [
  { value: 'system', label: 'System', description: 'Follow device setting', icon: RefreshCw },
  { value: 'dark', label: 'Dark', description: 'Always dark mode', icon: Moon },
  { value: 'light', label: 'Light', description: 'Always light mode', icon: Sun },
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
  const { colors, isDark } = useTheme();
  
  const textColor = colors.onSurface;
  const mutedColor = colors.onSurfaceVariant;
  const sheetBg = colors.surfaceContainer;

  // Animation values
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(1, { duration: 300 });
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

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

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
        <View style={styles.header}>
          <Animated.Text style={[styles.headerTitle, { color: textColor }]}>Appearance</Animated.Text>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            onPressIn={() => triggerHaptic('buttonPress')}
          >
            <X size={20} color={mutedColor} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* Theme Mode Section */}
        <View style={[styles.section]}>
          <Animated.Text style={[styles.sectionTitle, { color: textColor }]}>Theme Mode</Animated.Text>
          <Animated.Text style={[styles.sectionDescription, { color: mutedColor }]}>
            Choose how Deen.ai appears on your device
          </Animated.Text>
          
          <View style={styles.optionsContainer}>
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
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
                    <Icon size={20} color={currentMode === option.value ? colors.primary : mutedColor} strokeWidth={2} />
                    <View style={styles.optionTexts}>
                      <Animated.Text style={[styles.optionLabel, { color: textColor }]}>{option.label}</Animated.Text>
                      <Animated.Text style={[styles.optionDescription, { color: mutedColor }]}>{option.description}</Animated.Text>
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
              );
            })}
          </View>
        </View>

        {/* Color Seed Section */}
        <View style={[styles.section]}>
          <Animated.Text style={[styles.sectionTitle, { color: textColor }]}>Color Theme</Animated.Text>
          <Animated.Text style={[styles.sectionDescription, { color: mutedColor }]}>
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
                  dynamicColorSeed === seed.seed && styles.colorSeedCircleSelected,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    fontWeight: '400',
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
    borderWidth: 1,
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
  optionTexts: {
    gap: 2,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  optionDescription: {
    fontSize: 13,
    fontWeight: '400',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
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
    textAlign: 'center',
    width: 70,
  },
  colorSeedLabelSelected: {
    color: '#10B981',
    fontWeight: '600',
  },
});
