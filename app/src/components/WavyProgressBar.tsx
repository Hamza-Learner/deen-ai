/**
 * WavyProgressBar - Google Material 3 Expressive Wavy Snake Progress Indicator
 * Runs smoothly on the native UI thread via react-native-reanimated useAnimatedStyle.
 * Supports both determinate progress (0 -> 1) and active continuous snake wave motion.
 */

import React, { useMemo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

interface WavyProgressBarProps {
  progress: number;
  width?: number;
  height?: number;
  isDark?: boolean;
  active?: boolean;
}

const WAVE_COLORS = ['#0EA5E9', '#6366F1', '#10B981'];

export function WavyProgressBar({
  progress = 0,
  width = 240,
  height = 24,
  isDark = false,
  active = false,
}: WavyProgressBarProps) {
  const trackColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)';
  const safeHeight = Math.max(height, 16);
  const cy = safeHeight / 2;
  const amplitude = safeHeight >= 20 ? 4.2 : 3.2;
  const wavelength = 24;
  const strokeWidth = safeHeight >= 20 ? 4.5 : 3.8;

  const clamped = Math.min(Math.max(progress, 0), 1);
  // Show at least a crisp traveling snake segment while active even near 0%
  const targetWidth = active && clamped < 0.14 ? Math.max(width * 0.18, 44) : width * clamped;

  const phase = useSharedValue(0);
  const animatedWidth = useSharedValue(targetWidth);

  const activePath = useMemo(() => {
    const totalW = width + wavelength * 2;
    let d = `M0 ${cy}`;
    for (let x = 2; x <= totalW; x += 2) {
      const y = cy + Math.sin((x / wavelength) * Math.PI * 2) * amplitude;
      d += ` L${x} ${y.toFixed(2)}`;
    }
    return d;
  }, [width, cy, amplitude, wavelength]);

  useEffect(() => {
    animatedWidth.value = withTiming(targetWidth, {
      duration: 180,
      easing: Easing.out(Easing.quad),
    });
  }, [targetWidth, animatedWidth]);

  useEffect(() => {
    if (active) {
      phase.value = 0;
      phase.value = withRepeat(
        withTiming(-wavelength, { duration: 480, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      cancelAnimation(phase);
      phase.value = 0;
    }
    return () => {
      cancelAnimation(phase);
    };
  }, [active, wavelength, phase]);

  const clipStyle = useAnimatedStyle(() => ({
    width: animatedWidth.value,
  }));

  const waveTranslateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: phase.value }],
  }));

  const svgWidth = width + wavelength * 2;

  return (
    <View style={[styles.container, { width, height: safeHeight }]}>
      {/* Background straight track */}
      <Svg width={width} height={safeHeight} style={styles.trackSvg}>
        <Path
          d={`M${strokeWidth / 2} ${cy} L${width - strokeWidth / 2} ${cy}`}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>

      {/* Active wavy snake portion clipped cleanly over the track */}
      <Animated.View style={[styles.waveClip, { height: safeHeight }, clipStyle]}>
        <Animated.View style={[{ width: svgWidth, height: safeHeight }, waveTranslateStyle]}>
          <Svg width={svgWidth} height={safeHeight}>
            <Defs>
              <LinearGradient id="waveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={WAVE_COLORS[0]} />
                <Stop offset="50%" stopColor={WAVE_COLORS[1]} />
                <Stop offset="100%" stopColor={WAVE_COLORS[2]} />
              </LinearGradient>
            </Defs>
            <Path
              d={activePath}
              stroke="url(#waveGradient)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  trackSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  waveClip: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'hidden',
  },
});
