/**
 * Deen.ai - File Item Component
 * Material 3 Expressive design
 * Individual download file row with progress and status
 */

import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

interface FileItemProps {
  name: string;
  progress: number;
  bytes: number;
  total: number;
  speed: number;
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'paused';
  onRetry: () => void;
  size?: 'small' | 'large';
}

export function FileItem({ name, progress, bytes, total, speed, status, onRetry, size = 'small' }: FileItemProps) {
  const { colors } = useTheme();

  const progressAnim = useSharedValue(progress / 100);

  // Animate progress bar whenever progress changes
  useEffect(() => {
    progressAnim.value = withSpring(progress / 100, {
      damping: 18,
      stiffness: 180,
      mass: 1,
    });
  }, [progress]);

  const ringStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value * 100}%`,
    backgroundColor: status === 'completed' ? colors.success : colors.primary,
  }));

  const statusColor = status === 'completed' ? colors.success :
    status === 'failed' ? colors.error :
    status === 'downloading' ? colors.primary :
    colors.border;

  const statusText = status === 'completed' ? 'Completed' :
    status === 'failed' ? 'Failed' :
    status === 'downloading' ? 'Downloading' :
    status === 'paused' ? 'Paused' :
    'Pending';

  const isLarge = size === 'large';

  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: 16,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: 'transparent',
      paddingVertical: 10,
    },
    iconContainer: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceContainerHigh,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    icon: {
      fontSize: 16,
      textAlign: 'center',
      lineHeight: 20,
    },
    fileInfo: {
      flex: 1,
    },
    fileName: {
      fontFamily: TYPOGRAPHY.bodyMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.bodyMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.mainText,
      marginBottom: 4,
    },
    progressBarContainer: {
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      overflow: 'hidden',
      marginBottom: 4,
    },
    progressBarFill: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: '#7778F7',
    },
    fileMeta: {
      flexDirection: 'row',
      gap: 6,
    },
    metaText: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 12,
      color: colors.secondaryText,
    },
    statusText: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 12,
    },
    retryButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    retryText: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 12,
    },
  });

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function formatSpeed(bytesPerSec: number): string {
    if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} B/s`;
    if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
  }

  return (
    <View style={[styles.container, { paddingVertical: isLarge ? 12 : 8 }]}>
      <View style={styles.row}>
        <View style={styles.iconContainer}>
          <Text style={[styles.icon, { color: statusColor }]}>
            {status === 'completed' ? '✓' :
              status === 'failed' ? '✕' :
              status === 'downloading' ? '⟳' :
              '○'}
          </Text>
        </View>
        <View style={styles.fileInfo}>
          <Text style={[styles.fileName, { color: colors.mainText }]}>
            {name}
          </Text>
          <View style={styles.progressBarContainer}>
            <Animated.View style={[styles.progressBarFill, ringStyle]} />
          </View>
          <View style={styles.fileMeta}>
            <Text style={[styles.metaText, { color: colors.secondaryText }]}>
              {progress}% • {formatBytes(bytes)} / {formatBytes(total)}
            </Text>
            {speed > 0 && status === 'downloading' && (
              <Text style={[styles.metaText, { color: colors.primary }]}>
                • {formatSpeed(speed)}
              </Text>
            )}
          </View>
        </View>
        {status === 'failed' ? (
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.errorContainer }]}
            onPress={onRetry}
            activeOpacity={0.8}
          >
            <Text style={[styles.retryText, { color: colors.onErrorContainer }]}>
              Retry
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusText}
          </Text>
        )}
      </View>
    </View>
  );
}
