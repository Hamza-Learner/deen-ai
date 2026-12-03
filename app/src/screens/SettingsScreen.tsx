/**
 * Deen.ai - Settings Screen
 * Phase 2: Screen 04 - Settings
 *
 * Material 3 Expressive design with spring physics.
 * Sections: Appearance (Theme), Language, Database Management, About Deen.ai
 * Real integration with ThemeProvider and databaseDownloadService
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
  StyleSheet,
  ScrollView,
  Platform,
  StatusBar,
  Vibration,
  Alert,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import { useTheme } from '../theme/ThemeProvider';
import { TYPOGRAPHY } from '../theme/typography';
import { SettingsSectionHeader } from '../components/settings/SettingsSectionHeader';
import { SettingsRow } from '../components/settings/SettingsRow';
import { ThemeOption } from '../components/settings/ThemeOption';
import { databaseDownloadService } from '../services/databaseDownloadService';
import CONFIG from '../config';

type RootStackParamList = {
  Splash: undefined;
  Downloading: undefined;
  Chat: undefined;
  Settings: undefined;
};

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];

export default function SettingsScreen(): React.JSX.Element {
  const { theme, mode, setMode, colors, isDark } = useTheme();
  const navigation = useNavigation() as StackNavigationProp<RootStackParamList>;

  const [dbStatus, setDbStatus] = useState<{
    isReady: boolean;
    downloadedFiles: number;
    totalFiles: number;
  }>({ isReady: false, downloadedFiles: 0, totalFiles: 0 });

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [themeAnimValue, setThemeAnimValue] = useState(0);
  const isMounted = useRef(true);

  const themeAnim = useSharedValue(0);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    isMounted.current = true;
    checkDatabaseStatus();

    return () => {
      isMounted.current = false;
    };
  }, []);

  const checkDatabaseStatus = useCallback(async () => {
    try {
      const isReady = await databaseDownloadService.isDatabaseReady();
      const total = CONFIG.dbDownload.files.length;
      let downloaded = 0;
      for (const file of CONFIG.dbDownload.files) {
        try {
          const localDir = databaseDownloadService.getLocalDir();
          const { FileSystem } = require('expo-file-system');
          const info = await FileSystem.getInfoAsync(localDir + file.name);
          if (info.exists) downloaded++;
        } catch {
          // file doesn't exist
        }
      }
      if (isMounted.current) {
        setDbStatus({ isReady, downloadedFiles: downloaded, totalFiles: total });
      }
    } catch (err) {
      console.error('DB status check error:', err);
    }
  }, []);

  // ============================================================================
  // THEME ACTIONS
  // ============================================================================

  const handleThemeChange = useCallback(async (newMode: ThemeMode) => {
    if (mode === newMode) return;
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }
    themeAnim.value = withSpring(1, { damping: 18, stiffness: 180, mass: 1 });
    setTimeout(() => {
      themeAnim.value = withSpring(0, { damping: 18, stiffness: 180, mass: 1 });
    }, 300);
    await setMode(newMode);
  }, [mode, setMode, themeAnim]);

  // ============================================================================
  // DATABASE ACTIONS
  // ============================================================================

  const handleDeleteDatabase = useCallback(() => {
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }
    setShowDeleteDialog(true);
  }, []);

  const confirmDeleteDatabase = useCallback(async () => {
    setShowDeleteDialog(false);
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }

    try {
      await databaseDownloadService.deleteDatabase();
      if (isMounted.current) {
        setDbStatus({ isReady: false, downloadedFiles: 0, totalFiles: CONFIG.dbDownload.files.length });
        Alert.alert(
          'Database Deleted',
          'Database has been removed. You can re-download it anytime.',
          [{ text: 'OK', style: 'default' }]
        );
      }
    } catch (err) {
      console.error('Delete database error:', err);
      if (isMounted.current) {
        Alert.alert('Error', 'Failed to delete database. Please try again.');
      }
    }
  }, []);

  const handleReDownload = useCallback(() => {
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }
    navigation.replace('Downloading');
  }, [navigation]);

  const handleVerifyDatabase = useCallback(async () => {
    if (Platform.OS === 'android') {
      Vibration.vibrate(100);
    }
    await checkDatabaseStatus();
  }, [checkDatabaseStatus]);

  // ============================================================================
  // RENDER
  // ============================================================================

  const renderDialog = () => {
    if (!showDeleteDialog) return null;
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 24,
          width: '85%',
          maxWidth: 340,
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 32, marginBottom: 16 }}>⚠</Text>
          <Text style={{
            fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
            fontSize: 18,
            fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
            lineHeight: 1.6 * 18,
            color: colors.mainText,
            textAlign: 'center',
            marginBottom: 12,
          }}>
            Delete Database?
          </Text>
          <Text style={{
            fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
            fontSize: 14,
            fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
            lineHeight: 1.6 * 14,
            color: colors.secondaryText,
            textAlign: 'center',
            marginBottom: 24,
          }}>
            This will remove the Islamic knowledge corpus from your device.
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
            <TouchableOpacity
              style={{
                flex: 1,
                height: 48,
                borderRadius: 12,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: colors.border,
              }}
              onPress={() => {
                setShowDeleteDialog(false);
                if (Platform.OS === 'android') {
                  Vibration.vibrate(100);
                }
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.mainText }}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                flex: 1,
                height: 48,
                borderRadius: 12,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: colors.error,
              }}
              onPress={confirmDeleteDatabase}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onErrorContainer }}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={Platform.OS === 'android'}
      />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={{ marginTop: 20, marginBottom: 24 }}>
          <Animated.View style={useAnimatedStyle(() => ({
            opacity: 1,
            transform: [{ scale: themeAnimValue === 0 ? 1 : 1.02 }],
          }))}>
            <Text style={{
              fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
              fontSize: 26,
              fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
              lineHeight: 1.2 * 26,
              letterSpacing: -0.5,
              color: colors.mainText,
            }}>
              Settings
            </Text>
          </Animated.View>
          <Text style={{
            fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
            fontSize: 14,
            fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
            lineHeight: 1.6 * 14,
            color: colors.secondaryText,
            marginTop: 4,
          }}>
            Customize your Deen.ai experience
          </Text>
        </View>

        {/* Appearance Section */}
        <SettingsSectionHeader title="Appearance" subtitle="Choose how Deen.ai looks on your device" />
        <View style={{ paddingHorizontal: 16 }}>
          {THEME_MODES.map((m) => (
            <ThemeOption
              key={m}
              mode={m}
              label={m === 'system' ? 'System' : m === 'light' ? 'Light' : 'Dark'}
              isSelected={mode === m}
              onSelect={() => handleThemeChange(m)}
            />
          ))}
        </View>
        <View style={{ height: 8 }} />

        {/* Language Section */}
        <SettingsSectionHeader title="Language" subtitle="Application language" />
        <SettingsRow
          title="English"
          subtitle="Current application language"
          trailing="English"
          selected={true}
          disabled={true}
        />
        <View style={{ height: 8 }} />

        {/* Database Management Section */}
        <SettingsSectionHeader
          title="Database"
          subtitle="Manage the Islamic knowledge corpus on your device"
        />
        <View style={{ paddingHorizontal: 16 }}>
          <SettingsRow
            title="Database Status"
            subtitle={dbStatus.isReady ? 'Ready for offline use' : 'Not downloaded'}
            trailing={dbStatus.isReady ? 'Ready' : 'Not Ready'}
            selected={dbStatus.isReady}
          />
          <SettingsRow
            title="Files Downloaded"
            subtitle={`${dbStatus.downloadedFiles} / ${dbStatus.totalFiles} corpus files`}
            trailing={`${dbStatus.downloadedFiles} / ${dbStatus.totalFiles}`}
          />
          <SettingsRow
            title="Verify Database"
            subtitle="Check file integrity and readiness"
            onPress={handleVerifyDatabase}
          />
          <View style={{ marginTop: 12 }} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SettingsRow
              title="Re-download"
              subtitle="Download database again"
              onPress={handleReDownload}
            />
            <SettingsRow
              title="Delete"
              subtitle="Remove database from device"
              onPress={handleDeleteDatabase}
              disabled={!dbStatus.isReady}
            />
          </View>
        </View>
        <View style={{ height: 8 }} />

        {/* About Deen.ai Section */}
        <SettingsSectionHeader title="About Deen.ai" subtitle="Application information" />
        <SettingsRow
          title="Version"
          subtitle="Deen.ai application version"
          trailing="1.0.0"
        />
        <SettingsRow
          title="Privacy"
          subtitle="Privacy information and terms"
        />
        <SettingsRow
          title="Credits"
          subtitle="Third-party licenses and acknowledgements"
        />
        <View style={{ height: 24 }} />
      </ScrollView>

      {renderDialog()}
    </SafeAreaView>
  );
}
