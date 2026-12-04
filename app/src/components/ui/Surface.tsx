/**
 * Surface - Themed surface with elevation variants
 * Variant: surface | card | elevated | outlined
 */
import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { useTheme, useBorderRadius, useElevation } from '../../theme/ThemeProvider';

interface SurfaceProps {
  children: React.ReactNode;
  variant?: 'surface' | 'card' | 'elevated' | 'outlined';
  style?: ViewStyle;
}

export function Surface({ children, variant = 'surface', style }: SurfaceProps) {
  const { colors, tokens } = useTheme();
  const borderRadius = useBorderRadius(variant === 'card' ? 'card' : variant === 'outlined' ? 'cardOutlined' : 'square');
  const elevation = useElevation(variant === 'card' ? 'card' : variant === 'elevated' ? 'cardHover' : 'surface');

  const baseStyle: ViewStyle = {
    backgroundColor:
      variant === 'surface' ? colors.surface :
      variant === 'card' ? colors.surfaceContainer :
      variant === 'elevated' ? colors.surfaceContainerHigh :
      colors.surfaceContainerHighest,
    borderRadius,
    ...elevation,
  };

  const variantStyles: ViewStyle = variant === 'outlined'
    ? { borderWidth: 1, borderColor: colors.outline }
    : {};

  return (
    <View style={[styles.base, baseStyle, variantStyles, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
