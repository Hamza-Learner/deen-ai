/**
 * Deen.ai - Chat Empty State Component
 * Material 3 Expressive design
 * Clean, minimal welcome screen with no suggested prompts
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

export function EmptyChatState() {
  const { colors } = useTheme();

  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.9);
  const composerOpacity = useSharedValue(0);
  const composerTranslateY = useSharedValue(12);

  // Initialize entrance animations on mount only — not on every render
  React.useEffect(() => {
    welcomeOpacity.value = withTiming(1, { duration: 600 });
    welcomeScale.value = withSpring(1, { damping: 18, stiffness: 180, mass: 1 });
    composerOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    composerTranslateY.value = withDelay(200, withSpring(0, { damping: 18, stiffness: 200, mass: 1 }));
  }, []);

  const welcomeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  const composerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: composerOpacity.value,
    transform: [{ translateY: composerTranslateY.value }],
  }));

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
      backgroundColor: colors.background,
    },
    welcomeCard: {
      alignItems: 'center',
      maxWidth: 280,
    },
    welcomeTitle: {
      fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
      fontSize: 24,
      fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
      lineHeight: 1.4 * 24,
      letterSpacing: -0.5,
      textAlign: 'center',
      color: colors.mainText,
      marginBottom: 12,
    },
    welcomeSubtitle: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 15,
      letterSpacing: 0.2,
      textAlign: 'center',
      color: colors.secondaryText,
      marginBottom: 8,
    },
    composerHint: {
      marginTop: 40,
      alignItems: 'center',
    },
    hintText: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 13,
      letterSpacing: 0.2,
      textAlign: 'center',
      color: colors.secondaryText,
    },
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.welcomeCard, welcomeAnimatedStyle]}>
        <Text style={styles.welcomeTitle}>Assalamu Alaikum</Text>
        <Text style={styles.welcomeSubtitle}>
          I am Deen.ai, your Islamic knowledge assistant.
        </Text>
        <Text style={styles.welcomeSubtitle}>
          Ask me anything about Quran, Hadith, Fiqh or Islamic knowledge.
        </Text>
      </Animated.View>

      <Animated.View style={[styles.composerHint, composerAnimatedStyle]}>
        <Text style={styles.hintText}>Type your question below…</Text>
      </Animated.View>
    </View>
  );
}
