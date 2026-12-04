/**
 * SourceCard - Interactive Islamic source reference card
 * Zero emojis - uses Material Icons vector icons
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { BookOpen } from 'lucide-react-native';
import { useTheme, triggerHaptic, useBorderRadius } from '../../theme/ThemeProvider';

interface SourceCardProps {
  name: string;
  topic?: string;
  credibility?: number;
  onPress?: () => void;
  selected?: boolean;
  style?: any;
}

const CREDIBILITY_COLORS: Record<number, { bg: string; color: string }> = {
  10: { bg: 'rgba(16, 185, 129, 0.15)', color: '#10B981' },
  9: { bg: 'rgba(16, 185, 129, 0.12)', color: '#10B981' },
  8: { bg: 'rgba(59, 130, 246, 0.12)', color: '#3B82F6' },
  5: { bg: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B' },
  3: { bg: 'rgba(148, 163, 184, 0.12)', color: '#94A3B8' },
};

export function SourceCard({ name, topic, credibility = 5, onPress, selected = false, style }: SourceCardProps) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('card');
  const scale = useSharedValue(1);
  const cred = CREDIBILITY_COLORS[credibility] || CREDIBILITY_COLORS[5];

  const styleAnim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: selected ? colors.primary : colors.outline,
    borderWidth: selected ? 2 : 1,
  }));

  const handlePressIn = () => {
    if (!onPress) return;
    scale.value = withSpring(0.97, { stiffness: 500, damping: 35, mass: 1 });
    triggerHaptic('buttonPress');
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
  };

  const handlePress = () => {
    if (!onPress) return;
    onPress();
    triggerHaptic('buttonPress');
  };

  const stars = Math.max(1, Math.min(5, Math.ceil(credibility / 2)));

  return (
    <TouchableOpacity
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      activeOpacity={1}
      style={[styles.container, styleAnim, { borderRadius, backgroundColor: selected ? 'rgba(16, 185, 129, 0.08)' : colors.surfaceContainer }, style]}
    >
      <View style={styles.row}>
        <View style={styles.iconContainer}>
          <BookOpen size={20} color={colors.primary} strokeWidth={2} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: selected ? colors.primary : colors.onSurface }]}>{name}</Text>
          {topic && <Text style={[styles.topic, { color: colors.onSurfaceVariant }]}>{topic}</Text>}
        </View>
        <View style={[styles.credibility, { backgroundColor: cred.bg }]}>
          <Text style={[styles.credLabel, { color: cred.color }]}>
            {'★'.repeat(stars)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  topic: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  credibility: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  credLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
});
