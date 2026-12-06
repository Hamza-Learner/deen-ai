/**
 * Material 3 Expressive Motion System for Deen.ai
 * 
 * Implements Google's Material 3 Expressive motion physics system using Reanimated 3
 * Based on M3 Expressive specs (May 2025) with spring-based animations
 * 
 * Features:
 * - Two motion schemes: Expressive (default) & Standard
 * - Spring tokens for spatial & effects animations
 * - Three speeds: fast, default, slow
 * - Stagger utilities, haptic feedback, shape morphing
 * - Loading indicators, progress indicators, snackbar animations
 * - Hero moments, micro-interactions, streaming tokens
 */

import {
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Extrapolate,
  runOnJS,
  runOnUI,
  useSharedValue,
  useAnimatedStyle,
  withDecay,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Vibration } from 'react-native';

// ============================================================================
// MOTION SCHEMES & SPRING TOKENS
// ============================================================================

export type MotionScheme = 'expressive' | 'standard';
export type SpringSpeed = 'fast' | 'default' | 'slow';
export type SpringType = 'spatial' | 'effects';

/**
 * Spring configuration matching M3 Expressive specs
 */
export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  overshootClamping?: boolean;
  restDisplacementThreshold?: number;
  restSpeedThreshold?: number;
}

/**
 * Complete spring token set for a motion scheme
 */
export interface SpringTokens {
  spatial: Record<SpringSpeed, SpringConfig>;
  effects: Record<SpringSpeed, SpringConfig>;
}

/**
 * Expressive Motion Scheme - Playful, bouncy, alive
 * Overshoots final values with bounce
 */
export const EXPRESSIVE_SPRINGS: SpringTokens = {
  spatial: {
    fast: { stiffness: 500, damping: 35, mass: 1, overshootClamping: false },
    default: { stiffness: 300, damping: 30, mass: 1, overshootClamping: false },
    slow: { stiffness: 150, damping: 25, mass: 1, overshootClamping: false },
  },
  effects: {
    fast: { stiffness: 400, damping: 40, mass: 1, overshootClamping: true },
    default: { stiffness: 250, damping: 35, mass: 1, overshootClamping: true },
    slow: { stiffness: 100, damping: 30, mass: 1, overshootClamping: true },
  },
};

/**
 * Standard Motion Scheme - Functional, minimal bounce
 * Eases into final values
 */
export const STANDARD_SPRINGS: SpringTokens = {
  spatial: {
    fast: { stiffness: 400, damping: 40, mass: 1, overshootClamping: true },
    default: { stiffness: 250, damping: 35, mass: 1, overshootClamping: true },
    slow: { stiffness: 120, damping: 30, mass: 1, overshootClamping: true },
  },
  effects: {
    fast: { stiffness: 350, damping: 45, mass: 1, overshootClamping: true },
    default: { stiffness: 200, damping: 40, mass: 1, overshootClamping: true },
    slow: { stiffness: 80, damping: 35, mass: 1, overshootClamping: true },
  },
};

/**
 * Get spring config for current motion scheme
 */
export function getSpringConfig(
  scheme: MotionScheme,
  type: SpringType,
  speed: SpringSpeed
): SpringConfig {
  const springs = scheme === 'expressive' ? EXPRESSIVE_SPRINGS : STANDARD_SPRINGS;
  return springs[type][speed];
}

// ============================================================================
// ANIMATION TOKENS (Durations, Easing, Stagger)
// ============================================================================

export const DURATION_TOKENS = {
  micro: 50,      // Ripple, press feedback
  fast: 150,      // Button press, toggle, tab switch
  default: 250,   // Bottom sheet, nav transition, modal
  slow: 400,      // Full screen, hero moments
  hero: 600,      // Hero moments, onboarding, first message
} as const;

export const EASING_CURVES = {
  standard: Easing.bezier(0.2, 0, 0, 1),        // Material standard
  emphasized: Easing.bezier(0.2, 0, 0, 1),      // Longer duration
  decelerated: Easing.bezier(0, 0, 0.2, 1),     // Entrance animations
  accelerated: Easing.bezier(0.4, 0, 1, 1),     // Exit animations
  spring: Easing.bezier(0.34, 1.56, 0.64, 1),   // Spring-like for non-spring
} as const;

export const STAGGER_DELAYS = {
  item: 50,       // List items, message bubbles
  group: 100,     // Section groups, hero elements
  hero: 100,      // Hero moment elements
} as const;

// ============================================================================
// HAPTIC FEEDBACK MAPPING
// ============================================================================

export type HapticEvent = 
  | 'keyPress' 
  | 'buttonPress' 
  | 'sendMessage' 
  | 'streamStart' 
  | 'tokenMilestone' 
  | 'error' 
  | 'success' 
  | 'pullToRefresh' 
  | 'tabSwitch' 
  | 'toggle' 
  | 'longPress';

export const HAPTIC_MAP: Record<HapticEvent, { type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning'; springType: SpringType; springSpeed: SpringSpeed }> = {
  keyPress: { type: 'light', springType: 'effects', springSpeed: 'fast' },
  buttonPress: { type: 'medium', springType: 'spatial', springSpeed: 'fast' },
  sendMessage: { type: 'medium', springType: 'spatial', springSpeed: 'fast' },
  streamStart: { type: 'light', springType: 'effects', springSpeed: 'fast' },
  tokenMilestone: { type: 'light', springType: 'effects', springSpeed: 'fast' },
  error: { type: 'error', springType: 'effects', springSpeed: 'fast' },
  success: { type: 'success', springType: 'effects', springSpeed: 'fast' },
  pullToRefresh: { type: 'medium', springType: 'spatial', springSpeed: 'default' },
  tabSwitch: { type: 'light', springType: 'spatial', springSpeed: 'fast' },
  toggle: { type: 'light', springType: 'effects', springSpeed: 'fast' },
  longPress: { type: 'medium', springType: 'spatial', springSpeed: 'fast' },
};

let globalHapticsEnabled = true;
let lastTypeTickAt = 0;
let lastStreamTickAt = 0;

export function setGlobalHapticsEnabled(enabled: boolean): void {
  globalHapticsEnabled = enabled;
}

/**
 * Trigger soft Light Impact tactile haptic feedback (Gboard-style).
 */
export function triggerHaptic(event: HapticEvent): void {
  if (!globalHapticsEnabled) return;
  const config = HAPTIC_MAP[event];

  try {
    switch (config.type) {
      case 'light':
      case 'medium':
      case 'heavy':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        break;
      case 'success':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        break;
      case 'error':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        break;
      case 'warning':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        break;
    }
  } catch {
    // Ignore unsupported haptic calls
  }
}

/**
 * Soft Google Keyboard-style Light Impact Haptic while typing (throttled ~32ms)
 */
export function triggerTypeHaptic(): void {
  if (!globalHapticsEnabled) return;
  const now = Date.now();
  if (now - lastTypeTickAt < 32) return;
  lastTypeTickAt = now;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {}
}

/**
 * Soft Light Impact Haptic on streaming word boundaries (throttled ~48ms)
 */
export function triggerStreamWordHaptic(): void {
  if (!globalHapticsEnabled) return;
  const now = Date.now();
  if (now - lastStreamTickAt < 48) return;
  lastStreamTickAt = now;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {}
}

// ============================================================================
// SPRING ANIMATION HELPERS
// ============================================================================

/**
 * Create a spring animation with M3 Expressive config
 */
export function spring(
  toValue: number,
  options: {
    scheme?: MotionScheme;
    type?: SpringType;
    speed?: SpringSpeed;
    velocity?: number;
    overshootClamping?: boolean;
    restDisplacementThreshold?: number;
    restSpeedThreshold?: number;
    onComplete?: (finished: boolean) => void;
  } = {}
) {
  const {
    scheme = 'expressive',
    type = 'spatial',
    speed = 'default',
    velocity = 0,
    overshootClamping,
    restDisplacementThreshold,
    restSpeedThreshold,
    onComplete,
  } = options;

  const config = getSpringConfig(scheme, type, speed);
  
  return withSpring(toValue, {
    stiffness: config.stiffness,
    damping: config.damping,
    mass: config.mass,
    velocity,
    overshootClamping: overshootClamping ?? config.overshootClamping,
    restDisplacementThreshold: restDisplacementThreshold ?? config.restDisplacementThreshold,
    restSpeedThreshold: restSpeedThreshold ?? config.restSpeedThreshold,
  }, onComplete);
}

/**
 * Spring for spatial movement (position, scale, rotation, size)
 */
export function spatialSpring(
  toValue: number,
  options: {
    scheme?: MotionScheme;
    speed?: SpringSpeed;
    velocity?: number;
    onComplete?: (finished: boolean) => void;
  } = {}
) {
  return spring(toValue, { ...options, type: 'spatial' });
}

/**
 * Spring for effects (color, opacity, no overshoot)
 */
export function effectsSpring(
  toValue: number,
  options: {
    scheme?: MotionScheme;
    speed?: SpringSpeed;
    velocity?: number;
    onComplete?: (finished: boolean) => void;
  } = {}
) {
  return spring(toValue, { ...options, type: 'effects' });
}

/**
 * Fast spring for micro-interactions (buttons, toggles)
 */
export function fastSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return spatialSpring(toValue, { scheme, speed: 'fast' });
}

/**
 * Default spring for standard transitions (bottom sheets, modals)
 */
export function defaultSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return spatialSpring(toValue, { scheme, speed: 'default' });
}

/**
 * Slow spring for hero moments (full screen, onboarding)
 */
export function slowSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return spatialSpring(toValue, { scheme, speed: 'slow' });
}

/**
 * Effects spring for color/opacity changes
 */
export function colorSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return effectsSpring(toValue, { scheme, speed: 'default' });
}

export function opacitySpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return effectsSpring(toValue, { scheme, speed: 'default' });
}

// ============================================================================
// TIMING ANIMATION HELPERS (Non-spring)
// ============================================================================

export function timing(
  toValue: number,
  options: {
    duration?: keyof typeof DURATION_TOKENS | number;
    easing?: keyof typeof EASING_CURVES | ((t: number) => number);
    onComplete?: (finished: boolean) => void;
  } = {}
) {
  const { duration = 'default', easing = 'standard', onComplete } = options;
  const dur = typeof duration === 'string' ? DURATION_TOKENS[duration] : duration;
  const ease = typeof easing === 'string' ? EASING_CURVES[easing] : easing;
  
  return withTiming(toValue, { duration: dur, easing: ease }, onComplete);
}

export function fastTiming(toValue: number, easing: keyof typeof EASING_CURVES = 'standard') {
  return timing(toValue, { duration: 'fast', easing });
}

export function defaultTiming(toValue: number, easing: keyof typeof EASING_CURVES = 'standard') {
  return timing(toValue, { duration: 'default', easing });
}

export function slowTiming(toValue: number, easing: keyof typeof EASING_CURVES = 'standard') {
  return timing(toValue, { duration: 'slow', easing });
}

export function heroTiming(toValue: number, easing: keyof typeof EASING_CURVES = 'decelerated') {
  return timing(toValue, { duration: 'hero', easing });
}

// ============================================================================
// STAGGER UTILITIES
// ============================================================================

/**
 * Create staggered animations for list items
 */
export function stagger<T>(
  items: T[],
  getAnimation: (item: T, index: number) => any,
  options: {
    delay?: number;
    startDelay?: number;
  } = {}
) {
  const { delay = STAGGER_DELAYS.item, startDelay = 0 } = options;
  
  return items.map((item, index) => 
    withDelay(startDelay + index * delay, getAnimation(item, index))
  );
}

/**
 * Stagger for hero moment elements
 */
export function heroStagger<T>(
  items: T[],
  getAnimation: (item: T, index: number) => any
) {
  return stagger(items, getAnimation, { delay: STAGGER_DELAYS.hero, startDelay: 100 });
}

/**
 * Stagger for list items (messages, search results)
 */
export function listStagger<T>(
  items: T[],
  getAnimation: (item: T, index: number) => any
) {
  return stagger(items, getAnimation, { delay: STAGGER_DELAYS.item });
}

/**
 * Stagger for grouped sections
 */
export function groupStagger<T>(
  groups: T[][],
  getAnimation: (item: T, groupIndex: number, itemIndex: number) => any
) {
  return groups.flatMap((group, groupIndex) => 
    stagger(group, (item, itemIndex) => 
      withDelay(groupIndex * STAGGER_DELAYS.group, getAnimation(item, groupIndex, itemIndex))
    )
  );
}

// ============================================================================
// COMPONENT-SPECIFIC ANIMATIONS
// ============================================================================

/**
 * Button press animation (scale + haptic)
 */
export function buttonPress(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(0.95, { 
    stiffness: 500, 
    damping: 35, 
    mass: 1 
  });
  triggerHaptic('buttonPress');
}

export function buttonRelease(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1, { 
    stiffness: 500, 
    damping: 35, 
    mass: 1 
  });
}

/**
 * Tab bar icon press animation
 */
export function tabIconPress(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1.15, { stiffness: 500, damping: 35, mass: 1 });
  triggerHaptic('tabSwitch');
}

export function tabIconRelease(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
}

/**
 * FAB press animation
 */
export function fabPress(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(0.9, { stiffness: 500, damping: 35, mass: 1 });
  triggerHaptic('sendMessage');
}

export function fabRelease(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
}

/**
 * Card press animation
 */
export function cardPress(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(0.98, { stiffness: 300, damping: 30, mass: 1 });
}

export function cardRelease(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1, { stiffness: 300, damping: 30, mass: 1 });
}

/**
 * Toggle/switch animation
 */
export function toggleSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return spatialSpring(toValue, { scheme, speed: 'fast' });
}

/**
 * Checkbox/radio animation
 */
export function checkboxSpring(toValue: number, scheme: MotionScheme = 'expressive') {
  return spatialSpring(toValue, { scheme, speed: 'fast' });
}

/**
 * Modal/bottom sheet enter animation
 */
export function sheetEnter(
  translateY: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  scheme: MotionScheme = 'expressive'
) {
  translateY.value = withSpring(0, { 
    stiffness: 300, 
    damping: 30, 
    mass: 1 
  });
  opacity.value = withTiming(1, { duration: DURATION_TOKENS.default, easing: EASING_CURVES.decelerated });
}

export function sheetExit(
  translateY: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  height: number,
  scheme: MotionScheme = 'expressive'
) {
  translateY.value = withSpring(height, { 
    stiffness: 300, 
    damping: 35, 
    mass: 1 
  });
  opacity.value = withTiming(0, { duration: DURATION_TOKENS.fast, easing: EASING_CURVES.accelerated });
}

/**
 * Message bubble appear animation (staggered)
 */
export function messageAppear(
  index: number,
  translateY: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  scheme: MotionScheme = 'expressive'
) {
  const delay = index * STAGGER_DELAYS.item;
  
  translateY.value = withDelay(delay, withSpring(0, { 
    stiffness: 300, 
    damping: 30, 
    mass: 1 
  }));
  
  opacity.value = withDelay(delay, withTiming(1, { 
    duration: DURATION_TOKENS.default, 
    easing: EASING_CURVES.decelerated 
  }));
}

/**
 * Streaming token animation (character-by-character)
 */
export function tokenStream(
  opacity: ReturnType<typeof useSharedValue>,
  scale: ReturnType<typeof useSharedValue>,
  tokenIndex: number
) {
  // Staggered token appearance
  const delay = tokenIndex * 15; // ~60fps token rate
  
  opacity.value = withDelay(delay, withTiming(1, { duration: 50 }));
  scale.value = withDelay(delay, withSpring(1, { stiffness: 500, damping: 35, mass: 1 }));
}

/**
 * Thinking indicator animation (animated dots)
 */
export function thinkingDots(
  dots: ReturnType<typeof useSharedValue>[],
  scheme: MotionScheme = 'expressive'
) {
  dots.forEach((dot, index) => {
    dot.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 400, easing: EASING_CURVES.standard }),
        withTiming(0.3, { duration: 400, easing: EASING_CURVES.standard })
      ),
      -1,
      false
    );
  });
}

/**
 * Loading indicator rotation (pull-to-refresh)
 */
export function loadingRotation(
  rotation: ReturnType<typeof useSharedValue>
) {
  rotation.value = withRepeat(
    withTiming(1, { duration: 1000, easing: Easing.linear }),
    -1,
    false
  );
}

/**
 * Loading indicator scale pulse
 */
export function loadingPulse(
  scale: ReturnType<typeof useSharedValue>
) {
  scale.value = withRepeat(
    withSequence(
      withSpring(1.1, { stiffness: 200, damping: 20, mass: 1 }),
      withSpring(1, { stiffness: 200, damping: 20, mass: 1 })
    ),
    -1,
    false
  );
}

/**
 * Progress indicator indeterminate animation
 */
export function progressIndeterminate(
  progress: ReturnType<typeof useSharedValue>
) {
  progress.value = withRepeat(
    withSequence(
      withTiming(0, { duration: 800, easing: EASING_CURVES.standard }),
      withTiming(1, { duration: 800, easing: EASING_CURVES.standard })
    ),
    -1,
    false
  );
}

/**
 * Wavy progress indicator (Expressive only)
 */
export function wavyProgress(
  waveOffset: ReturnType<typeof useSharedValue>
) {
  waveOffset.value = withRepeat(
    withTiming(1, { duration: 2000, easing: Easing.linear }),
    -1,
    false
  );
}

/**
 * Snackbar slide animation
 */
export function snackbarEnter(
  translateY: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  scheme: MotionScheme = 'expressive'
) {
  translateY.value = withSpring(0, { 
    stiffness: 400, 
    damping: 35, 
    mass: 1 
  });
  opacity.value = withTiming(1, { duration: DURATION_TOKENS.fast, easing: EASING_CURVES.decelerated });
}

export function snackbarExit(
  translateY: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  height: number,
  scheme: MotionScheme = 'expressive'
) {
  translateY.value = withSpring(height, { 
    stiffness: 400, 
    damping: 40, 
    mass: 1 
  });
  opacity.value = withTiming(0, { duration: DURATION_TOKENS.fast, easing: EASING_CURVES.accelerated });
}

/**
 * Shape morph animation (35 shapes)
 */
export function shapeMorph(
  progress: ReturnType<typeof useSharedValue>,
  fromPath: string,
  toPath: string
) {
  // This would be used with a path interpolation library
  // For now, we animate a progress value that drives the morph
  progress.value = withSpring(1, { 
    stiffness: 300, 
    damping: 30, 
    mass: 1 
  });
}

/**
 * Hero moment animation (onboarding, first message, search results)
 */
export function heroMoment(
  elements: {
    translateY?: ReturnType<typeof useSharedValue>;
    opacity?: ReturnType<typeof useSharedValue>;
    scale?: ReturnType<typeof useSharedValue>;
    rotate?: ReturnType<typeof useSharedValue>;
  },
  index: number,
  scheme: MotionScheme = 'expressive'
) {
  const delay = index * STAGGER_DELAYS.hero + 100;
  
  if (elements.translateY) {
    elements.translateY.value = withDelay(delay, withSpring(0, { 
      stiffness: 200, 
      damping: 25, 
      mass: 1 
    }));
  }
  
  if (elements.opacity) {
    elements.opacity.value = withDelay(delay, withTiming(1, { 
      duration: DURATION_TOKENS.hero, 
      easing: EASING_CURVES.decelerated 
    }));
  }
  
  if (elements.scale) {
    elements.scale.value = withDelay(delay, withSpring(1, { 
      stiffness: 200, 
      damping: 25, 
      mass: 1 
    }));
  }
  
  if (elements.rotate) {
    elements.rotate.value = withDelay(delay, withSpring(0, { 
      stiffness: 200, 
      damping: 25, 
      mass: 1 
    }));
  }
}

/**
 * Search results appear animation
 */
interface AnimatedItem {
  translateY?: ReturnType<typeof useSharedValue>;
  opacity?: ReturnType<typeof useSharedValue>;
}

export function searchResultsAppear(
  items: AnimatedItem[],
  scheme: MotionScheme = 'expressive'
) {
  items.forEach((item, index) => {
    const delay = index * STAGGER_DELAYS.item;
    
    if (item.translateY) {
      item.translateY.value = withDelay(delay, withSpring(0, { 
        stiffness: 300, 
        damping: 30, 
        mass: 1 
      }));
    }
    
    if (item.opacity) {
      item.opacity.value = withDelay(delay, withTiming(1, { 
        duration: DURATION_TOKENS.default, 
        easing: EASING_CURVES.decelerated 
      }));
    }
  });
}

/**
 * Source card expand animation
 */
export function sourceCardExpand(
  height: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  rotate: ReturnType<typeof useSharedValue>,
  isExpanding: boolean,
  scheme: MotionScheme = 'expressive'
) {
  if (isExpanding) {
    height.value = withSpring(1, { stiffness: 300, damping: 30, mass: 1 });
    opacity.value = withTiming(1, { duration: DURATION_TOKENS.default });
    rotate.value = withSpring(180, { stiffness: 300, damping: 30, mass: 1 });
  } else {
    height.value = withSpring(0, { stiffness: 300, damping: 35, mass: 1 });
    opacity.value = withTiming(0, { duration: DURATION_TOKENS.fast });
    rotate.value = withSpring(0, { stiffness: 300, damping: 30, mass: 1 });
  }
}

/**
 * Tab bar indicator animation
 */
export function tabIndicatorSlide(
  translateX: ReturnType<typeof useSharedValue>,
  targetIndex: number,
  itemWidth: number,
  scheme: MotionScheme = 'expressive'
) {
  translateX.value = spatialSpring(targetIndex * itemWidth, { scheme, speed: 'default' });
}

/**
 * Navigation bar hide/show
 */
export function navBarHide(
  translateY: ReturnType<typeof useSharedValue>,
  height: number,
  isHiding: boolean,
  scheme: MotionScheme = 'expressive'
) {
  if (isHiding) {
    translateY.value = spatialSpring(height, { scheme, speed: 'default' });
  } else {
    translateY.value = spatialSpring(0, { scheme, speed: 'default' });
  }
}

/**
 * Pull-to-refresh animation
 */
export function pullToRefresh(
  translateY: ReturnType<typeof useSharedValue>,
  rotation: ReturnType<typeof useSharedValue>,
  progress: ReturnType<typeof useSharedValue>,
  isRefreshing: boolean
) {
  if (isRefreshing) {
    translateY.value = withSpring(60, { stiffness: 300, damping: 30, mass: 1 });
    rotation.value = withRepeat(
      withTiming(1, { duration: 1000, easing: Easing.linear }),
      -1,
      false
    );
  } else {
    translateY.value = withSpring(0, { stiffness: 400, damping: 40, mass: 1 });
    rotation.value = 0;
  }
  
  // Progress indicator
  progress.value = withSpring(isRefreshing ? 1 : 0, { 
    stiffness: 200, 
    damping: 20, 
    mass: 1 
  });
}

/**
 * Snackbar action button press
 */
export function snackbarActionPress(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(0.95, { stiffness: 400, damping: 40, mass: 1 });
  triggerHaptic('buttonPress');
}

export function snackbarActionRelease(scale: ReturnType<typeof useSharedValue>) {
  scale.value = withSpring(1, { stiffness: 400, damping: 40, mass: 1 });
}

/**
 * Chip/filter selection animation
 */
export function chipSelect(
  scale: ReturnType<typeof useSharedValue>,
  backgroundColor: ReturnType<typeof useSharedValue>,
  isSelected: boolean,
  scheme: MotionScheme = 'expressive'
) {
  if (isSelected) {
    scale.value = spatialSpring(1.05, { scheme, speed: 'fast' });
    backgroundColor.value = colorSpring(1, scheme);
  } else {
    scale.value = spatialSpring(1, { scheme, speed: 'fast' });
    backgroundColor.value = colorSpring(0, scheme);
  }
  triggerHaptic('toggle');
}

/**
 * Avatar/image shape morph
 */
export function avatarMorph(
  borderRadius: ReturnType<typeof useSharedValue>,
  targetRadius: number,
  scheme: MotionScheme = 'expressive'
) {
  borderRadius.value = spatialSpring(targetRadius, { scheme, speed: 'default' });
}

/**
 * Hero moment: First message send celebration
 */
export function firstMessageCelebration(
  elements: {
    confetti?: ReturnType<typeof useSharedValue>;
    messageScale?: ReturnType<typeof useSharedValue>;
    backgroundPulse?: ReturnType<typeof useSharedValue>;
  }
) {
  // Confetti burst
  if (elements.confetti) {
    elements.confetti.value = withSequence(
      withSpring(1, { stiffness: 500, damping: 30, mass: 1 }),
      withDelay(500, withSpring(0, { stiffness: 300, damping: 30, mass: 1 }))
    );
  }
  
  // Message scale bounce
  if (elements.messageScale) {
    elements.messageScale.value = withSequence(
      withSpring(1.1, { stiffness: 400, damping: 25, mass: 1 }),
      withSpring(1, { stiffness: 300, damping: 30, mass: 1 })
    );
  }
  
  // Background pulse
  if (elements.backgroundPulse) {
    elements.backgroundPulse.value = withSequence(
      withSpring(1.05, { stiffness: 200, damping: 20, mass: 1 }),
      withSpring(1, { stiffness: 200, damping: 20, mass: 1 })
    );
  }
  
  triggerHaptic('success');
}

/**
 * Onboarding page transition
 */
export function onboardingTransition(
  translateX: ReturnType<typeof useSharedValue>,
  opacity: ReturnType<typeof useSharedValue>,
  scale: ReturnType<typeof useSharedValue>,
  direction: 'next' | 'prev',
  scheme: MotionScheme = 'expressive'
) {
  const exitX = direction === 'next' ? -50 : 50;
  const enterX = direction === 'next' ? 50 : -50;
  
  // Exit current page
  translateX.value = withSequence(
    withSpring(exitX, { stiffness: 300, damping: 30, mass: 1 }),
    withDelay(0, withTiming(0, { duration: 0 }))
  );
  
  opacity.value = withTiming(0, { duration: DURATION_TOKENS.fast, easing: EASING_CURVES.accelerated });
  scale.value = withSpring(0.95, { stiffness: 300, damping: 30, mass: 1 });
  
  // Enter next page (would be triggered after a delay)
  // This is a simplified version - in practice you'd coordinate with navigation
}

// ============================================================================
// EXPORTS
// ============================================================================

export const Motion = {
  // Schemes
  EXPRESSIVE_SPRINGS,
  STANDARD_SPRINGS,
  getSpringConfig,
  
  // Tokens
  DURATION_TOKENS,
  EASING_CURVES,
  STAGGER_DELAYS,
  HAPTIC_MAP,
  
  // Spring helpers
  spring,
  spatialSpring,
  effectsSpring,
  fastSpring,
  defaultSpring,
  slowSpring,
  colorSpring,
  opacitySpring,
  
  // Timing helpers
  timing,
  fastTiming,
  defaultTiming,
  slowTiming,
  heroTiming,
  
  // Stagger
  stagger,
  heroStagger,
  listStagger,
  groupStagger,
  
  // Component animations
  buttonPress,
  buttonRelease,
  tabIconPress,
  tabIconRelease,
  fabPress,
  fabRelease,
  cardPress,
  cardRelease,
  toggleSpring,
  checkboxSpring,
  sheetEnter,
  sheetExit,
  messageAppear,
  tokenStream,
  thinkingDots,
  loadingRotation,
  loadingPulse,
  progressIndeterminate,
  wavyProgress,
  snackbarEnter,
  snackbarExit,
  shapeMorph,
  heroMoment,
  searchResultsAppear,
  sourceCardExpand,
  tabIndicatorSlide,
  navBarHide,
  pullToRefresh,
  snackbarActionPress,
  snackbarActionRelease,
  chipSelect,
  avatarMorph,
  firstMessageCelebration,
  onboardingTransition,
  
  // Haptics
  triggerHaptic,
};

export default Motion;