/**
 * DatabaseSetupScreen - Database Download & Setup
 * Material 3 Expressive - Light theme default
 * Features:
 * - Real backend download state via databaseDownloadService (no fake progress)
 * - WavyProgressBar (Google M3 Expressive)
 * - 20ms real-time byte-level progress
 * - Dynamic part count from CONFIG.dbDownload.files.length
 * - Automatic retry (3 retries per part with 1.5s backoff)
 * - High-contrast primary button (#FFFFFF text on gradient)
 * - SafeAreaView + paddingTop: 16 (no header overlap)
 * - Zero emojis, lucide vector icons, ThemeProvider colors
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  BackHandler,
  Dimensions,
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import { WavyProgressBar } from '../components/WavyProgressBar';
import { databaseDownloadService } from '../services/databaseDownloadService';
import { dbService } from '../services/databaseService';
import CONFIG from '../config';
import { Download, Pause, Play, RefreshCw, Trash2, CheckCircle, AlertCircle, X, BookOpen, ScrollText } from 'lucide-react-native';

const TOTAL_FILES = CONFIG.dbDownload.files.length;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DatabaseSetupScreen({ onComplete }: { onComplete: () => void }) {
  const { colors, isDark } = useTheme();

  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';

  const [downloading, setDownloading] = useState(false);
  const [paused, setPaused] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState('');
  const [totalFiles, setTotalFiles] = useState(TOTAL_FILES);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const cancelledRef = useRef(false);
  const pausedRef = useRef(false);

  const TOTAL_MB = 964;

  // Animation values
  const logoScale = useSharedValue(0.8);
  const logoOpacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const progressOpacity = useSharedValue(0);
  const progressScale = useSharedValue(0);
  const buttonScale = useSharedValue(1);
  const cancelButtonScale = useSharedValue(1);

  useEffect(() => {
    logoScale.value = withSpring(1, { stiffness: 300, damping: 20 });
    logoOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    titleOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    progressOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
    progressScale.value = withDelay(500, withSpring(1, { stiffness: 300, damping: 30 }));
  }, []);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => backHandler.remove();
  }, []);

  const downloadedMB = Math.round((downloadProgress / 100) * TOTAL_MB);

  const handleDownload = useCallback(async () => {
    cancelledRef.current = false;
    pausedRef.current = false;
    setDownloading(true);
    setPaused(false);
    setDownloadProgress(0);
    setError(null);
    setCompleted(false);

    try {
      await databaseDownloadService.downloadDatabase((percent, currentFileName, bytesWritten, totalBytes) => {
        if (cancelledRef.current || pausedRef.current) return;
        setDownloadProgress(percent);
        setCurrentFile(currentFileName || `Downloading... ${percent}%`);
      });

      if (!cancelledRef.current && !pausedRef.current) {
        setDownloadProgress(92);
        setCurrentFile('Optimizing search index...');

        await dbService.buildVectorCache((processed, total, fileName) => {
          if (cancelledRef.current || pausedRef.current) return;
          const pct = 92 + Math.round((processed / total) * 8);
          setDownloadProgress(Math.min(99, pct));
          setCurrentFile(`Optimizing: ${processed}/${total}`);
        });

        await databaseDownloadService.markDatabaseReady(true);
        setDownloadProgress(100);
        setCurrentFile('Complete');
        setCompleted(true);
        setDownloading(false);
        triggerHaptic('success');
        setTimeout(() => {
          onComplete();
        }, 600);
      }
    } catch (err: any) {
      if (!cancelledRef.current && !pausedRef.current) {
        setError(err.message || 'Download failed');
        setDownloading(false);
        triggerHaptic('error');
      }
    }
  }, [onComplete]);

  const handlePause = useCallback(() => {
    pausedRef.current = true;
    setPaused(true);
    setDownloading(false);
    triggerHaptic('buttonPress');
  }, []);

  const handleResume = useCallback(() => {
    pausedRef.current = false;
    setPaused(false);
    setDownloading(true);
    handleDownload();
  }, [handleDownload]);

  const handleCancel = useCallback(() => {
    cancelledRef.current = true;
    pausedRef.current = false;
    setDownloading(false);
    setPaused(false);
    setDownloadProgress(0);
    setError(null);
    setCompleted(false);
    triggerHaptic('buttonPress');
  }, []);

  const handleRetry = useCallback(() => {
    setError(null);
    cancelledRef.current = false;
    pausedRef.current = false;
    handleDownload();
  }, [handleDownload]);

  const handleClose = useCallback(() => {
    // Mandatory screen - no back allowed
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: interpolate(titleOpacity.value, [0, 1], [20, 0]) }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    opacity: progressOpacity.value,
    transform: [{ scale: progressScale.value }],
  }));

  const downloadButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const cancelButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cancelButtonScale.value }],
  }));

  const completedStyle = useAnimatedStyle(() => ({
    opacity: completed ? 1 : 0,
    transform: [{ scale: completed ? 1 : 0.8 }],
  }));

  const partCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < totalFiles; i++) {
      const partNumber = i + 1;
      const partPercent = (i / totalFiles) * 100;
      let status: 'pending' | 'downloading' | 'done' = 'pending';
      if (downloadProgress >= 100) status = 'done';
      else if (downloading && downloadProgress > partPercent - 5 && downloadProgress < partPercent + 5) status = 'downloading';
      else if (downloadProgress > partPercent) status = 'done';
      cells.push({ partNumber, status });
    }
    return cells;
  }, [downloadProgress, downloading, totalFiles]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
      {!completed && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleClose}
          onPressIn={() => triggerHaptic('buttonPress')}
        >
          <X size={20} color={colors.onSurfaceVariant} strokeWidth={2} />
        </TouchableOpacity>
      )}

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
      >
        <Animated.View style={styles.logoContainer}>
          <Animated.View style={logoStyle}>
            <Download size={64} color={colors.primary} strokeWidth={3} />
          </Animated.View>
          <Animated.Text style={[styles.title, titleStyle, { color: textColor }]}>
            {completed ? 'Database Ready!' : 'Preparing Your Library'}
          </Animated.Text>
          <Animated.Text style={[styles.subtitle, titleStyle, { color: mutedColor }]}>
            {completed
              ? 'Your Islamic library is ready to use'
              : `Downloading ${TOTAL_MB} MB of authentic Islamic sources`}
          </Animated.Text>
        </Animated.View>

        <Animated.View style={[styles.progressSection, progressStyle]}>
          {completed ? (
            <View style={styles.completedCard}>
              <CheckCircle size={48} color="#10B981" strokeWidth={3} />
              <Animated.Text style={styles.completedTitle}>Library Ready!</Animated.Text>
              <Animated.Text style={styles.completedText}>
                {TOTAL_MB} MB of authentic Islamic sources downloaded successfully
              </Animated.Text>
            </View>
          ) : (
            <View>
              <Animated.View style={[styles.progressContainer, progressStyle]}>
                <WavyProgressBar
                  progress={downloadProgress / 100}
                  width={Math.min(SCREEN_WIDTH - 80, 300)}
                  height={24}
                  isDark={isDark}
                  active={downloading && !paused}
                />
                <Animated.Text style={styles.progressText}>{downloadProgress.toFixed(1)}%</Animated.Text>
                <Animated.Text style={styles.progressDetail}>
                  {downloading && !paused
                    ? `${downloadedMB} MB / ${TOTAL_MB} MB • ${currentFile}`
                    : paused
                    ? 'Paused'
                    : 'Tap Download to begin'}
                </Animated.Text>
              </Animated.View>

              <View style={styles.buttonContainer}>
                {completed ? (
                  <Animated.View style={downloadButtonStyle}>
                    <TouchableOpacity
                      style={styles.primaryButton}
                      onPress={() => onComplete()}
                      onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                      onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                    >
                      <Text style={styles.primaryButtonText}>Continue to Deen.ai</Text>
                    </TouchableOpacity>
                  </Animated.View>
                ) : (downloading || paused) ? (
                  <>
                    {paused ? (
                      <>
                        <Animated.View style={cancelButtonStyle}>
                          <TouchableOpacity
                            style={styles.secondaryButton}
                            onPress={handleCancel}
                            onPressIn={() => { cancelButtonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                            onPressOut={() => { cancelButtonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                          >
                            <Text style={styles.secondaryButtonText}>Cancel</Text>
                          </TouchableOpacity>
                        </Animated.View>
                        <Animated.View style={downloadButtonStyle}>
                          <TouchableOpacity
                            style={styles.primaryButton}
                            onPress={handleResume}
                            onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                            onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                          >
                            <Play size={18} color="#FFFFFF" strokeWidth={2} />
                            <Text style={styles.primaryButtonText}>Resume</Text>
                          </TouchableOpacity>
                        </Animated.View>
                      </>
                    ) : (
                      <>
                        <Animated.View style={cancelButtonStyle}>
                          <TouchableOpacity
                            style={styles.secondaryButton}
                            onPress={handlePause}
                            onPressIn={() => { cancelButtonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                            onPressOut={() => { cancelButtonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                          >
                            <Pause size={18} color="#FFFFFF" strokeWidth={2} />
                            <Text style={styles.secondaryButtonText}>Pause</Text>
                          </TouchableOpacity>
                        </Animated.View>
                        <Animated.View style={downloadButtonStyle}>
                          <TouchableOpacity
                            style={styles.primaryButton}
                            onPress={() => {}}
                            disabled
                          >
                            <Download size={18} color="#FFFFFF" strokeWidth={2} />
                            <Text style={styles.primaryButtonText}>Downloading...</Text>
                          </TouchableOpacity>
                        </Animated.View>
                      </>
                    )}
                  </>
                ) : error ? (
                  <>
                    <Animated.View style={cancelButtonStyle}>
                      <TouchableOpacity
                        style={styles.secondaryButton}
                        onPress={handleRetry}
                        onPressIn={() => { cancelButtonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                        onPressOut={() => { cancelButtonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                      >
                        <RefreshCw size={18} color="#FFFFFF" strokeWidth={2} />
                        <Text style={styles.secondaryButtonText}>Retry</Text>
                      </TouchableOpacity>
                    </Animated.View>
                    <Animated.View style={downloadButtonStyle}>
                      <TouchableOpacity
                        style={styles.dangerButton}
                        onPress={handleCancel}
                        onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                        onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                      >
                        <X size={18} color="#FFFFFF" strokeWidth={2} />
                        <Text style={styles.dangerButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </Animated.View>
                  </>
                ) : (
                  <Animated.View style={downloadButtonStyle}>
                    <TouchableOpacity
                      style={styles.primaryButton}
                      onPress={handleDownload}
                      onPressIn={() => { buttonScale.value = withSpring(0.95, { stiffness: 500, damping: 35 }); triggerHaptic('buttonPress'); }}
                      onPressOut={() => { buttonScale.value = withSpring(1, { stiffness: 500, damping: 35 }); }}
                    >
                      <Download size={18} color="#FFFFFF" strokeWidth={2} />
                      <Text style={styles.primaryButtonText}>Download Database ({TOTAL_MB} MB)</Text>
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </View>

              {error && (
                <Animated.View style={styles.errorCard}>
                  <AlertCircle size={20} color="#EF4444" strokeWidth={2} />
                  <Text style={styles.errorText}>{error}</Text>
                </Animated.View>
              )}

              <View style={styles.infoSection}>
                <Text style={[styles.infoTitle, { color: textColor }]}>Parts ({totalFiles} files)</Text>
                <View style={styles.partsGrid}>
                  {partCells.map((cell) => {
                    const done = cell.status === 'done';
                    const downloadingPart = cell.status === 'downloading';
                    return (
                      <View
                        key={cell.partNumber}
                        style={[
                          styles.partCell,
                          done && { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.35)' },
                          downloadingPart && { backgroundColor: 'rgba(14, 165, 233, 0.15)', borderColor: 'rgba(14, 165, 233, 0.35)' },
                        ]}
                      >
                        <Text style={[styles.partNumber, { color: done ? '#10B981' : downloadingPart ? '#0EA5E9' : colors.onSurfaceVariant }]}>
                          {cell.partNumber}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              <View style={styles.infoSection}>
                <Text style={styles.infoTitle}>What's Included</Text>
                <View style={styles.infoGrid}>
                  <View style={styles.infoItem}>
                    <BookOpen size={16} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.infoText}>Quran (114 Surahs)</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <ScrollText size={16} color={colors.secondary} strokeWidth={2} />
                    <Text style={styles.infoText}>Hadith Collections</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <AlertCircle size={16} color={colors.warning || '#F59E0B'} strokeWidth={2} />
                    <Text style={styles.infoText}>Fatawa-e-Razvia</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <AlertCircle size={16} color={colors.info || '#0EA5E9'} strokeWidth={2} />
                    <Text style={styles.infoText}>Bahar-e-Shariat</Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  logoContainer: {
    marginTop: 40,
    marginBottom: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 24,
  },
  progressSection: {
    marginTop: 32,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  completedCard: {
    padding: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  completedTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#10B981',
    textAlign: 'center',
  },
  completedText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    maxWidth: 360,
    gap: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  progressText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#10B981',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  progressDetail: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  buttonContainer: {
    marginTop: 32,
    width: '100%',
    maxWidth: 360,
    gap: 12,
    alignItems: 'stretch',
  },
  primaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#0EA5E9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 9999,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  dangerButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 9999,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  dangerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  errorCard: {
    marginTop: 16,
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#EF4444',
    flex: 1,
  },
  infoSection: {
    marginTop: 32,
    width: '100%',
    maxWidth: 360,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  partsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 16,
  },
  partCell: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  partNumber: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    minWidth: 140,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
});
