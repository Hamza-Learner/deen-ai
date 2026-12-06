import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { Motion } from '../motion/motion';
import { CheckCircle, AlertCircle, Info } from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SnackbarProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  visible: boolean;
  onClose?: () => void;
  duration?: number;
  type?: 'info' | 'success' | 'error' | 'warning';
}

export function Snackbar({
  message,
  actionLabel,
  onAction,
  visible,
  onClose,
  duration = 4000,
  type = 'info',
}: SnackbarProps) {
  const { colors } = useTheme();

  const translateY = useSharedValue(SCREEN_WIDTH * 0.5);
  const opacity = useSharedValue(0);

  let bgColor: string;
  let textColor: string;
  let borderColor: string;
  let iconType: 'check' | 'alert' | 'info';

  switch (type) {
    case 'success':
      bgColor = 'rgba(16, 185, 129, 0.15)';
      textColor = '#10B981';
      borderColor = '#10B981';
      iconType = 'check';
      break;
    case 'error':
      bgColor = 'rgba(239, 68, 68, 0.15)';
      textColor = '#EF4444';
      borderColor = '#EF4444';
      iconType = 'alert';
      break;
    case 'warning':
      bgColor = 'rgba(245, 158, 11, 0.15)';
      textColor = '#F59E0B';
      borderColor = '#F59E0B';
      iconType = 'alert';
      break;
    case 'info':
    default:
      bgColor = colors.surfaceContainer;
      textColor = colors.onSurface;
      borderColor = colors.outline;
      iconType = 'info';
      break;
  }

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const handleClose = useCallback(() => {
    translateY.value = withSpring(SCREEN_WIDTH * 0.5, {
      stiffness: 400,
      damping: 40,
      mass: 1,
    });
    opacity.value = withTiming(0, { duration: Motion.DURATION_TOKENS.fast, easing: Motion.EASING_CURVES.accelerated });
    setTimeout(() => {
      onClose?.();
      triggerHaptic('buttonPress');
    }, 200);
  }, [onClose]);

  useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, {
        stiffness: 400,
        damping: 35,
        mass: 1,
      });
      opacity.value = withTiming(1, {
        duration: Motion.DURATION_TOKENS.fast,
        easing: Motion.EASING_CURVES.decelerated,
      });
      triggerHaptic(type === 'error' ? 'error' : type === 'success' ? 'success' : 'buttonPress');

      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration, type, handleClose]);

  if (!visible) return null;

  return (
    <GestureHandlerRootView style={styles.container}>
      <Animated.View style={[styles.snackbar, sheetStyle, { backgroundColor: bgColor, borderColor: borderColor }]}>
        <View style={styles.content}>
          {iconType === 'check' && (
            <CheckCircle size={18} color={textColor} strokeWidth={2} />
          )}
          {iconType === 'alert' && (
            <AlertCircle size={18} color={textColor} strokeWidth={2} />
          )}
          {iconType === 'info' && (
            <Info size={18} color={textColor} strokeWidth={2} />
          )}
          <Text style={[styles.message, { color: textColor }]}>{message}</Text>
        </View>
        {actionLabel && onAction && (
          <TouchableOpacity
            style={[styles.actionButton, { borderColor: textColor }]}
            onPress={() => {
              onAction();
              handleClose();
            }}
          >
            <Text style={[styles.actionLabelText, { color: textColor }]}>{actionLabel}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    zIndex: 1000,
  },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#121216',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  content: {
    flex: 1,
    marginRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionLabelText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
