/**
 * ThinkingPanel - Expandable/collapsible thinking interface
 * Zero emojis - uses Material Icons vector icons
 */
import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { ChevronDown, Brain, Translate, Memory, Search, Edit, CheckCircle } from 'lucide-react-native';
import { useTheme, triggerHaptic, useBorderRadius } from '../../theme/ThemeProvider';

type ThinkingStage = 'classifying' | 'translating' | 'embedding' | 'searching' | 'generating' | 'complete';

const STAGE_LABELS: Record<ThinkingStage, { label: string; icon: string }> = {
  classifying: { label: 'Analyzing query…', icon: Brain },
  translating: { label: 'Translating to Urdu…', icon: 'translate' },
  embedding: { label: 'Generating embedding…', icon: 'memory' },
  searching: { label: 'Searching Islamic corpus…', icon: 'search' },
  generating: { label: 'Generating answer…', icon: 'edit' },
  complete: { label: 'Answer ready', icon: 'check-circle' },
};

interface ThinkingPanelProps {
  stage: ThinkingStage;
  isExpanded: boolean;
  onToggle: () => void;
  style?: any;
}

export function ThinkingPanel({ stage, isExpanded, onToggle, style }: ThinkingPanelProps) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('bottomSheet');
  const height = useSharedValue(isExpanded ? 200 : 0);
  const opacity = useSharedValue(isExpanded ? 1 : 0);

  React.useEffect(() => {
    height.value = withSpring(isExpanded ? 200 : 0, { stiffness: 300, damping: 30, mass: 1 });
    opacity.value = withTiming(isExpanded ? 1 : 0, { duration: 200 });
  }, [isExpanded]);

  const styleAnim = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
  }));

  const stageInfo = STAGE_LABELS[stage];
  const isComplete = stage === 'complete';

  const handleToggle = useCallback(() => {
    triggerHaptic('toggle');
    onToggle();
  }, [onToggle]);

  return (
    <TouchableOpacity onPress={handleToggle} activeOpacity={0.8} style={[styles.container, styleAnim, { borderRadius, backgroundColor: colors.surfaceContainerHigh }, style]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleToggle} activeOpacity={0.8} style={styles.toggleButton}>
          <Animated.View style={[styles.rotateIcon, { transform: [{ rotate: `${isExpanded ? 180 : 0}deg` }] }]}>
            <ChevronDown size={20} color="#94A3B8" strokeWidth={2} />
          </Animated.View>
        </TouchableOpacity>
        <View style={styles.stageRow}>
          <stageInfo.icon size={16} color={isComplete ? '#10B981' : colors.onSurfaceVariant} strokeWidth={2} />
          <Text style={[styles.stageLabel, { color: isComplete ? '#10B981' : colors.onSurfaceVariant }]}>{stageInfo.label}</Text>
        </View>
      </View>

      {isExpanded && (
        <View style={styles.content}>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: isComplete ? '100%' : '80%', backgroundColor: isComplete ? '#10B981' : colors.primary }]} />
          </View>
          <Text style={styles.hint}>Tap to collapse thinking details</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', borderCurve: 'continuous' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  toggleButton: { padding: 6, hitSlop: { top: 6, bottom: 6, left: 6, right: 6 } },
  rotateIcon: { alignItems: 'center', justifyContent: 'center' },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  stageLabel: { fontSize: 13, fontWeight: '500' },
  content: { paddingHorizontal: 14, paddingBottom: 12, gap: 8 },
  progressTrack: { height: 6, backgroundColor: '#2A2A33', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: 6, borderRadius: 3 },
  hint: { fontSize: 11, color: '#64748B' },
});
