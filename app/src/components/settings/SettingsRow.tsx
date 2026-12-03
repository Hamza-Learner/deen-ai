/**
 * Deen.ai - Settings Row Component
 * Material 3 Expressive design
 * Reusable settings row with press feedback and haptics
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

interface SettingsRowProps {
  title: string;
  subtitle?: string;
  trailing?: string;
  onPress?: () => void;
  disabled?: boolean;
  selected?: boolean;
}

export function SettingsRow({ title, subtitle, trailing, onPress, disabled = false, selected = false }: SettingsRowProps) {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: selected ? colors.surfaceContainer : colors.surface,
    },
    disabled: {
      opacity: 0.6,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    textContainer: {
      flex: 1,
    },
    title: {
      fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
      lineHeight: 1.6 * 15,
    },
    subtitle: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.4 * 12,
      marginTop: 2,
    },
    trailing: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
    },
  });

  return (
    <TouchableOpacity
      style={[styles.container, disabled && { opacity: 0.6 }]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <View style={styles.content}>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: disabled ? colors.secondaryText : colors.mainText }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.secondaryText }]}>{subtitle}</Text>
          )}
        </View>
        {trailing && (
          <Text style={[styles.trailing, { color: selected ? colors.primary : colors.secondaryText }]}>
            {trailing}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}
