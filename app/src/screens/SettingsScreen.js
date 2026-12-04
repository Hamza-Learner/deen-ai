/**
 * SettingsScreen — Flagship Edition
 * 
 * Spec:
 * - Grouped tonal cards: Appearance (Dark/Light/System), Haptic Feedback toggle,
 *   Database status, About
 * - Zero emojis — lucide-react-native vector icons
 */
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
  StyleSheet,
} from 'react-native';
import { ArrowLeft, Monitor, Smartphone, Database } from 'lucide-react-native';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import {
  Surface,
  Badge,
  Divider,
} from '../components/ui';
import { databaseDownloadService } from '../services/databaseDownloadService';
import { useIsFocused } from '@react-navigation/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function SettingsScreen({ navigation }) {
  const { colors, mode, setMode, isDark, hapticsEnabled, setHapticsEnabled } = useTheme();
  const styles = useThemedStyles((c) => ({
    container: { flex: 1, backgroundColor: c.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: STATUS_BAR_HEIGHT + 8,
      paddingBottom: 8,
      backgroundColor: c.surfaceElevated,
      borderBottomWidth: 1,
      borderBottomColor: c.outline,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: c.onSurface,
    },
    sectionContainer: { marginBottom: 20 },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: c.primary,
      marginBottom: 12,
    },
    sectionCard: {
      backgroundColor: c.surfaceContainerHigh,
      borderWidth: 1,
      borderColor: c.outline,
      borderRadius: 20,
      overflow: 'hidden',
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.outlineVariant,
    },
    settingRowLast: { borderBottomWidth: 0 },
    settingIconBg: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(56, 189, 248, 0.10)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    settingInfo: {
      flex: 1,
      marginHorizontal: 12,
    },
    settingLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: c.onSurface,
    },
    settingSubtitle: {
      fontSize: 12,
      color: c.onSurfaceVariant,
      marginTop: 2,
    },
    settingValue: {
      fontSize: 14,
      color: c.onSurfaceVariant,
    },
    activeText: {
      fontSize: 14,
      fontWeight: '600',
      color: c.primary,
    },
    itemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.outlineVariant,
    },
    itemRowLast: { borderBottomWidth: 0 },
    itemLabel: {
      fontSize: 14,
      color: c.onSurface,
      fontWeight: '500',
    },
    itemValue: {
      fontSize: 14,
      color: c.onSurfaceVariant,
    },
    downloadSection: { marginTop: 24 },
    downloadButton: {
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      marginHorizontal: 16,
    },
    downloadText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '600',
    },
  }));

  const [dbStatus, setDbStatus] = useState('checking');
  const isFocused = useIsFocused();

  useEffect(() => {
    checkDb();
  }, []);

  // Refresh DB status whenever screen comes back into focus
  useEffect(() => {
    if (isFocused) {
      checkDb();
    }
  }, [isFocused]);

  const checkDb = useCallback(async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    setDbStatus(ready ? 'ready' : 'missing');
  }, []);

  const handleDownload = () => {
    triggerHaptic('tap');
    navigation.navigate('DatabaseSetup');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
          style={styles.iconButton}
        >
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
        {/* Appearance */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.sectionCard}>
            <View style={[styles.settingRow, styles.settingRowLast]}>
              <View style={styles.settingIconBg}>
                <Monitor size={20} color={colors.primary} strokeWidth={2} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Theme Mode</Text>
                <Text style={styles.settingSubtitle}>
                  {mode === 'system' ? 'Follows OS' : mode.charAt(0).toUpperCase() + mode.slice(1)}
                </Text>
              </View>
              <ThemeToggle mode={mode} setMode={setMode} />
            </View>
          </View>
        </View>

        {/* Haptics */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Haptic Feedback</Text>
          <View style={styles.sectionCard}>
            <View style={[styles.settingRow, styles.settingRowLast]}>
              <View style={styles.settingIconBg}>
                <Smartphone size={20} color="#10B981" strokeWidth={2} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Haptic Feedback</Text>
                <Text style={styles.settingSubtitle}>Typing, send & streaming ticks</Text>
              </View>
              <View style={{ width: 52, height: 28, borderRadius: 14, backgroundColor: hapticsEnabled ? '#10B981' : '#64748B', justifyContent: 'center', paddingHorizontal: 2 }}>
                <AnimatedThumb hapticsEnabled={hapticsEnabled} />
              </View>
            </View>
          </View>
        </View>

        {/* Database */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Database & API</Text>
          <View style={styles.sectionCard}>
            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Corpus</Text>
              <Text style={styles.itemValue}>Read-only, hosted on backend</Text>
            </View>
            <View style={[styles.itemRow, styles.itemRowLast]}>
              <Text style={styles.itemLabel}>NVIDIA API Key</Text>
              <Text style={[styles.itemValue, { color: '#10B981' }]}>Configured</Text>
            </View>
            <Divider variant="muted" style={{ marginHorizontal: -16 }} />
            <TouchableOpacity
              style={[styles.settingRow, styles.settingRowLast]}
              onPress={handleDownload}
              activeOpacity={0.8}
            >
              <View style={styles.settingIconBg}>
                <Database size={20} color={colors.primary} strokeWidth={2} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Database Status</Text>
                <Text style={styles.settingSubtitle}>
                  {dbStatus === 'ready' ? 'Ready to use' : 'Download required'}
                </Text>
              </View>
              <Text style={styles.activeText}>Download</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* About */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.sectionCard}>
            <View style={[styles.itemRow, styles.itemRowLast]}>
              <Text style={styles.itemLabel}>Version</Text>
              <Text style={styles.itemValue}>Deen.ai v1.0.0</Text>
            </View>
          </View>
        </View>

        {/* Download CTA */}
        <View style={styles.downloadSection}>
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: colors.primary }]}
            onPress={handleDownload}
            activeOpacity={0.8}
          >
            <Text style={styles.downloadText}>
              {dbStatus === 'ready' ? 'Knowledge Base Ready' : 'Download Knowledge Base'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

function AnimatedThumb({ hapticsEnabled }) {
  const x = hapticsEnabled ? 22 : 2;
  return (
    <View
      style={{
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        transform: [{ translateX: x }],
      }}
    />
  );
}
