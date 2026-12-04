/**
 * SettingsScreen - Advanced Settings (Full Screen)
 * 
 * Material 3 Expressive with:
 * - All advanced settings
 * - Theme, Language, Database, Privacy
 * - Spring animations
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Platform, RefreshControl, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import { dbService } from '../services/databaseService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_OPTIONS = [
  { value: 'system', label: 'System', description: 'Follow device setting', icon: '📱' },
  { value: 'dark', label: 'Dark', description: 'Always dark mode', icon: '🌙' },
  { value: 'light', label: 'Light', description: 'Always light mode', icon: '☀️' },
];

export default function SettingsScreen({ navigation }: { navigation: any }) {
  const { colors, tokens, isDark, mode, setMode, dynamicColorSeed, setDynamicColorSeed } = useTheme();
  const [dbSize, setDbSize] = useState<string>('Calculating...');
  const [dbReady, setDbReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const sectionsOpacity = useSharedValue(0);
  const sectionsTranslateY = useSharedValue(20);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    sectionsOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    sectionsTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
    
    checkDatabase();
  }, []);

  const checkDatabase = async () => {
    try {
      const ready = await dbService.isDatabaseReady();
      setDbReady(ready);
      if (ready) {
        setDbSize('1.9 GB');
      } else {
        setDbSize('Not downloaded');
      }
    } catch (error) {
      setDbSize('Error');
    }
  };

  const handleThemeChange = useCallback(async (newMode: 'light' | 'dark' | 'system') => {
    await setMode(newMode);
    triggerHaptic('success');
  }, [setMode]);

  const handleLanguageChange = useCallback(async (langCode: string) => {
    try {
      await AsyncStorage.setItem('@deen_ai_language', langCode);
      triggerHaptic('success');
    } catch (error) {
      console.error('Language save error:', error);
    }
  }, []);

  const handleDownloadDatabase = useCallback(async () => {
    setDownloading(true);
    setDownloadProgress(0);
    
    const interval = setInterval(() => {
      setDownloadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setDownloading(false);
          setDbReady(true);
          setDbSize('1.9 GB');
          triggerHaptic('success');
          return 100;
        }
        return prev + 10;
      });
    }, 500);
  }, []);

  const handleClearCache = useCallback(async () => {
    try {
      await dbService.clearCache();
      setDbSize('Calculating...');
      checkDatabase();
      triggerHaptic('success');
    } catch (error) {
      console.error('Clear cache error:', error);
    }
  }, []);

  const handleRedownload = useCallback(async () => {
    try {
      await dbService.deleteDatabase();
      setDbReady(false);
      setDbSize('Not downloaded');
      handleDownloadDatabase();
    } catch (error) {
      console.error('Redownload error:', error);
    }
  }, []);

  // Animated styles
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const sectionsStyle = useAnimatedStyle(() => ({
    opacity: sectionsOpacity.value,
    transform: [{ translateY: sectionsTranslateY.value }],
  }));

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    sectionsOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    sectionsTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={checkDatabase}
          colors={[colors.primary]}
          progressViewOffset={60}
        />
      }
    >
      {/* Header */}
      <Animated.View style={[styles.header, headerStyle]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          onPressIn={() => triggerHaptic('buttonPress')}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        
        <Animated.Text style={styles.headerTitle}>Settings</Animated.Text>
        
        <View style={styles.headerSpacer} />
             </Animated.View>

      {/* Sections */}
      <Animated.View style={[styles.sections, sectionsStyle]}>
        {/* Appearance Section */}
        <View style={styles.section}>
          <Animated.Text style={styles.sectionTitle}>Appearance</Animated.Text>
          
          {/* Theme */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { navigation.navigate('ThemePicker'); triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>🎨</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Theme</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>
                {THEME_OPTIONS.find(t => t.value === mode)?.label || 'System'}
              </Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          {/* Language */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { navigation.navigate('LanguagePicker'); triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>🌐</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Language</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>English (App UI)</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          {/* Dynamic Color */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { navigation.navigate('ThemePicker'); triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>🌈</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Color Theme</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>
                {dynamicColorSeed ? 'Custom' : 'System Default'}
              </Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>
        </View>

        {/* Data & Storage Section */}
        <View style={styles.section}>
          <Animated.Text style={styles.sectionTitle}>Data & Storage</Animated.Text>
          
          {/* Database Status */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { if (!dbReady) handleDownloadDatabase(); triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>💾</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Islamic Database</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>
                {dbReady ? `Downloaded (${dbSize})` : 'Not downloaded'}
              </Animated.Text>
                   </View>
            {downloading && (
              <View style={styles.downloadProgress}>
                <Animated.Text style={styles.downloadProgressText}>
                  Downloading... {downloadProgress}%
                </Animated.Text>
                <View style={styles.progressBar}>
                  <Animated.View style={[styles.progressFill, { width: `${downloadProgress}%` }]} />
                </View>
              </View>
            )}
            {!downloading && !dbReady && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handleDownloadDatabase}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Animated.Text style={styles.actionButtonText}>Download</Animated.Text>
              </TouchableOpacity>
            )}
            {dbReady && !downloading && (
              <TouchableOpacity
                style={[styles.actionButton, styles.actionButtonSecondary]}
                onPress={handleRedownload}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Animated.Text style={styles.actionButtonTextSecondary}>Re-download</Animated.Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* Clear Cache */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleClearCache}
            onPressIn={() => triggerHaptic('buttonPress')}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>🗑️</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Clear Cache</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Free up storage space</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>
        </View>

        {/* Privacy & Security Section */}
        <View style={styles.section}>
          <Animated.Text style={styles.sectionTitle}>Privacy & Security</Animated.Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>🔒</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Privacy Policy</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Read our privacy policy</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>📊</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Analytics</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Help improve Deen.ai</Animated.Text>
                   </View>
            <View style={styles.switchContainer}>
              <Switch
                value={false}
                onValueChange={() => {}}
                trackColor={{ false: '#2A2A33', true: colors.primary }}
                thumbColor={colors.primary}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>📱</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Crash Reporting</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Send crash reports automatically</Animated.Text>
                   </View>
            <View style={styles.switchContainer}>
              <Switch
                value={true}
                onValueChange={() => {}}
                trackColor={{ false: '#2A2A33', true: colors.primary }}
                thumbColor={colors.primary}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Animated.Text style={styles.sectionTitle}>About</Animated.Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>⭐</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Rate Deen.ai</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Support us on the store</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>📄</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Terms of Service</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Read our terms</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>📄</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Privacy Policy</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>Read our privacy policy</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>📜</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Open Source Licenses</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>View third-party licenses</Animated.Text>
                   </View>
            <Animated.Text style={styles.settingChevron}>›</Animated.Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => { triggerHaptic('buttonPress'); }}
          >
            <View style={styles.settingIconBg}>
              <Text style={styles.settingIcon}>ℹ️</Text>
            </View>
            <View style={styles.settingContent}>
              <Animated.Text style={styles.settingTitle}>Version</Animated.Text>
              <Animated.Text style={styles.settingSubtitle}>1.0.0 (Build 1)</Animated.Text>
                   </View>
          </TouchableOpacity>
        </View>
             </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  contentContainer: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 22,
    color: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  sections: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  section: {
    marginBottom: 24,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 4,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  settingIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingIcon: {
    fontSize: 18,
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#F8FAFC',
  },
  settingSubtitle: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
  },
  settingChevron: {
    fontSize: 20,
    color: '#64748B',
  },
  downloadProgress: {
    marginTop: 8,
    gap: 6,
  },
  downloadProgressText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#10B981',
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#10B981',
  },
  actionButton: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  actionButtonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
  },
  actionButtonTextSecondary: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  switchContainer: {
    marginLeft: 8,
  },
});

