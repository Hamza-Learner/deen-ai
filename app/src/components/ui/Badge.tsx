/**
 * Badge - Small status indicator
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, useBorderRadius } from '../../theme/ThemeProvider';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: any;
}

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; color: string; border?: string }> = {
  primary: { bg: '#10B981', color: '#000000' },
  secondary: { bg: '#F59E0B', color: '#000000' },
  success: { bg: 'rgba(34, 197, 94, 0.15)', color: '#22C55E', border: '#22C55E' },
  warning: { bg: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', border: '#F59E0B' },
  error: { bg: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', border: '#EF4444' },
  info: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3B82F6', border: '#3B82F6' },
  outline: { bg: 'transparent', color: '#94A3B8', border: '#64748B' },
};

const SIZE_CONFIG: Record<'sm' | 'md', { paddingHorizontal: number; paddingVertical: number; fontSize: number; minWidth?: number }> = {
  sm: { paddingHorizontal: 6, paddingVertical: 2, fontSize: 10 },
  md: { paddingHorizontal: 10, paddingVertical: 4, fontSize: 12 },
};

export function Badge({ children, variant = 'primary', size = 'md', style }: BadgeProps) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('badge');
  const vs = VARIANT_STYLES[variant];
  const sc = SIZE_CONFIG[size];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: vs.bg,
          borderColor: vs.border,
          borderWidth: vs.border ? 1 : 0,
          paddingHorizontal: sc.paddingHorizontal,
          paddingVertical: sc.paddingVertical,
          borderRadius,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: vs.color, fontSize: sc.fontSize }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
  },
});
