/**
 * Deen.ai - Download Progress Ring
 * Material 3 Expressive design
 * Spring-based animated circular progress indicator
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

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 360}deg` }],
  }));

  const ringColor = percent >= 100 ? colors.success : colors.primary;
  const borderRadius = size / 2;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View style={[styles.ringContainer, { width: size, height: size }]}>
        <Animated.View
          style={[
            styles.ring,
            ringStyle,
            {
              width: size,
              height: size,
              borderRadius,
              borderWidth: strokeWidth,
              borderColor: ringColor,
            },
          ]}
        />
        <View
          style={[
            styles.ringTrack,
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
  ringContainer: {
    position: 'relative',
  },
  ring: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderStyle: 'solid',
    transform: [{ rotate: '0deg' }],
  },
  ringTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderStyle: 'solid',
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
