/**
 * Divider - Themed divider line
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  variant?: 'strong' | 'muted';
  style?: any;
}

export function Divider({ orientation = 'horizontal', variant = 'strong', style }: DividerProps) {
  const { colors } = useTheme();

  const baseStyle = orientation === 'horizontal'
    ? { height: 1, width: '100%', backgroundColor: variant === 'strong' ? colors.outline : colors.outlineVariant }
    : { width: 1, height: '100%', backgroundColor: variant === 'strong' ? colors.outline : colors.outlineVariant };

  return <View style={[styles.base, baseStyle, style]} />;
}

const styles = StyleSheet.create({
  base: {},
});
