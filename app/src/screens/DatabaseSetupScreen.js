/**
 * DatabaseSetupScreen — Flagship Edition
 * 
 * Spec:
 * - Connect to real backend 964 MB / 21-part download state (no fake progress)
 * - Gradient progress bar + percentage + X / 964 MB
 * - 7x3 grid (21 parts) showing completed vs pending parts
 * - Error / retry states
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
import { BlurView } from 'expo-blur';
import { Database, CheckCircle, AlertCircle } from 'lucide-react-native';
import { ArrowLeft, Download } from 'lucide-react-native';
import { useTheme, triggerHaptic, useThemedStyles } from '../theme/ThemeProvider';
import { PremiumButton } from '../components/ui';
import { databaseDownloadService } from '../services/databaseDownloadService';
import AnimatedR, {
  useSharedValue,
  withTiming,
  withRepeat,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function DatabaseSetupScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useThemedStyles((c) => ({
    container: { flex: 1, backgroundColor: c.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: STATUS_BAR_HEIGHT + 8,
      paddingBottom: 12,
      backgroundColor: c.surfaceElevated,
      borderBottomWidth: 1,
      borderBottomColor: c.outline,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: c.onSurface,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 100,
      alignItems: 'center',
    },
    iconContainer: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: 'rgba(56, 189, 248, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(56, 189, 248, 0.30)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
    },
    title: {
      fontSize: 24,
      fontWeight: '800',
      color: c.onSurface,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 14,
      color: c.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 32,
    },
    progressSection: {
      width: '100%',
      marginBottom: 20,
    },
    progressLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: c.onSurfaceVariant,
      marginBottom: 8,
    },
    progressRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    progressPercent: {
      fontSize: 30,
      fontWeight: '800',
      color: c.primary,
    },
    progressSize: {
      fontSize: 13,
      color: c.onSurfaceVariant,
      fontFamily: 'monospace',
    },
    waveTrack: {
      width: '100%',
      height: 8,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.08)',
      overflow: 'hidden',
      marginTop: 8,
    },
    waveFill: {
      height: '100%',
      borderRadius: 4,
    },
    waveLine: {
      position: 'absolute',
      top: 0,
      height: '100%',
      width: '60%',
      borderRadius: 4,
      backgroundColor:
        'linear-gradient(to right, transparent, rgba(255,255,255,0.6), transparent)',
    },
    statusCard: {
      width: '100%',
      padding: 16,
      borderRadius: 20,
      borderWidth: 1,
      alignItems: 'center',
      marginBottom: 24,
    },
    statusReady: {
      backgroundColor: 'rgba(16, 185, 129, 0.10)',
      borderColor: 'rgba(16, 185, 129, 0.30)',
    },
    statusError: {
      backgroundColor: 'rgba(239, 68, 68, 0.10)',
      borderColor: 'rgba(239, 68, 68, 0.30)',
    },
    statusMissing: {
      backgroundColor: 'rgba(245, 158, 11, 0.10)',
      borderColor: 'rgba(245, 158, 11, 0.30)',
    },
    statusText: {
      fontSize: 14,
      fontWeight: '600',
      marginTop: 8,
    },
    partsGrid: {
      width: '100%',
      marginBottom: 24,
    },
    partsLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: c.onSurfaceVariant,
      marginBottom: 10,
    },
    partsGridWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
    },
    partCell: {
      width: 34,
      height: 34,
      borderRadius: 8,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    partCellDone: {
      backgroundColor: 'rgba(16, 185, 129, 0.15)',
      borderColor: 'rgba(16, 185, 129, 0.40)',
    },
    partCellPending: {
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderColor: 'rgba(255,255,255,0.10)',
    },
    partText: {
      fontSize: 11,
      fontWeight: '700',
      fontFamily: 'monospace',
    },
    partTextDone: {
      color: '#10B981',
    },
    partTextPending: {
      color: c.onSurfaceVariant,
    },
    downloadButton: {
      width: '100%',
      marginBottom: 16,
    },
    retryButton: {
      width: '100%',
    },
  }));

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('checking'); // checking, ready, missing, downloading, error
  const [error, setError] = useState(null);

  const TOTAL_MB = 964;
  const TOTAL_PARTS = 21;

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = useCallback(async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    if (ready) {
      setStatus('ready');
      setProgress(100);
    } else {
      setStatus('missing');
      const p = await databaseDownloadService.getProgress();
      setProgress(p);
    }
  }, []);

  const startDownload = useCallback(async () => {
    setStatus('downloading');
    setError(null);
    setProgress(0);
    try {
      await databaseDownloadService.downloadDatabase((percent) => {
        setProgress(percent);
      });
      setStatus('ready');
      setProgress(100);
      triggerHaptic('success');
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Download failed');
      triggerHaptic('error');
    }
  }, []);

  const retryDownload = useCallback(() => {
    startDownload();
  }, [startDownload]);

  const goBack = () => {
    navigation.goBack();
  };

  const doneParts = Math.floor((progress / 100) * TOTAL_PARTS);
  const downloadedMB = Math.round((progress / 100) * TOTAL_MB);
  const isDownloading = status === 'downloading';

  // Wave offset for animated Google-style wave progress bar
  const waveOffset = useSharedValue(0);

  useEffect(() => {
    if (isDownloading) {
      waveOffset.value = withRepeat(
        withTiming(1, { duration: 2000 }),
        -1,
        true
      );
    } else {
      waveOffset.value = 0;
    }
  }, [isDownloading]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />

      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} activeOpacity={0.8}>
          <View style={styles.iconButton}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={2} />
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Database Setup</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <Database size={32} color={colors.primary} strokeWidth={2} />
        </View>

        <Text style={styles.title}>
          {status === 'ready' ? 'Knowledge Base Ready' : 'Islamic Knowledge Base'}
        </Text>
        <Text style={styles.subtitle}>
          {status === 'ready'
            ? 'Corpus downloaded and verified. You can now ask questions offline.'
            : 'Download ~964 MB of embedding data for offline semantic search.'}
        </Text>

        {/* Progress */}
        <View style={styles.progressSection}>
          <Text style={styles.progressLabel}>
            {isDownloading ? 'Downloading…' : status === 'ready' ? 'Verified' : 'Not downloaded'}
          </Text>
          <View style={styles.progressRow}>
            <Animated.Text style={styles.progressPercent}>{progress}%</Animated.Text>
            <Text style={styles.progressSize}>
              {downloadedMB} / {TOTAL_MB} MB
            </Text>
          </View>
          {/* Google-style wave progress bar */}
          <View style={styles.waveTrack}>
            {/* Progress fill (actual %) */}
            <Animated.View
              style={[
                styles.waveFill,
                { width: `${progress}%`, backgroundColor: colors.primary },
              ]}
            />
            {/* Animated wave line moving across progress */}
            <Animated.View
              style={[
                styles.waveLine,
                {
                  left: interpolate(waveOffset.value, {
                    inputRange: [0, 1],
                    outputRange: [`-${SCREEN_WIDTH * 0.8}%`, `${SCREEN_WIDTH * 0.8}%`],
                    extrapolate: Extrapolate.CLAMP,
                  }),
                },
              ]}
            />
          </View>
        </View>

        {/* Status */}
        {status === 'ready' && (
          <View style={[styles.statusCard, styles.statusReady]}>
            <CheckCircle size={32} color="#10B981" strokeWidth={2} />
            <Text style={[styles.statusText, { color: '#10B981' }]}>
              Database ready for use
            </Text>
          </View>
        )}
        {status === 'error' && (
          <View style={[styles.statusCard, styles.statusError]}>
            <AlertCircle size={32} color="#EF4444" strokeWidth={2} />
            <Text style={[styles.statusText, { color: '#EF4444' }]}>
              {error}
            </Text>
          </View>
        )}
        {status === 'missing' && (
          <View style={[styles.statusCard, styles.statusMissing]}>
            <Download size={32} color="#F59E0B" strokeWidth={2} />
            <Text style={[styles.statusText, { color: '#F59E0B' }]}>
              Knowledge base not downloaded
            </Text>
          </View>
        )}

        {/* Parts Grid */}
        <View style={styles.partsGrid}>
          <Text style={styles.partsLabel}>
            {TOTAL_PARTS} Embedding Parts
          </Text>
          <View style={styles.partsGridWrap}>
            {Array.from({ length: TOTAL_PARTS }, (_, i) => {
              const done = i + 1 <= doneParts;
              return (
                <View
                  key={i}
                  style={[
                    styles.partCell,
                    done ? styles.partCellDone : styles.partCellPending,
                  ]}
                >
                  <Text style={[styles.partText, done ? styles.partTextDone : styles.partTextPending]}>
                    {String(i + 1).padStart(2, '0')}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Actions */}
        {status === 'missing' && (
          <PremiumButton
            title="Download Database"
            onPress={startDownload}
            fullWidth
            style={styles.downloadButton}
          />
        )}
        {status === 'error' && (
          <PremiumButton
            title="Retry Download"
            variant="outlined"
            onPress={retryDownload}
            fullWidth
            style={styles.retryButton}
          />
        )}
        {isDownloading && (
          <View style={{ width: '100%', alignItems: 'center', marginTop: 16 }}>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              {TOTAL_PARTS} parts • ~{TOTAL_MB} MB total
            </Text>
          </View>
        )}
        {status === 'ready' && (
          <PremiumButton
            title="Continue"
            variant="outlined"
            onPress={goBack}
            fullWidth
            style={styles.downloadButton}
          />
        )}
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
