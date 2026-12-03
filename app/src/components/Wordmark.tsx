/**
 * Deen.ai Wordmark Component
 * 
 * Renders the "Deen.ai" brand wordmark with sequential character reveal animation.
 * Characters animate: D → e → e → n → . → a → i
 * 
 * Animation parameters:
 *   - Opacity: 0 → 1 (withTiming, 300ms)
 *   - TranslateY: 8dp → 0 (withSpring, damping 18, stiffness 180)
 *   - Scale: 0.96 → 1 (withSpring, damping 18, stiffness 180)
 *   - Stagger: 100ms between characters
 *   - Initial delay: 250ms
 * 
 * Layout uses flexDirection row with Animated.Text per character to ensure
 * stable baselines and no layout shifting during reveals.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import * as Font from 'expo-font';

import { WORDMARK_CHARS, SPLASH_TIMING, WORDMARK_SPRING_CONFIG, createCharAnimations, startCharAnimation, charAnimatedStyle } from '../motion/splashMotion';
import { TYPOGRAPHY } from '../theme/typography';

interface WordmarkProps {
  textColor: string;
  reducedMotion: boolean;
  onAnimationComplete?: () => void;
}

const WORDMARK_TEXT = 'Deen.ai';

export function Wordmark({ textColor, reducedMotion, onAnimationComplete }: WordmarkProps) {
  const fontsLoaded = useRef(false);
  const animationCompleteRef = useRef(false);

  // Font loading - attempt to load IBM Plex Sans locally.
  // Font files should be added to app/assets/fonts/ in production.
  // For now, loads empty map (always ready) and falls back to system sans-serif.
  const [fontsReady] = Font.useFonts({});

  // Create shared values for each character
  const charValues = WORDMARK_CHARS.map(() => createCharAnimations());

  // Start animations when component mounts and fonts are ready
  useEffect(() => {
    if (!fontsReady || animationCompleteRef.current) return;

    WORDMARK_CHARS.forEach((_, index) => {
      startCharAnimation(index, charValues[index], reducedMotion);
    });

    // Mark completion after the last character's spring settles
    // Last char starts at: 250ms + 6 * 100ms = 850ms
    // Spring settling: ~500ms additional
    const completionTimer = setTimeout(() => {
      animationCompleteRef.current = true;
      onAnimationComplete?.();
    }, SPLASH_TIMING.wordmarkDelay + (WORDMARK_CHARS.length - 1) * SPLASH_TIMING.characterStagger + 600);

    return () => clearTimeout(completionTimer);
  }, [fontsReady, reducedMotion, onAnimationComplete]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      animationCompleteRef.current = false;
    };
  }, []);

  const fontFamily = fontsReady ? 'IBM Plex Sans' : TYPOGRAPHY.wordmark.fontFamily;

  return (
    <View style={styles.container}>
      {WORDMARK_CHARS.map((char, index) => {
        const style = charAnimatedStyle(charValues[index]);
        return (
          <Animated.Text
            key={index}
            style={[
              styles.char,
              style,
              {
                color: textColor,
                fontFamily,
                fontSize: TYPOGRAPHY.wordmark.fontSize,
                fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
                lineHeight: TYPOGRAPHY.wordmark.lineHeight * TYPOGRAPHY.wordmark.fontSize,
                letterSpacing: TYPOGRAPHY.wordmark.letterSpacing,
              },
            ]}
          >
            {char}
          </Animated.Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  char: {
    // No width/height animation - ensures stable layout
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
});
