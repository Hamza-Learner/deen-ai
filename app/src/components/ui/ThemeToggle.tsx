/**
 * ThemeToggle - Dark/Light/System toggle with animation
 * Zero emojis - uses lucide-react-native vector icons
 */
import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Sun, Moon, RefreshCw } from 'lucide-react-native';
import { useTheme, triggerHaptic } from '../../theme/ThemeProvider';

interface ThemeToggleProps {
  mode: 'light' | 'dark' | 'system';
  setMode: (mode: 'light' | 'dark' | 'system') => void;
  style?: any;
}

const MODE_LABELS: Record<string, { label: string; icon: any }> = {
  light: { label: 'Light', icon: Sun },
  dark: { label: 'Dark', icon: Moon },
  system: { label: 'System', icon: RefreshCw },
};

export function ThemeToggle({ mode, setMode, style }: ThemeToggleProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const handlePress = useCallback(() => {
    triggerHaptic('toggle');
    scale.value = withSpring(0.95, { stiffness: 500, damping: 35, mass: 1 });
    setTimeout(() => {
      scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
    }, 100);
    const next: 'light' | 'dark' | 'system' = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
    setMode(next);
  }, [mode, setMode]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const current = MODE_LABELS[mode];
  const Icon = current.icon;

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8} style={[styles.container, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outline }, style]}>
      <Animated.View style={[styles.row, animatedStyle]}>
        <Icon size={20} color={colors.primary} strokeWidth={2} />
        <Text style={styles.label}>{current.label}</Text>
        <Text style={styles.chevron}>›</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  label: { fontSize: 15, fontWeight: '500', color: '#F8FAFC' },
  chevron: { fontSize: 16, color: '#64748B' },
});
