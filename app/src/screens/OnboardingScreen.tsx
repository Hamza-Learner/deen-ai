/**
 * OnboardingScreen - Deen.ai First Launch Experience
 * 
 * Material 3 Expressive with carousel, spring animations
 * Features:
 * - Language selection
 * - Feature highlights
 * - Permission requests
 * - Smooth page transitions
 */

import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, KeyboardAvoidingView, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const ONBOARDING_SLIDES = [
  {
    id: 'welcome',
    icon: '🌙',
    title: 'Welcome to Deen.ai',
    subtitle: 'Your Islamic knowledge companion',
    description: 'Ask questions in your language, get answers grounded in authentic Islamic sources.',
    illustration: '📖',
  },
  {
    id: 'sources',
    icon: '📚',
    title: 'Authentic Sources',
    subtitle: 'Quran, Hadith, Fatawa-e-Razvia, Bahar-e-Shariat',
    description: 'Answers grounded in 184,000+ verified Islamic texts with citations.',
    illustration: '🕌',
  },
  {
    id: 'languages',
    icon: '🌐',
    title: 'Your Language',
    subtitle: 'English, Urdu, Hindi, Gujarati, Roman Urdu, Hinglish',
    description: 'Ask in your language, get answers in the same language.',
    illustration: '🗣️',
  },
  {
    id: 'privacy',
    icon: '🔒',
    title: 'Private & Offline-First',
    subtitle: 'No login, no tracking, your data stays on device',
    description: 'Database downloads once, then works offline. No personal data collected.',
    illustration: '🛡️',
  },
];

const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸', native: 'English' },
  { code: 'ur', name: 'Urdu', flag: '🇵🇰', native: 'اردو' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳', native: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', flag: '🇮🇳', native: 'ગુજરાતી' },
  { code: 'roman_ur', name: 'Roman Urdu', flag: '🇵🇰', native: 'Roman Urdu' },
  { code: 'hinglish', name: 'Hinglish', flag: '🇮🇳', native: 'Hinglish' },
];

export default function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const { colors, tokens, isDark } = useTheme();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  // Animation values
  const scrollX = useSharedValue(0);
  const pageOpacity = useSharedValue(1);
  const pageScale = useSharedValue(1);
  const buttonScale = useSharedValue(1);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handlePageChange = useCallback((index: number) => {
    if (index >= 0 && index < ONBOARDING_SLIDES.length) {
      setCurrentSlide(index);
      triggerHaptic('tabSwitch');
    }
  }, []);

  const handleNext = useCallback(() => {
    if (currentSlide < ONBOARDING_SLIDES.length - 1) {
      handlePageChange(currentSlide + 1);
    } else {
      // Last slide - show language picker
      setShowLanguagePicker(true);
    }
  }, [currentSlide]);

  const handleLanguageSelect = useCallback((langCode: string) => {
    setSelectedLanguage(langCode);
    triggerHaptic('success');
  }, []);

  const handleFinish = useCallback(async () => {
    try {
      await AsyncStorage.setItem('@deen_ai_language', selectedLanguage);
      await AsyncStorage.setItem('@deen_ai_onboarding_done', 'true');
      runOnJS(onComplete)();
    } catch (error) {
      console.error('Onboarding save error:', error);
      runOnJS(onComplete)();
    }
  }, [selectedLanguage, onComplete]);

  // Page styles
  const pageStyle = useAnimatedStyle(() => {
    const inputRange = [0, 1, 2, 3];
    const opacity = interpolate(scrollX.value, inputRange, [1, 0, 0, 0], Extrapolate.CLAMP);
    const nextOpacity = interpolate(scrollX.value, inputRange, [0, 1, 0, 0], Extrapolate.CLAMP);
    return { opacity };
  });

  const slideStyles = ONBOARDING_SLIDES.map((_, index) => useAnimatedStyle(() => {
    const translateX = interpolate(scrollX.value, [index - 1, index, index + 1], [300, 0, -300], Extrapolate.CLAMP);
    const opacity = interpolate(scrollX.value, [index - 1, index, index + 1], [0, 1, 0], Extrapolate.CLAMP);
    const scale = interpolate(scrollX.value, [index - 1, index, index + 1], [0.9, 1, 0.9], Extrapolate.CLAMP);
    return {
      transform: [{ translateX }, { scale }] as any,
      opacity,
    };
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <Animated.Text style={styles.skipText}>Skip</Animated.Text>
      </View>

      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {ONBOARDING_SLIDES.map((slide, index) => (
          <Animated.View key={slide.id} style={[styles.slide, slideStyles[index]]}>
            <View style={styles.illustrationContainer}>
              <Animated.Text style={styles.illustration}>{slide.illustration}</Animated.Text>
            </View>
            
            <Animated.Text style={styles.icon}>{slide.icon}</Animated.Text>
            
            <Animated.Text style={styles.title}>{slide.title}</Animated.Text>
            <Animated.Text style={styles.subtitle}>{slide.subtitle}</Animated.Text>
            <Animated.Text style={styles.description}>{slide.description}</Animated.Text>
            
            {index === ONBOARDING_SLIDES.length - 1 && (
              <View style={styles.languageSection}>
                <Animated.Text style={styles.languageTitle}>Choose Your Language</Animated.Text>
                <View style={styles.languageGrid}>
                  {LANGUAGES.map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.languageCard,
                        selectedLanguage === lang.code && styles.languageCardSelected,
                      ]}
                      onPress={() => handleLanguageSelect(lang.code)}
                      onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); }}
                      onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                    >
                      <Animated.Text style={styles.languageFlag}>{lang.flag}</Animated.Text>
                      <Animated.Text style={styles.languageName}>{lang.native}</Animated.Text>
                      <Animated.Text style={styles.languageEnglish}>{lang.name}</Animated.Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </Animated.View>
        ))}
      </Animated.ScrollView>

      {/* Page Indicators */}
      <View style={styles.indicators}>
        {ONBOARDING_SLIDES.map((_, index) => (
          <Animated.View
            key={index}
            style={[
              styles.indicator,
              index === currentSlide && styles.indicatorActive,
            ]}
          />
        ))}
      </View>

      {/* Navigation Buttons */}
      <View style={styles.buttonContainer}>
        {currentSlide > 0 && (
          <TouchableOpacity
            style={[styles.button, styles.buttonSecondary]}
            onPress={() => handlePageChange(currentSlide - 1)}
            onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); }}
            onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
          >
            <Animated.Text style={styles.buttonTextSecondary}>Back</Animated.Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.button, styles.buttonPrimary, buttonStyle]}
          onPress={handleNext}
          onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
          onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
        >
          <Animated.Text style={styles.buttonTextPrimary}>
            {currentSlide === ONBOARDING_SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Animated.Text>
          </TouchableOpacity>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  header: {
    padding: 16,
    alignItems: 'flex-end',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#94A3B8',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  slide: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  illustrationContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  illustration: {
    fontSize: 60,
  },
  icon: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    color: '#10B981',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    color: '#94A3B8',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  languageSection: {
    width: '100%',
    marginTop: 16,
  },
  languageTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  languageCard: {
    width: 100,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    gap: 4,
  },
  languageCardSelected: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10B981',
    borderWidth: 2,
  },
  languageFlag: {
    fontSize: 24,
  },
  languageName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  languageEnglish: {
    fontSize: 11,
    color: '#94A3B8',
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 24,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  indicatorActive: {
    width: 24,
    backgroundColor: '#10B981',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 16,
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  buttonPrimary: {
    backgroundColor: '#10B981',
  },
  buttonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  buttonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  buttonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
  },
});