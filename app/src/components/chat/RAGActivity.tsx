/**
 * Deen.ai - RAG Activity Timeline Component
 * Hybrid Activity Timeline (expand/collapse)
 * Shows actual RAG pipeline stages: Translating → Embedding → Searching → Reranking → Generating
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

export type RAGStage =
  | 'classifying'
  | 'translating'
  | 'embedding'
  | 'searching'
  | 'reranking'
  | 'generating'
  | 'complete'
  | 'error';

export interface RAGStageInfo {
  id: RAGStage;
  label: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
  progress: number; // 0 to 1
}

const STAGE_LABELS: Record<RAGStage, string> = {
  classifying: 'Understanding your question',
  translating: 'Preparing search query',
  embedding: 'Generating query embedding',
  searching: 'Searching Islamic corpus',
  reranking: 'Reviewing sources',
  generating: 'Generating answer',
  complete: 'Answer ready',
  error: 'Error',
};

export interface RAGActivityProps {
  stages: RAGStageInfo[];
  expanded: boolean;
  onToggle: () => void;
  currentStage?: RAGStage;
}

export function RAGActivity({ stages, expanded, onToggle, currentStage }: RAGActivityProps) {
  const { colors } = useTheme();

  const expandAnim = useSharedValue(expanded ? 1 : 0);

  useEffect(() => {
    expandAnim.value = withTiming(expanded ? 1 : 0, { duration: 300 });
  }, [expanded]);

  const chevronAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${expandAnim.value * 180}deg` }],
  }));

  const sectionAnimatedStyle = useAnimatedStyle(() => ({
    opacity: expandAnim.value,
  }));

  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const totalCount = stages.length;
  const hasError = stages.some((s) => s.status === 'failed');

  const stageColor = (status: string) => {
    switch (status) {
      case 'completed': return colors.success;
      case 'active': return colors.primary;
      case 'failed': return colors.error;
      default: return colors.border;
    }
  };

  const styles = StyleSheet.create({
    container: {
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 16,
      backgroundColor: colors.surfaceContainer,
    },
    header: {
      padding: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerTitle: {
      fontFamily: TYPOGRAPHY.labelMedium.fontFamily as any,
      fontSize: 14,
      fontWeight: TYPOGRAPHY.labelMedium.fontWeight as any,
      lineHeight: 1.6 * 14,
      color: colors.mainText,
    },
    headerCount: {
      fontFamily: TYPOGRAPHY.labelSmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.labelSmall.fontWeight as any,
      lineHeight: 1.6 * 12,
      color: colors.secondaryText,
    },
    chevron: {
      width: 20,
      height: 20,
      borderRightWidth: 2,
      borderBottomWidth: 2,
      borderColor: colors.secondaryText,
    },
    stageRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginTop: 6,
      marginRight: 10,
    },
    stageContent: {
      flex: 1,
    },
    stageLabel: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 13,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      lineHeight: 1.6 * 13,
      color: colors.mainText,
      marginBottom: 4,
    },
    progressBar: {
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    progressFill: {
      height: '100%',
      borderRadius: 2,
    },
    activeIndicator: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#FFFFFF',
      marginLeft: 8,
      marginTop: 6,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    errorText: {
      fontFamily: TYPOGRAPHY.bodySmall.fontFamily as any,
      fontSize: 12,
      fontWeight: TYPOGRAPHY.bodySmall.fontWeight as any,
      color: colors.error,
    },
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={onToggle}
        activeOpacity={0.8}
      >
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>
            RAG Research Activity
          </Text>
          <Text style={styles.headerCount}>
            {completedCount}/{totalCount}
          </Text>
        </View>
        <Animated.View style={[styles.chevron, chevronAnimatedStyle]} />
      </TouchableOpacity>

      {expanded && (
        <Animated.View style={[
          { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
          sectionAnimatedStyle,
        ]}>
          {stages.map((stage) => {
            const isActive = stage.id === currentStage;
            return (
              <View key={stage.id} style={styles.stageRow}>
                <View style={[styles.statusDot, { backgroundColor: stageColor(stage.status) }]} />
                <View style={styles.stageContent}>
                  <Text style={styles.stageLabel}>
                    {STAGE_LABELS[stage.id]}
                  </Text>
                  <View style={styles.progressBar}>
                    <Animated.View style={[
                      styles.progressFill,
                      {
                        width: `${stage.progress * 100}%`,
                        backgroundColor: stageColor(stage.status),
                      },
                    ]} />
                  </View>
                </View>
                {stage.status === 'active' && (
                  <View style={styles.activeIndicator} />
                )}
              </View>
            );
          })}
          {hasError && (
            <View style={styles.errorRow}>
              <Text style={styles.errorText}>
                Initialization failed
              </Text>
            </View>
          )}
        </Animated.View>
      )}
    </View>
  );
}
