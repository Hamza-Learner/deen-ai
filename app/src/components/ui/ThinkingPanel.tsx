/**
 * ThinkingPanel - Expandable/collapsible thinking interface
 * Zero emojis - uses Material Icons vector icons
 */
import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { 
  ChevronDown, Brain, Languages, Cpu, Search, Pencil, CircleCheck, 
  CheckCircle, Copy, X, Mic, Play, Pause, Trash, 
  BookOpen, Book, Globe, Palette, Moon, Sun, HardDrive, 
  Heart, Shield, Clock, Map, 
} from 'lucide-react-native';
import { useTheme, triggerHaptic } from '../../theme/ThemeProvider';

type ThinkingStage = 'classifying' | 'translating' | 'embedding' | 'searching' | 'generating' | 'complete';

const STAGE_LABELS: Record<ThinkingStage, { label: string; icon: any }> = {
  classifying: { label: 'Analyzing query…', icon: Brain },
  translating: { label: 'Translating to Urdu…', icon: Languages },
  embedding: { label: 'Generating embedding…', icon: Cpu },
  searching: { label: 'Searching Islamic corpus…', icon: Search },
  generating: { label: 'Generating answer…', icon: Pencil },
  complete: { label: 'Answer ready', icon: CircleCheck },
};

interface ThinkingPanelProps {
  stage: ThinkingStage;
  isExpanded: boolean;
  onToggle: () => void;
  style?: any;
}

export function ThinkingPanel({ stage, isExpanded, onToggle, style }: ThinkingPanelProps) {
  const { colors } = useTheme();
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
  const StageIcon = stageInfo.icon;
  const isComplete = stage === 'complete';

  const handleToggle = useCallback(() => {
    triggerHaptic('toggle');
    onToggle();
  }, [onToggle]);

  return (
    <Animated.View style={[styles.container, styleAnim, { borderRadius: 28, backgroundColor: colors.surfaceContainerHigh }, style]}>
      <TouchableOpacity onPress={handleToggle} activeOpacity={0.8}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleToggle}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={styles.toggleButton}
          >
            <Animated.View style={[styles.rotateIcon, { transform: [{ rotate: `${isExpanded ? 180 : 0}deg` }] }]}>
              <ChevronDown size={20} color="#94A3B8" strokeWidth={2} />
            </Animated.View>
          </TouchableOpacity>
          <View style={styles.stageRow}>
            <StageIcon size={16} color={isComplete ? '#10B981' : colors.onSurfaceVariant} strokeWidth={2} />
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', borderCurve: 'continuous' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  toggleButton: { padding: 6 },
  rotateIcon: { alignItems: 'center', justifyContent: 'center' },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  stageLabel: { fontSize: 13, fontWeight: '500' },
  content: { paddingHorizontal: 14, paddingBottom: 12, gap: 8 },
  progressTrack: { height: 6, backgroundColor: '#2A2A33', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: 6, borderRadius: 3 },
  hint: { fontSize: 11, color: '#64748B' },
});
