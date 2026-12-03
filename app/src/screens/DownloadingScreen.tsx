/**
 * Deen.ai - Database Download Screen
 * Phase 2: Screen 02 - Database Download
 *
 * Material 3 Expressive design with spring physics.
 * Three states: Idle → Downloading → Complete/Error
 * Real download integration via databaseDownloadService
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
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Vibration,
  SafeAreaView,
} from 'react-native';
import Animated, {
  useSharedValue,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import { useTheme } from '../theme/ThemeProvider';
import { TYPOGRAPHY } from '../theme/typography';
import { DownloadProgressRing } from '../components/download/DownloadProgressRing';
import { FileItem } from '../components/download/FileItem';
import { databaseDownloadService } from '../services/databaseDownloadService';
import { formatBytes, formatSpeed, formatTime } from '../services/databaseDownloadService';
import CONFIG from '../config';

type RootStackParamList = {
  Splash: undefined;
  Downloading: undefined;
  DirectChat: undefined;
};

type ScreenState = 'idle' | 'downloading' | 'complete' | 'error';

interface FileQueueItem {
  name: string;
  progress: number;
  bytes: number;
  total: number;
  speed: number;
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'paused';
}

export default function DownloadingScreen(): React.JSX.Element {
  const { colors, theme } = useTheme();
  const navigation = useNavigation() as StackNavigationProp<RootStackParamList>;

  const [screenState, setScreenState] = useState<ScreenState>('idle');
  const [overallPercent, setOverallPercent] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [eta, setEta] = useState('--:--');
  const [fileQueue, setFileQueue] = useState<FileQueueItem[]>([]);
  const [downloadedFiles, setDownloadedFiles] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filesExpanded, setFilesExpanded] = useState(false);
  const [dbHealth, setDbHealth] = useState<{
    totalFiles: number;
    downloadedFiles: number;
    isReady: boolean;
    lastVerified: string | null;
  } | null>(null);

  const isMounted = useRef(true);
  const progressAnim = useSharedValue(0);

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
      if (isReady && isMounted.current) {
        setScreenState('complete');
        setOverallPercent(100);
        setDownloadedFiles(await countDownloadedFiles());
        setTotalFiles(await countTotalFiles());
        await updateDbHealth();
      } else if (isMounted.current) {
        setScreenState('idle');
        await updateDbHealth();
      }
    } catch (err) {
      console.error('DB status check error:', err);
    }
  }, []);

  const countDownloadedFiles = useCallback(async (): Promise<number> => {
    let count = 0;
    for (const file of CONFIG.dbDownload.files) {
      try {
        const localDir = databaseDownloadService.getLocalDir();
        const { FileSystem } = require('expo-file-system');
        const info = await FileSystem.getInfoAsync(localDir + file.name);
        if (info.exists) count++;
      } catch {
        // file doesn't exist
      }
    }
    return count;
  }, []);

  const countTotalFiles = useCallback(async (): Promise<number> => {
    return CONFIG.dbDownload.files.length;
  }, []);

  const updateDbHealth = useCallback(async () => {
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
        setDbHealth({
          totalFiles: total,
          downloadedFiles: downloaded,
          isReady,
          lastVerified: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    } catch (err) {
      console.error('DB health check error:', err);
    }
  }, []);

  // ============================================================================
  // DOWNLOAD CONTROL
  // ============================================================================

  const startDownload = useCallback(async () => {
    setScreenState('downloading');
    setErrorMessage(null);
    setOverallPercent(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setSpeed(0);
    setEta('--:--');
    setDownloadedFiles(0);
    setTotalFiles(CONFIG.dbDownload.files.length);
    setFileQueue([]);
    progressAnim.value = 0;
    Vibration.vibrate(100);

    try {
      const result = await databaseDownloadService.downloadDatabase((progress) => {
        if (!isMounted.current) return;

        setOverallPercent(progress.overallPercent);
        setDownloadedBytes(progress.bytesWritten);
        setTotalBytes(progress.totalBytes);
        setSpeed(progress.speed);
        setEta(formatTime(progress.eta));
        setDownloadedFiles(progress.downloadedFiles);
        setTotalFiles(progress.totalFiles);
        setFileQueue(
          progress.fileQueue.map((f) => ({
            name: f.name,
            progress: f.progress,
            bytes: f.bytes,
            total: f.total,
            speed: f.speed,
            status: f.status as FileQueueItem['status'],
          }))
        );
        progressAnim.value = progress.overallPercent / 100;
      });

      if (result.cancelled) {
        if (isMounted.current) {
          setScreenState('idle');
          Vibration.vibrate(200);
        }
        return;
      }

      if (!result.success) {
        if (isMounted.current) {
          setScreenState('error');
          setErrorMessage(result.error || 'Download failed');
          Vibration.vibrate(200);
        }
        return;
      }

      // Download successful - verify database
      if (isMounted.current) {
        const isReady = await databaseDownloadService.isDatabaseReady();
        if (isReady) {
          setScreenState('complete');
          setOverallPercent(100);
          await updateDbHealth();
          Vibration.vibrate(100);

          // Auto-navigate to Chat after short delay
          setTimeout(() => {
            if (isMounted.current) {
              navigation.replace('DirectChat');
            }
          }, 1500);
        } else {
          setScreenState('error');
          setErrorMessage('Database verification failed');
          Vibration.vibrate(200);
        }
      }
    } catch (err) {
      if (isMounted.current) {
        setScreenState('error');
        setErrorMessage(err instanceof Error ? err.message : 'Download failed');
        Vibration.vibrate(200);
      }
    }
  }, [navigation, updateDbHealth, progressAnim]);

  const pauseDownload = useCallback(() => {
    databaseDownloadService.pauseDownload();
    Vibration.vibrate(100);
  }, []);

  const resumeDownload = useCallback(() => {
    databaseDownloadService.resumeDownload();
    Vibration.vibrate(100);
  }, []);

  const cancelDownload = useCallback(() => {
    databaseDownloadService.cancelDownload();
    Vibration.vibrate(200);
    setScreenState('idle');
  }, []);

  const retryDownload = useCallback(() => {
    setErrorMessage(null);
    startDownload();
  }, [startDownload]);

  const retryFailedFiles = useCallback(() => {
    const failedFiles = fileQueue.filter((f) => f.status === 'failed');
    if (failedFiles.length === 0) return;
    startDownload();
  }, [fileQueue, startDownload]);

  // ============================================================================
  // STYLES
  // ============================================================================

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      paddingHorizontal: 20,
      paddingVertical: 20,
      paddingBottom: 100,
    },
    // Idle state styles
    idleContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: 500,
    },
    heroContainer: {
      alignItems: 'center',
      marginBottom: 32,
    },
    heroIcon: {
      fontSize: 56,
      marginBottom: 16,
      color: colors.primary,
    },
    heroTitle: {
      fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
      fontSize: 26,
      fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
      lineHeight: 1.2 * 26,
      letterSpacing: -0.5,
      textAlign: 'center' as const,
      color: colors.mainText,
      marginBottom: 12,
    },
    heroSubtitle: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 15,
      textAlign: 'center' as const,
      color: colors.secondaryText,
      marginBottom: 24,
    },
    dbInfoRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      width: '100%',
      maxWidth: 300,
      marginBottom: 32,
    },
    dbInfoItem: {
      alignItems: 'center' as const,
    },
    infoValue: {
      fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
      fontSize: 16,
      fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
      lineHeight: 1.6 * 16,
      color: colors.primary,
    },
    infoLabel: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.4 * 12,
      color: colors.secondaryText,
      marginTop: 4,
    },
    primaryButton: {
      width: '100%',
      maxWidth: 280,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      marginBottom: 24,
      backgroundColor: colors.primary,
    },
    buttonText: {
      fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
      fontSize: 16,
      fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
      lineHeight: 1.6 * 16,
      color: colors.onPrimary,
    },
    hintContainer: {
      alignItems: 'center' as const,
    },
    hintText: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 13,
      color: colors.secondaryText,
    },
    // Downloading state styles
    downloadingContainer: {
      flex: 1,
    },
    progressCard: {
      backgroundColor: colors.surfaceContainer,
      borderRadius: 20,
      padding: 24,
      marginBottom: 24,
    },
    progressStats: {
      alignItems: 'center' as const,
      marginTop: 16,
    },
    statsValue: {
      fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
      fontSize: 40,
      fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
      lineHeight: 1.0 * 40,
      letterSpacing: -0.5,
      color: colors.mainText,
    },
    statsLabel: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.secondaryText,
      marginTop: 4,
    },
    speedRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginTop: 20,
    },
    speedLabel: {
      fontFamily: TYPOGRAPHY.labelSmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.labelSmall.fontWeight as any,
      lineHeight: 1.4 * 12,
      color: colors.secondaryText,
    },
    speedValue: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.primary,
    },
    filesRow: {
      alignItems: 'center' as const,
      marginTop: 16,
    },
    filesLabel: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.secondaryText,
    },
    fileListContainer: {
      marginTop: 16,
      backgroundColor: colors.surfaceContainerHigh,
      borderRadius: 16,
      overflow: 'hidden' as const,
    },
    fileListHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: 16,
    },
    toggleButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 6,
    },
    toggleText: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 13,
      color: colors.primary,
    },
    fileListTitle: {
      fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
      lineHeight: 1.6 * 15,
      color: colors.mainText,
    },
    toggleSection: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 8,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    toggleSectionText: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.primary,
    },
    controlsContainer: {
      flexDirection: 'row' as const,
      gap: 12,
      marginTop: 24,
    },
    controlButton: {
      flex: 1,
      height: 52,
      borderRadius: 14,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    controlText: {
      fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
      lineHeight: 1.6 * 15,
    },
    errorBanner: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: colors.errorContainer,
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginTop: 16,
    },
    errorText: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.error,
    },
    // Complete state styles
    completeContainer: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      minHeight: 500,
    },
    successCard: {
      alignItems: 'center' as const,
      marginBottom: 32,
    },
    successIcon: {
      fontSize: 56,
      marginBottom: 16,
      color: colors.success,
    },
    successTitle: {
      fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
      fontSize: 26,
      fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
      lineHeight: 1.2 * 26,
      letterSpacing: -0.5,
      textAlign: 'center' as const,
      color: colors.mainText,
      marginBottom: 12,
    },
    successSubtitle: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 15,
      textAlign: 'center' as const,
      color: colors.secondaryText,
      marginBottom: 24,
    },
    dbHealthCard: {
      backgroundColor: colors.surfaceContainer,
      borderRadius: 16,
      padding: 20,
      width: '100%',
      maxWidth: 300,
      marginBottom: 24,
    },
    healthTitle: {
      fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
      lineHeight: 1.6 * 15,
      color: colors.mainText,
      marginBottom: 16,
    },
    healthRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginBottom: 12,
    },
    healthValue: {
      fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
      fontSize: 16,
      fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
      lineHeight: 1.6 * 16,
      color: colors.success,
    },
    healthLabel: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 13,
      color: colors.secondaryText,
    },
    navigatingText: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 13,
      color: colors.secondaryText,
    },
    // Error state styles
    errorContainer: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      minHeight: 500,
    },
    errorCard: {
      alignItems: 'center' as const,
      marginBottom: 24,
    },
    errorIcon: {
      fontSize: 48,
      marginBottom: 16,
      color: colors.error,
    },
    errorTitle: {
      fontFamily: TYPOGRAPHY.wordmark.fontFamily as any,
      fontSize: 24,
      fontWeight: TYPOGRAPHY.wordmark.fontWeight as any,
      lineHeight: 1.2 * 24,
      letterSpacing: -0.5,
      textAlign: 'center' as const,
      color: colors.mainText,
      marginBottom: 12,
    },
    errorSubtitle: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 15,
      textAlign: 'center' as const,
      color: colors.secondaryText,
      marginBottom: 24,
    },
    errorActions: {
      gap: 12,
    },
    errorButton: {
      width: 200,
      height: 52,
      borderRadius: 14,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      backgroundColor: colors.primary,
    },
    errorButtonText: {
      fontFamily: TYPOGRAPHY.labelLarge.fontFamily as any,
      fontSize: 16,
      fontWeight: TYPOGRAPHY.labelLarge.fontWeight as any,
      lineHeight: 1.6 * 16,
      color: colors.onPrimary,
    },
  });

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderIdle = () => (
    <View style={styles.idleContainer}>
      <View style={styles.heroContainer}>
        <Text style={styles.heroIcon}>📚</Text>
        <Text style={styles.heroTitle}>Islamic Knowledge Database</Text>
        <Text style={styles.heroSubtitle}>
          Download the complete Deen.ai knowledge corpus for offline access.
          Includes Quran, Hadith, Fiqh and scholarly references.
        </Text>
        <View style={styles.dbInfoRow}>
          <View style={styles.dbInfoItem}>
            <Text style={styles.infoValue}>{totalFiles} files</Text>
            <Text style={styles.infoLabel}>Total corpus files</Text>
          </View>
          <View style={styles.dbInfoItem}>
            <Text style={styles.infoValue}>~{formatBytes(totalBytes || 0)}</Text>
            <Text style={styles.infoLabel}>Download size</Text>
          </View>
          <View style={styles.dbInfoItem}>
            <Text style={styles.infoValue}>Offline</Text>
            <Text style={styles.infoLabel}>Available after download</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={startDownload}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Download Database</Text>
      </TouchableOpacity>

      <View style={styles.hintContainer}>
        <Text style={styles.hintText}>
          Database is required for Islamic knowledge search.
          Download once, use offline forever.
        </Text>
      </View>
    </View>
  );

  const renderDownloading = () => (
    <View style={styles.downloadingContainer}>
      <View style={styles.progressCard}>
        <DownloadProgressRing
          percent={overallPercent}
          size={160}
          strokeWidth={12}
          showPercent
        />
        <View style={styles.progressStats}>
          <Text style={styles.statsValue}>{overallPercent.toFixed(0)}%</Text>
          <Text style={styles.statsLabel}>Overall Progress</Text>
        </View>
        <View style={styles.speedRow}>
          <Text style={styles.speedLabel}>Speed</Text>
          <Text style={styles.speedValue}>{formatSpeed(speed)}</Text>
          <Text style={styles.speedLabel}>ETA</Text>
          <Text style={styles.speedValue}>{eta}</Text>
        </View>
        <View style={styles.filesRow}>
          <Text style={styles.filesLabel}>{downloadedFiles} / {totalFiles} files</Text>
        </View>
      </View>

      {filesExpanded && (
        <View style={styles.fileListContainer}>
          <View style={styles.fileListHeader}>
            <TouchableOpacity
              style={styles.toggleButton}
              onPress={() => setFilesExpanded(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.toggleText}>◀ Collapse</Text>
            </TouchableOpacity>
            <Text style={styles.fileListTitle}>File Activity</Text>
          </View>
          {fileQueue.map((file) => (
            <FileItem
              key={file.name}
              name={file.name}
              progress={file.progress}
              bytes={file.bytes}
              total={file.total}
              speed={file.speed}
              status={file.status}
              onRetry={retryDownload}
              size="large"
            />
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[styles.toggleSection, { borderColor: colors.border }]}
        onPress={() => setFilesExpanded(!filesExpanded)}
        activeOpacity={0.8}
      >
        <Text style={styles.toggleSectionText}>
          {filesExpanded ? '◀ Hide file details' : '▶ Show file details'}
        </Text>
      </TouchableOpacity>

      <View style={styles.controlsContainer}>
        {screenState === 'downloading' && (
          <>
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: colors.surfaceContainerHigh }]}
              onPress={pauseDownload}
              activeOpacity={0.8}
            >
              <Text style={[styles.controlText, { color: colors.mainText }]}>⏸ Pause</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: colors.errorContainer }]}
              onPress={cancelDownload}
              activeOpacity={0.8}
            >
              <Text style={[styles.controlText, { color: colors.error }]}>❌ Cancel</Text>
            </TouchableOpacity>
          </>
        )}
        {screenState === 'error' && (
          <>
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: colors.primary }]}
              onPress={retryDownload}
              activeOpacity={0.8}
            >
              <Text style={[styles.controlText, { color: colors.onPrimary }]}>🔄 Retry Download</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: colors.surfaceContainerHigh }]}
              onPress={retryFailedFiles}
              activeOpacity={0.8}
            >
              <Text style={[styles.controlText, { color: colors.mainText }]}>⚡ Retry Failed Files</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {errorMessage && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠ {errorMessage}</Text>
        </View>
      )}
    </View>
  );

  const renderComplete = () => (
    <View style={styles.completeContainer}>
      <View style={styles.successCard}>
        <Text style={styles.successIcon}>✓</Text>
        <Text style={styles.successTitle}>Database Ready</Text>
        <Text style={styles.successSubtitle}>
          Islamic knowledge corpus downloaded and verified.
          You can now access Deen.ai offline.
        </Text>
        <View style={styles.dbHealthCard}>
          <Text style={styles.healthTitle}>Database Health</Text>
          <View style={styles.healthRow}>
            <Text style={styles.healthValue}>{dbHealth?.downloadedFiles} / {dbHealth?.totalFiles}</Text>
            <Text style={styles.healthLabel}>Files verified</Text>
          </View>
          <View style={styles.healthRow}>
            <Text style={styles.healthValue}>Ready</Text>
            <Text style={styles.healthLabel}>For offline search</Text>
          </View>
          {dbHealth?.lastVerified && (
            <View style={styles.healthRow}>
              <Text style={styles.healthValue}>{dbHealth.lastVerified}</Text>
              <Text style={styles.healthLabel}>Last verified</Text>
            </View>
          )}
        </View>
      </View>
      <Text style={styles.navigatingText}>Opening chat in a moment…</Text>
    </View>
  );

  const renderError = () => (
    <View style={styles.errorContainer}>
      <View style={styles.errorCard}>
        <Text style={styles.errorIcon}>⚠</Text>
        <Text style={styles.errorTitle}>Download Failed</Text>
        <Text style={styles.errorSubtitle}>
          {errorMessage || 'Unable to download database files.'}
        </Text>
      </View>
      <View style={styles.errorActions}>
        <TouchableOpacity
          style={styles.errorButton}
          onPress={retryDownload}
          activeOpacity={0.8}
        >
          <Text style={styles.errorButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  const content = screenState === 'idle' ? renderIdle() :
    screenState === 'downloading' ? renderDownloading() :
    screenState === 'complete' ? renderComplete() :
    renderError();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={Platform.OS === 'android'}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {content}
      </ScrollView>
    </SafeAreaView>
  );
}
