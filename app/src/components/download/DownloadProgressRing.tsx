/**
 * Deen.ai - Download Progress Ring
 * Material 3 Expressive design
 * Proper circular progress arc using React Native + Reanimated (no SVG dependency)
 * Accurate 0–100% arc with animated stroke dash / semicircle rotation
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

interface DownloadProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  showPercent?: boolean;
}

export function DownloadProgressRing({ percent, size = 140, strokeWidth = 10, showPercent = true }: DownloadProgressRingProps) {
  const { colors } = useTheme();

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(percent / 100, {
      damping: 18,
      stiffness: 180,
      mass: 1,
      overshootClamping: true,
    });
  }, [percent]);

  const ringColor = percent >= 100 ? colors.success : colors.primary;
  const borderRadius = size / 2;

  // Semicircle arc technique: two half-circles rotated to form a real progress arc
  const firstHalfStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const rotateDeg = p <= 0.5 ? p * 360 : 180;
    return {
      transform: [{ rotate: `${rotateDeg}deg` }],
      opacity: p > 0 ? 1 : 0,
    };
  });

  const secondHalfStyle = useAnimatedStyle(() => {
    const p = progress.value;
    if (p <= 0.5) return { opacity: 0 };
    const rotateDeg = (p - 0.5) * 360;
    return {
      transform: [{ rotate: `${rotateDeg}deg` }],
      opacity: 1,
    };
  });

  const completionPulse = useSharedValue(0);
  useEffect(() => {
    if (percent >= 100) {
      completionPulse.value = withTiming(1, { duration: 600 });
    } else {
      completionPulse.value = 0;
    }
  }, [percent]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + completionPulse.value * 0.2 }],
    opacity: 1 - completionPulse.value * 0.5,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Track ring */}
      <View style={[styles.trackContainer, { width: size, height: size }]}>
        <View
          style={[
            styles.trackRing,
            {
              width: size,
              height: size,
              borderRadius,
              borderWidth: strokeWidth,
              borderColor: colors.border,
            },
          ]}
        />
      </View>

      {/* Progress arc - first semicircle (0–50%) */}
      <View style={[styles.arcContainer, { width: size, height: size }]}>
        <Animated.View
          style={[
            styles.arcHalf,
            firstHalfStyle,
            {
              width: size,
              height: size,
              borderRadius,
              borderWidth: strokeWidth,
              borderColor: ringColor,
              borderTopColor: 'transparent',
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
            },
            pulseStyle,
          ]}
        />
      </View>

      {/* Progress arc - second semicircle (50–100%) */}
      <View style={[styles.arcContainer, { width: size, height: size }]}>
        <Animated.View
          style={[
            styles.arcHalf,
            secondHalfStyle,
            {
              width: size,
              height: size,
              borderRadius,
              borderWidth: strokeWidth,
              borderColor: ringColor,
              borderTopColor: 'transparent',
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
            },
            pulseStyle,
          ]}
        />
      </View>

      {showPercent && (
        <View style={styles.centerContent}>
          <Text style={[styles.percentText, { color: colors.mainText }]}>
            {Math.round(percent)}%
          </Text>
          <Text style={[styles.percentLabel, { color: colors.secondaryText }]}>
            complete
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  trackRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderStyle: 'solid',
  },
  arcContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  arcHalf: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderStyle: 'solid',
    transformOrigin: 'center',
  },
  centerContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentText: {
    fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
    fontSize: 32,
    fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
    lineHeight: 1.0 * 32,
    letterSpacing: -0.5,
  },
  percentLabel: {
    fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
    lineHeight: 1.6 * 12,
    marginTop: 4,
  },
});
