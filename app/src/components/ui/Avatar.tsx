/**
 * Avatar - Circular avatar with initials or image
 */
import React from 'react';
import { View, Text, Image, ImageStyle, ViewStyle, StyleSheet } from 'react-native';
import { useTheme, useBorderRadius } from '../../theme/ThemeProvider';

interface AvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  source?: { uri: string } | number;
  initials?: string;
  label?: string;
  style?: ViewStyle;
}

const SIZE_CONFIG: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', { width: number; height: number; fontSize: number }> = {
  xs: { width: 24, height: 24, fontSize: 10 },
  sm: { width: 32, height: 32, fontSize: 12 },
  md: { width: 40, height: 40, fontSize: 16 },
  lg: { width: 48, height: 48, fontSize: 20 },
  xl: { width: 56, height: 56, fontSize: 24 },
  xxl: { width: 72, height: 72, fontSize: 32 },
};

export function Avatar({ size = 'md', source, initials, label, style }: AvatarProps) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('avatar');
  const config = SIZE_CONFIG[size];
  const boxSize: ViewStyle & ImageStyle = { width: config.width, height: config.height };

  const hasImage = !!source;

  return (
    <View style={[styles.container, boxSize, { borderRadius }, style]}>
      {hasImage && source && (
        <Image
          source={source}
          style={[styles.image, boxSize, { borderRadius }]}
        />
      )}
      {!hasImage && initials && (
        <View style={[styles.fallback, boxSize, { borderRadius, backgroundColor: colors.primary }]}>
          <Text style={[styles.initialsText, { color: '#FFFFFF', fontSize: config.fontSize }]}>
            {initials}
          </Text>
        </View>
      )}
      {!hasImage && !initials && label && (
        <View style={[styles.fallback, boxSize, { borderRadius, backgroundColor: colors.surfaceContainerHigh }]}>
          <Text style={[styles.initialsText, { color: colors.onSurfaceVariant, fontSize: config.fontSize }]}>
            {label.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  image: {},
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontWeight: '700',
  },
});
