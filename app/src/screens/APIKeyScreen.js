import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import { COLORS, TYPOGRAPHY, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS, LAYOUT } from '../theme/designTokens';

const API_KEY_PATH = FileSystem.documentDirectory + 'api_key.json';

export default function APIKeyScreen({ navigation }) {
  const [apiKey, setApiKey] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const loadKey = async () => {
    try {
      const info = await FileSystem.getInfoAsync(API_KEY_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(API_KEY_PATH);
        const data = JSON.parse(content);
        if (data.key) {
          setApiKey(data.key);
          setIsSaved(true);
        }
      }
    } catch (err) {
      // Key not found yet
    }
  };

  const saveKey = async () => {
    if (!apiKey.trim()) {
      Alert.alert('Error', 'Please enter API key', [{ text: 'OK' }]);
      return;
    }
    await FileSystem.writeAsStringAsync(API_KEY_PATH, JSON.stringify({ key: apiKey }));
    setIsSaved(true);
    Alert.alert('Saved', 'API key stored securely on this device.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
  };

  const clearKey = async () => {
    try {
      await FileSystem.deleteAsync(API_KEY_PATH);
    } catch (err) {
      // Ignore
    }
    setApiKey('');
    setIsSaved(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: 24, color: COLORS.darkTextPrimary }}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={[TYPOGRAPHY.fontSemiBold, { fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }]}>
          NVIDIA API Key
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={[TYPOGRAPHY.fontSemiBold, { fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }]}>
            API Key Required
          </Text>
          <Text style={[TYPOGRAPHY.fontRegular, { fontSize: FONT_SIZES.sm, color: COLORS.darkTextSecondary, lineHeight: 1.5, marginTop: SPACING.sm }]}>
            deen.ai translation, embeddings, aur answer generation ke liye NVIDIA NIM APIs use karta hai.
            Aapke saare API requests seedhe NVIDIA service ko jayenge.
          </Text>
          <Text style={[TYPOGRAPHY.fontRegular, { fontSize: FONT_SIZES.xs, color: COLORS.darkTextMuted, marginTop: SPACING.md }]}>
            Warning: Key is stored on this device only. Not guaranteed free. NVIDIA terms apply.
          </Text>
        </View>

        <View style={styles.inputCard}>
          <TextInput
            style={[styles.input, { color: COLORS.darkTextPrimary }]}
            placeholder="nvapi-..."
            placeholderTextColor={COLORS.darkTextMuted}
            value={apiKey}
            onChangeText={setApiKey}
            secureTextEntry={!showKey}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.toggleVisibility} onPress={() => setShowKey(!showKey)}>
            <Text style={{ fontSize: 18, color: COLORS.darkTextMuted }}>
              {showKey ? '🙈' : '👁'}
            </Text>
          </TouchableOpacity>
        </View>

        {isSaved ? (
          <View style={styles.savedCard}>
            <Text style={{ fontSize: 28, color: COLORS.success, marginBottom: SPACING.sm }}>✓</Text>
            <Text style={[TYPOGRAPHY.fontSemiBold, { fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }]}>
              API Key Saved
            </Text>
            <TouchableOpacity style={styles.clearBtn} onPress={clearKey}>
              <Text style={[TYPOGRAPHY.fontRegular, { fontSize: FONT_SIZES.sm, color: COLORS.error }]}>
                Clear Key
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.saveBtn} onPress={saveKey} disabled={!apiKey.trim() || !apiKey.startsWith('nvapi-')}>
            <Text style={[TYPOGRAPHY.fontBold, { fontSize: FONT_SIZES.md, color: '#FFFFFF' }]}>
              Save & Continue
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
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
  content: {
    paddingHorizontal: SPACING.md,
    paddingBottom: LAYOUT.BOTTOM_TAB_HEIGHT + SPACING.lg,
  },
  infoCard: {
    backgroundColor: COLORS.darkSurfaceElevated,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.darkBorder,
  },
  inputCard: {
    backgroundColor: COLORS.darkSurfaceElevated,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.darkBorder,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    color: COLORS.darkTextPrimary,
    fontSize: FONT_SIZES.md,
    paddingVertical: SPACING.sm,
  },
  toggleVisibility: {
    padding: SPACING.sm,
  },
  savedCard: {
    backgroundColor: COLORS.darkSurfaceElevated,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.darkBorder,
  },
  clearBtn: {
    marginTop: SPACING.sm,
  },
  saveBtn: {
    backgroundColor: COLORS.emerald500,
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
};
