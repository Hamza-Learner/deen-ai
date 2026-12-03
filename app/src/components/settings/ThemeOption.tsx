/**
 * Deen.ai - Theme Option Component
 * Material 3 Expressive design
 * Segmented control for System / Light / Dark theme selection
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

type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeOptionProps {
  mode: ThemeMode;
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}

const THEME_LABELS: Record<ThemeMode, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export function ThemeOption({ mode, label, isSelected, onSelect }: ThemeOptionProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        isSelected && styles.selected,
      ]}
      onPress={onSelect}
      activeOpacity={0.8}
    >
      <View style={styles.radio}>
        {isSelected && (
          <View style={styles.selectedDot} />
        )}
      </View>
      <Text style={[styles.text, { color: isSelected ? colors.primary : colors.mainText }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  selected: {
    backgroundColor: '#E3E2FC',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E8E5DF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  selectedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#7778F7',
  },
  text: {
    fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
    fontSize: 15,
    fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
    lineHeight: 1.6 * 15,
  },
});
