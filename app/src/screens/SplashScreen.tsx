/**
 * Deen.ai Splash Screen
 * 
 * Phase 2: Screen 01 - Splash Screen Implementation
 * 
 * Features:
 *   - Animated Deen.ai wordmark (sequential character reveal)
 *   - Tagline reveal after wordmark
 *   - Concurrent initialization (theme + database readiness)
 *   - Navigation handoff to Downloading or Chat route
 *   - Error state with retry
 *   - Reduced motion support
 *   - Single-flight initialization (Strict Mode safe)
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  AccessibilityInfo,
  SafeAreaView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import { useTheme } from '../theme/ThemeProvider';
import { TYPOGRAPHY } from '../theme/typography';
import { Wordmark } from '../components/Wordmark';
import { initializeStartup, StartupResult } from '../services/startupService';
import { SPLASH_TIMING } from '../motion/splashMotion';

type RootStackParamList = {
  Splash: undefined;
  Downloading: undefined;
  Chat: undefined;
};

type SplashScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Splash'>;

interface SplashScreenProps {}

export default function SplashScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const navigation = useNavigation() as unknown as StackNavigationProp<RootStackParamList>;

  // Refs for lifecycle and navigation safety
  const isMounted = useRef(true);
  const hasNavigated = useRef<boolean>(false);
  const initResultRef = useRef<StartupResult | null>(null);
  const wordmarkAnimationComplete = useRef<boolean>(false);

  // Animation shared values
  const taglineOpacity = useSharedValue<number>(0);
  const taglineTranslateY = useSharedValue<number>(8);
  const initComplete = useSharedValue<boolean>(false);

  // Reduced motion detection
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(false);
  const reducedMotionRef = useRef<boolean>(false);

  // Error state
  const [error, setError] = useState<string | null>(null);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  const runInitialization = useCallback(async () => {
    try {
      const result = await initializeStartup();
      if (isMounted.current && !hasNavigated.current) {
        initResultRef.current = result;
        initComplete.value = true;
      }
    } catch (err) {
      if (isMounted.current && !hasNavigated.current) {
        initResultRef.current = {
          destination: 'Downloading',
          error: err instanceof Error ? err.message : 'Initialization failed',
        };
        initComplete.value = true;
      }
    }
  }, []);

  // ============================================================================
  // ANIMATION COMPLETION & NAVIGATION
  // ============================================================================

  const handleWordmarkComplete = useCallback(() => {
    wordmarkAnimationComplete.current = true;
    maybeNavigate();
  }, []);

  const maybeNavigate = useCallback(() => {
    if (hasNavigated.current || !isMounted.current) return;
    if (!wordmarkAnimationComplete.current || !initComplete.value) return;

    const result = initResultRef.current;
    if (!result) return;

    hasNavigated.current = true;

    if (result.error) {
      setError(result.error);
      return;
    }

    navigation.replace(result.destination);
  }, [navigation]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Check reduced motion preference on mount
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        setIsReduceMotionEnabled(enabled);
        reducedMotionRef.current = enabled;
      })
      .catch(() => {
        // Default to false if check fails
      });
  }, []);

  // Start initialization and tagline animation concurrently with wordmark
  useEffect(() => {
    // Start initialization (runs concurrently with animation)
    runInitialization();

    // Start tagline animation after wordmark delay
    if (reducedMotionRef.current) {
      taglineOpacity.value = withTiming(1, { duration: 200 });
      taglineTranslateY.value = 0;
    } else {
      const taglineDelay = SPLASH_TIMING.wordmarkDelay +
        (7 - 1) * SPLASH_TIMING.characterStagger;
      taglineOpacity.value = withDelay(taglineDelay, withTiming(1, { duration: SPLASH_TIMING.taglineFade }));
      taglineTranslateY.value = withDelay(taglineDelay, withSpring(0, {
        damping: 18,
        stiffness: 200,
        mass: 1,
      }));
    }

    return () => {
      isMounted.current = false;
    };
  }, [runInitialization, reducedMotionRef.current]);

  // ============================================================================
  // RENDER
  // ============================================================================

  const taglineAnimatedStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslateY.value }],
  }));

  const errorContent = (
    <View style={styles.errorContainer}>
      <Text style={[styles.errorTitle, { color: colors.mainText }]}>
        Initialization failed
      </Text>
      <Text style={[styles.errorMessage, { color: colors.secondaryText }]}>
        {error}
      </Text>
      <TouchableOpacity
        style={[styles.retryButton, { backgroundColor: colors.primary }]}
        onPress={() => {
          setError(null);
          hasNavigated.current = false;
          initComplete.value = false;
          wordmarkAnimationComplete.current = false;
          initResultRef.current = null;
          runInitialization();
        }}
      >
        <Text style={[styles.retryText, { color: colors.onPrimary }]}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  const content = error ? (
    errorContent
  ) : (
    <View style={styles.content}>
      <Wordmark
        textColor={colors.mainText}
        reducedMotion={isReduceMotionEnabled}
        onAnimationComplete={handleWordmarkComplete}
      />
      <Animated.View style={[styles.taglineContainer, taglineAnimatedStyle]}>
        <Text style={[styles.tagline, { color: colors.secondaryText }]}>
          Islamic knowledge, thoughtfully.
        </Text>
      </Animated.View>
      {!wordmarkAnimationComplete.current && !error && (
        <View style={styles.initIndicator}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {content}
    </SafeAreaView>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  taglineContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  tagline: {
    fontFamily: TYPOGRAPHY.tagline.fontFamily,
    fontSize: TYPOGRAPHY.tagline.fontSize,
    fontWeight: TYPOGRAPHY.tagline.fontWeight as any,
    lineHeight: TYPOGRAPHY.tagline.lineHeight * TYPOGRAPHY.tagline.fontSize,
    letterSpacing: TYPOGRAPHY.tagline.letterSpacing,
    textAlign: 'center',
  },
  initIndicator: {
    marginTop: 24,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: TYPOGRAPHY.bodyLarge.fontSize,
    fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: TYPOGRAPHY.bodyMedium.lineHeight * TYPOGRAPHY.bodyMedium.fontSize,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
  },
});
