/**
 * PremiumButton - Material 3 Expressive button with spring press animation
 * Uses Reanimated for UI-thread press feedback + haptics
 */
import React, { forwardRef, useCallback } from 'react';
import {
  Pressable,
  StyleProp,
  View,
  ViewStyle,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme, triggerHaptic } from '../../theme/ThemeProvider';
import { Motion } from '../../motion/motion';

export type PremiumButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outlined'
  | 'ghost'
  | 'destructive';

export type PremiumButtonSize = 'sm' | 'md' | 'lg';

interface PremiumButtonProps {
  variant?: PremiumButtonVariant;
  size?: PremiumButtonSize;
  title: string;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<PremiumButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: '#10B981',
  },
  secondary: {
    backgroundColor: '#F59E0B',
  },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#2A2A33',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  destructive: {
    backgroundColor: '#EF4444',
  },
};

const VARIANT_TEXT_COLOR: Record<PremiumButtonVariant, string> = {
  primary: '#000000',
  secondary: '#000000',
  outlined: '#F8FAFC',
  ghost: '#94A3B8',
  destructive: '#FFFFFF',
};

const SIZE_CONFIG: Record<PremiumButtonSize, ViewStyle> = {
  sm: { height: 40, paddingHorizontal: 16 },
  md: { height: 48, paddingHorizontal: 24 },
  lg: { height: 56, paddingHorizontal: 32 },
};

export const PremiumButton = forwardRef<any, PremiumButtonProps>(
  ({ variant = 'primary', size = 'md', title, loading, disabled, onPress, leftIcon, rightIcon, style, fullWidth = false }, ref) => {
    const { colors, isDark } = useTheme();
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);

    const isDisabled = disabled || loading;

    const handlePressIn = useCallback(() => {
      if (isDisabled) return;
      scale.value = withSpring(0.95, { stiffness: 500, damping: 35, mass: 1 });
      triggerHaptic('buttonPress');
    }, [isDisabled]);

    const handlePressOut = useCallback(() => {
      if (isDisabled) return;
      scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
    }, [isDisabled]);

    const handlePress = useCallback(() => {
      if (isDisabled || !onPress) return;
      onPress();
    }, [isDisabled, onPress]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    }));

    const variantStyle = VARIANT_STYLES[variant];
    const textColor = VARIANT_TEXT_COLOR[variant];
    const sizeStyle = SIZE_CONFIG[size];

    const isOutlined = variant === 'outlined';
    const isGhost = variant === 'ghost';

    const backgroundStyle: ViewStyle = isDisabled
      ? { backgroundColor: isDark ? '#2A2A33' : '#E2E8F0', opacity: 0.5 }
      : variantStyle;

    const borderStyle: ViewStyle = isOutlined || isGhost
      ? { borderColor: isDisabled ? '#64748B' : variantStyle.borderColor || colors.outline }
      : {};

    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled, busy: !!loading }}
        disabled={isDisabled}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          styles.container,
          fullWidth && { width: '100%' },
          sizeStyle,
          backgroundStyle,
          borderStyle,
          { borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
          style,
        ]}
      >
        <Animated.View style={[styles.inner, animatedStyle]}>
          {loading ? (
            <Animated.View style={styles.spinner}>
              <Animated.View style={[styles.spinnerDot, { opacity: opacity.value }]} />
              <Animated.View style={[styles.spinnerDot, { opacity: opacity.value, transform: [{ rotate: '45deg' }] }]} />
              <Animated.View style={[styles.spinnerDot, { opacity: opacity.value, transform: [{ rotate: '90deg' }] }]} />
            </Animated.View>
          ) : null}
          {leftIcon && !loading && (
            <View style={styles.iconWrapper}>{leftIcon}</View>
          )}
          {!loading && (
            <Animated.Text
              style={[
                styles.title,
                { color: isDisabled ? '#64748B' : textColor },
                animatedStyle,
              ]}
            >
              {title}
            </Animated.Text>
          )}
          {rightIcon && !loading && (
            <View style={styles.iconWrapper}>{rightIcon}</View>
          )}
        </Animated.View>
      </Pressable>
    );
  }
);

PremiumButton.displayName = 'PremiumButton';

const styles = StyleSheet.create({
  container: {
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  iconWrapper: {
    marginHorizontal: 8,
  },
  spinner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 2,
  },
});
