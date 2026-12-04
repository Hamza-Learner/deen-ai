/**
 * ProgressBar - Linear progress indicator for download states
 * Determinate or indeterminate
 */
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';

interface ProgressBarProps {
  progress?: number; // 0-100, undefined = indeterminate
  color?: string;
  height?: number;
  style?: any;
}

export function ProgressBar({ progress, color = '#10B981', height = 4, style }: ProgressBarProps) {
  const { colors } = useTheme();
  const progressSV = useSharedValue(0);

  useEffect(() => {
    if (progress !== undefined) {
      progressSV.value = withTiming(progress / 100, { duration: 500, easing: Easing.bezier(0.23, 1, 0.32, 1) });
    } else {
      progressSV.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 800, easing: Easing.bezier(0.23, 1, 0.32, 1) }),
          withTiming(1, { duration: 800, easing: Easing.bezier(0.23, 1, 0.32, 1) })
        ),
        -1,
        false
      );
    }
  }, [progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progressSV.value * 100}%`,
    backgroundColor: color,
  }));

  return (
    <View style={[styles.track, { height, backgroundColor: colors.outlineVariant }, style]}>
      <Animated.View style={[styles.fill, { height }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: 9999,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 9999,
  },
});
