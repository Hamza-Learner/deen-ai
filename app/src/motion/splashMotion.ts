/**
 * Deen.ai Splash Motion System
 * 
 * Reanimated 3-based animation system for the Splash Screen wordmark.
 * Implements Material 3 Expressive motion principles: natural, soft, confident.
 * 
 * Animation parameters:
 *   - Background reveal: ~250ms
 *   - Wordmark delay: ~250ms
 *   - Character stagger: ~100ms
 *   - Opacity: 0 -> 1
 *   - TranslateY: 8dp -> 0
 *   - Scale: 0.96 -> 1
 *   - Spring: damping 18, stiffness 180, mass 1
 */

import {
  withSpring,
  withTiming,
  withDelay,
  useSharedValue,
  useAnimatedStyle,
  SharedValue,
} from 'react-native-reanimated';
import { useCallback } from 'react';

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

/**
 * M3 Expressive-inspired spring config for wordmark reveal.
 * Damping: 18, Stiffness: 180, Mass: 1
 * Produces a soft, confident settle without overshoot.
 */
export const WORDMARK_SPRING_CONFIG = {
  damping: 18,
  stiffness: 180,
  mass: 1,
  overshootClamping: true,
  restDisplacementThreshold: 0.001,
  restSpeedThreshold: 0.001,
} as const;

// ============================================================================
// TIMING CONFIGURATION
// ============================================================================

export const SPLASH_TIMING = {
  // Initial background reveal
  backgroundReveal: 250,
  // Delay before wordmark starts
  wordmarkDelay: 250,
  // Stagger between characters
  characterStagger: 100,
  // Tagline fade-in duration
  taglineFade: 400,
  // Total wordmark animation duration (approx)
  wordmarkTotal: 250 + 7 * 100 + 300, // ~1050ms
} as const;

// ============================================================================
// CHARACTER SEQUENCE
// ============================================================================

/**
 * The wordmark characters in reveal order: D → e → e → n → . → a → i
 */
export const WORDMARK_CHARS = ['D', 'e', 'e', 'n', '.', 'a', 'i'] as const;

export type WordmarkChar = (typeof WORDMARK_CHARS)[number];

// ============================================================================
// ANIMATION HELPERS
// ============================================================================

export interface CharAnimations {
  opacity: SharedValue<number>;
  translateY: SharedValue<number>;
  scale: SharedValue<number>;
}

/**
 * Creates shared values for a single character's animation.
 */
export function createCharAnimations(): CharAnimations {
  const opacity = useSharedValue<number>(0);
  const translateY = useSharedValue<number>(8);
  const scale = useSharedValue<number>(0.96);
  return { opacity, translateY, scale };
}

/**
 * Starts the sequential reveal animation for a character at the given index.
 */
export function startCharAnimation(
  index: number,
  animations: CharAnimations,
  reducedMotion: boolean
) {
  const delay = SPLASH_TIMING.wordmarkDelay + index * SPLASH_TIMING.characterStagger;

  if (reducedMotion) {
    animations.opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    animations.translateY.value = 0;
    animations.scale.value = 1;
    return;
  }

  animations.opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
  animations.translateY.value = withDelay(delay, withSpring(0, WORDMARK_SPRING_CONFIG));
  animations.scale.value = withDelay(delay, withSpring(1, WORDMARK_SPRING_CONFIG));
}

/**
 * Creates an animated style for a character based on its shared values.
 */
export function charAnimatedStyle(animations: CharAnimations) {
  return useAnimatedStyle(() => ({
    opacity: animations.opacity.value,
    transform: [{ translateY: animations.translateY.value, scale: animations.scale.value }] as any,
  }));
}

/**
 * Tagline animation: fade in with subtle upward movement.
 * Starts after wordmark completes.
 */
export function startTaglineAnimation(
  opacity: SharedValue<number>,
  translateY: SharedValue<number>,
  reducedMotion: boolean
) {
  const delay = SPLASH_TIMING.wordmarkTotal;

  if (reducedMotion) {
    opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    translateY.value = 0;
    return;
  }

  opacity.value = withDelay(delay, withTiming(1, { duration: SPLASH_TIMING.taglineFade }));
  translateY.value = withDelay(delay, withSpring(0, { ...WORDMARK_SPRING_CONFIG, stiffness: 200 }));
}

/**
 * Background reveal animation: fade in over backgroundReveal duration.
 */
export function startBackgroundAnimation(opacity: SharedValue<number>) {
  opacity.value = withTiming(1, { duration: SPLASH_TIMING.backgroundReveal });
}

// ============================================================================
// ANIMATION STATE TRACKING
// ============================================================================

/**
 * Approximate time when the wordmark animation completes (ms).
 * Used for synchronization with initialization.
 */
export const WORDMARK_COMPLETION_MS = SPLASH_TIMING.wordmarkTotal;
