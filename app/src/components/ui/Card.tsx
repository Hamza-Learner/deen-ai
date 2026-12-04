/**
 * Card - Premium card with hover press animation
 */
import React from 'react';
import { View, ViewStyle, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme, triggerHaptic, useBorderRadius, useElevation } from '../../theme/ThemeProvider';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'default' | 'elevated' | 'outlined';
  pressable?: boolean;
  style?: ViewStyle;
}

export function Card({
  children,
  onPress,
  variant = 'default',
  pressable = false,
  style,
}: CardProps) {
  const { colors, tokens } = useTheme();
  const scale = useSharedValue(1);
  const borderRadius = useBorderRadius('card');
  const elevation = useElevation('card');

  const handlePressIn = () => {
    if (!pressable) return;
    scale.value = withSpring(0.98, { stiffness: 300, damping: 30, mass: 1 });
    triggerHaptic('buttonPress');
  };

  const handlePressOut = () => {
    if (!pressable) return;
    scale.value = withSpring(1, { stiffness: 300, damping: 30, mass: 1 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const baseStyle: ViewStyle = {
    backgroundColor:
      variant === 'outlined' ? 'transparent' : colors.surfaceContainer,
    borderRadius,
    ...elevation,
    borderWidth: variant === 'outlined' ? 1 : 0,
    borderColor: variant === 'outlined' ? colors.outline : undefined,
    overflow: 'hidden',
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress && !pressable}
      style={[styles.base, baseStyle, style]}
    >
      <Animated.View style={[styles.inner, animatedStyle]}>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderCurve: 'continuous',
  },
  inner: {
    flex: 1,
  },
});
