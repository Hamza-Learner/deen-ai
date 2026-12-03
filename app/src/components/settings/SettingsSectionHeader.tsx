/**
 * Deen.ai - Settings Section Header
 * Material 3 Expressive design
 * Section divider with title and subtitle
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

interface SettingsSectionHeaderProps {
  title: string;
  subtitle?: string;
}

export function SettingsSectionHeader({ title, subtitle }: SettingsSectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.mainText }]}>{title}</Text>
      </View>
      {subtitle && (
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>{subtitle}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
    fontSize: 14,
    fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
    lineHeight: 1.6 * 14,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
    lineHeight: 1.6 * 12,
    marginTop: 4,
  },
});
