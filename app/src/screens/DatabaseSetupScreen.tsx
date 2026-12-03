/**
 * DatabaseSetupScreen - Database Download & Setup
 * 
 * Material 3 Expressive with:
 * - Progress indicator with wavy animation
 * - Cancel/Retry functionality
 * - Spring animations
 * - Auto-navigation on completion
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, BackHandler, Dimensions, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import { databaseDownloadService } from '../services/databaseDownloadService';
import CONFIG from '../config';

export default function DatabaseSetupScreen({ onComplete }: { onComplete: () => void }) {
  const { colors, tokens, isDark } = useTheme();
  
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState('');
  const [downloadedFiles, setDownloadedFiles] = useState(0);
  const [totalFiles, setTotalFiles] = useState(22); // 21 parts + full_corpus
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const cancelledRef = useRef(false);
  
  // Animation values
  const logoScale = useSharedValue(0.8);
  const logoOpacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const progressOpacity = useSharedValue(0);
  const progressScale = useSharedValue(0);
  const progressShared = useSharedValue(0);
  const waveOffset = useSharedValue(0);
  const buttonScale = useSharedValue(1);
  const cancelButtonScale = useSharedValue(1);

  useEffect(() => {
    // Entrance animations
    logoScale.value = withSpring(1, { stiffness: 300, damping: 20 });
    logoOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    
    titleOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    
    progressOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
    progressScale.value = withDelay(500, withSpring(1, { stiffness: 300, damping: 30 }));
    
    // Wave animation for progress bar
    waveOffset.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  // Handle back button on Android - block during mandatory setup
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      return true; // Always block - database download is mandatory
    });
    return () => backHandler.remove();
  }, []);

  const handleDownload = useCallback(async () => {
    cancelledRef.current = false;
    setDownloading(true);
    setDownloadProgress(0);
    progressShared.value = 0;
    setDownloadedFiles(0);
    setError(null);
    
    try {
    await databaseDownloadService.downloadDatabase((percent, currentFileName) => {
        if (cancelledRef.current) return;
        setDownloadProgress(percent);
        progressShared.value = withTiming(percent, { duration: 250 });
        setDownloadedFiles(Math.round((percent / 100) * CONFIG.dbDownload.files.length));
      setCurrentFile(currentFileName || `Downloading... ${percent}%`);
      });
      
      if (!cancelledRef.current) {
        setCompleted(true);
        setDownloading(false);
        setDownloadProgress(100);
        progressShared.value = withTiming(100, { duration: 250 });
        triggerHaptic('success');
        
        // Auto-navigate after delay
        setTimeout(() => {
          onComplete();
        }, 1500);
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        setError(err.message || 'Download failed');
        setDownloading(false);
        triggerHaptic('error');
      }
    }
  }, [onComplete]);

  const handleCancel = useCallback(() => {
    cancelledRef.current = true;
    setDownloading(false);
    setDownloadProgress(0);
    progressShared.value = 0;
    setDownloadedFiles(0);
    triggerHaptic('buttonPress');
  }, []);

  const handleRetry = useCallback(() => {
    setError(null);
    handleDownload();
  }, [handleDownload]);

  const handleClose = useCallback(() => {
    // Mandatory screen - no back allowed
  }, []);

  // Animated styles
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

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progressShared.value}%`,
  }));

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(waveOffset.value, [0, 1], [-360, 360]) }],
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

  return (
    <View style={styles.container}>
      {/* Back Button */}
      {!completed && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleClose}
          onPressIn={() => triggerHaptic('buttonPress')}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <Animated.View style={styles.logoContainer}>
          <Animated.View style={logoStyle}>
            <Text style={styles.logo}>🌙</Text>
          </Animated.View>
          
          <Animated.Text style={[styles.title, titleStyle]}>
            {completed ? 'Database Ready!' : 'Preparing Your Library'}
          </Animated.Text>
          
          <Animated.Text style={[styles.subtitle, titleStyle]}>
            {completed 
              ? 'Your Islamic library is ready to use' 
              : 'Downloading 1.9 GB of authentic Islamic sources'}
          </Animated.Text>
        </Animated.View>

        {/* Progress Section */}
        <Animated.View style={[styles.progressSection, progressStyle]}>
          {completed ? (
            <View style={styles.completedCard}>
              <Animated.Text style={styles.completedIcon}>✅</Animated.Text>
              <Animated.Text style={styles.completedTitle}>Library Ready!</Animated.Text>
              <Animated.Text style={styles.completedText}>
                1.9 GB of authentic Islamic sources downloaded successfully
              </Animated.Text>
            </View>
          ) : (
            <View>
              {/* Progress Bar */}
              <Animated.View style={[styles.progressContainer, progressStyle]}>
                <View style={styles.progressTrack}>
                  <Animated.View style={[styles.progressBar, progressBarStyle]} />
                  {/* Wavy overlay for expressive progress */}
                  <Animated.View style={[styles.waveOverlay, waveStyle]} />
                </View>
                
                <Animated.Text style={styles.progressText}>
                  {downloadProgress}%
                </Animated.Text>
                
                <Animated.Text style={styles.progressDetail}>
                  {downloading 
                    ? `${downloadedFiles} of ${CONFIG.dbDownload.files.length} files • ${currentFile}`
                    : 'Tap Download to begin'}
                </Animated.Text>
              </Animated.View>
            </View>
          )}

          {/* Buttons */}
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
            ) : downloading ? (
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
                    onPress={() => {}}
                    disabled
                  >
                    <Text style={styles.primaryButtonText}>Downloading...</Text>
                  </TouchableOpacity>
                </Animated.View>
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
                  <Text style={styles.primaryButtonText}>Download Database (1.9 GB)</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>

          {/* Error Message */}
          {error && (
            <Animated.View style={styles.errorCard}>
              <Text style={styles.errorIcon}>⚠️</Text>
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          )}

          {/* Info */}
          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>What's Included</Text>
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>📖</Text>
                <Text style={styles.infoText}>Quran (114 Surahs)</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>📜</Text>
                <Text style={styles.infoText}>Hadith Collections</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>⚖️</Text>
                <Text style={styles.infoText}>Fatawa-e-Razvia</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>📖</Text>
                <Text style={styles.infoText}>Bahar-e-Shariat</Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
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
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  backIcon: {
    fontSize: 22,
    color: '#F8FAFC',
  },
  logoContainer: {
    marginTop: 40,
    marginBottom: 32,
    alignItems: 'center',
  },
  logo: {
    fontSize: 80,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
    textAlign: 'center',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#94A3B8',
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
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    alignItems: 'center',
    gap: 12,
  },
  completedIcon: {
    fontSize: 48,
  },
  completedTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#22C55E',
    textAlign: 'center',
  },
  completedText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    maxWidth: 360,
    gap: 16,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    position: 'relative',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  waveOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 185, 129, 0.3)',
    opacity: 0.5,
  },
  progressText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#10B981',
    textAlign: 'center',
  },
  progressDetail: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: 32,
    width: '100%',
    maxWidth: 360,
    gap: 12,
  },
  primaryButton: {
    paddingVertical: 16,
    borderRadius: 9999,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  dangerButton: {
    paddingVertical: 16,
    borderRadius: 9999,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  errorIcon: {
    fontSize: 20,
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
    color: '#F8FAFC',
    marginBottom: 16,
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
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    minWidth: 140,
  },
  infoIcon: {
    fontSize: 18,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#F8FAFC',
  },
});

