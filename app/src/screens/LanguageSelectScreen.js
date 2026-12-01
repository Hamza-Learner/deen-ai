import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { COLORS, TYPOGRAPHY, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS, LAYOUT, LANGUAGES } from '../theme/designTokens';

export default function LanguageSelectScreen({ navigation }) {
  const [selected, setSelected] = useState('roman-urdu');

  const saveLanguage = () => {
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: 24, color: COLORS.darkTextPrimary }}>&lt;</Text>
        </TouchableOpacity>
        <Text style={[TYPOGRAPHY.fontSemiBold, { fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }]}>
          Language
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.code}
            style={[styles.languageItem, selected === lang.code && styles.selectedItem]}
            onPress={() => setSelected(lang.code)}
          >
            <View style={styles.radioContainer}>
              {selected === lang.code ? (
                <View style={styles.selectedRadio} />
              ) : (
                <View style={styles.unselectedRadio} />
              )}
            </View>
            <Text style={[TYPOGRAPHY.fontRegular, { fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }]}>
              {lang.label}
            </Text>
            {lang.rtl && <Text style={[TYPOGRAPHY.fontRegular, { fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }]}>
              (RTL)
            </Text>}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.saveButton} onPress={saveLanguage}>
        <Text style={[TYPOGRAPHY.fontBold, { fontSize: FONT_SIZES.md, color: '#FFFFFF' }]}>
          Save
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = {
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: LAYOUT.STATUS_BAR_HEIGHT + SPACING.sm,
    paddingBottom: SPACING.md,
  },
  backButton: {
    padding: SPACING.sm,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.darkSurfaceElevated,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.darkBorder,
    ...SHADOWS.sm,
  },
  selectedItem: {
    borderColor: COLORS.emerald500,
    backgroundColor: 'rgba(5, 150, 105, 0.05)',
  },
  radioContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.darkTextSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  selectedRadio: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.emerald500,
  },
  unselectedRadio: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  saveButton: {
    backgroundColor: COLORS.emerald500,
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
};
