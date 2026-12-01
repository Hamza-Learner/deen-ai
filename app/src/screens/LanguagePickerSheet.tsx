/**
 * LanguagePickerSheet - Language Selection Bottom Sheet
 * 
 * Material 3 Expressive with:
 * - Radio button selection
 * - Search/filter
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

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇺🇸', rtl: false },
  { code: 'ur', name: 'Urdu', native: 'اردو', flag: '🇵🇰', rtl: true },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳', rtl: false },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳', rtl: false },
  { code: 'roman_ur', name: 'Roman Urdu', native: 'Roman Urdu', flag: '🇵🇰', rtl: false },
  { code: 'hinglish', name: 'Hinglish', native: 'Hinglish', flag: '🇮🇳', rtl: false },
];

interface LanguagePickerSheetProps {
  selectedLanguage: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export default function LanguagePickerSheet({ 
  selectedLanguage, 
  onSelect, 
  onClose 
}: LanguagePickerSheetProps) {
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

  const handleSelect = useCallback((code: string) => {
    onSelect(code);
    triggerHaptic('success');
    handleClose();
  }, [onSelect, handleClose]);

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
              <Animated.Text style={styles.headerTitle}>Choose Language</Animated.Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Animated.Text style={styles.closeIcon}>✕</Animated.Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Language List */}
            <Animated.View style={[styles.list, contentStyle]}>
              {LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageItem,
                    selectedLanguage === lang.code && styles.languageItemSelected,
                  ]}
                  onPress={() => handleSelect(lang.code)}
                  onPressIn={() => triggerHaptic('buttonPress')}
                >
                  <View style={styles.languageLeft}>
                    <Animated.Text style={styles.languageFlag}>{lang.flag}</Animated.Text>
                    <View style={styles.languageNames}>
                      <Animated.Text style={styles.languageNative}>{lang.native}</Animated.Text>
                      <Animated.Text style={styles.languageEnglish}>{lang.name}</Animated.Text>
                    </View>
                  </View>
                  <Animated.View style={[
                    styles.radioButton,
                    selectedLanguage === lang.code && styles.radioButtonSelected,
                  ]}>
                    <Animated.View style={[
                      styles.radioInner,
                      selectedLanguage === lang.code && styles.radioInnerSelected,
                    ]} />
                  </Animated.View>
                </TouchableOpacity>
              ))}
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
    height: '70%',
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
  list: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  languageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  languageItemSelected: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    marginHorizontal: -20,
    paddingHorizontal: 20,
    borderRadius: 16,
  },
  languageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageFlag: {
    fontSize: 24,
  },
  languageNames: {
    gap: 2,
  },
  languageNative: {
    fontSize: 16,
    fontWeight: '500',
    color: '#F8FAFC',
  },
  languageEnglish: {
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
});