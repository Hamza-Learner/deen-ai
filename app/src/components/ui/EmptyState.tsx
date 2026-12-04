/**
 * EmptyState - Beautiful empty state with vector icon, title, and action
 * Zero emojis - uses lucide-react-native vector icons
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface EmptyStateProps {
  iconName: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: any;
}

const ICON_MAP: Record<string, any> = {
  'chat-bubble-outline': Sparkles,
  'history': Sparkles,
};

export function EmptyState({ iconName, title, subtitle, actionLabel, onAction, style }: EmptyStateProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  React.useEffect(() => {
    scale.value = withSpring(1, { stiffness: 300, damping: 30, mass: 1 });
    opacity.value = withTiming(1, { duration: 400 });
  }, []);

  const Icon = ICON_MAP[iconName] || Sparkles;

  return (
    <Animated.View style={[styles.container, scaleStyle, style]}>
      <View style={styles.iconContainer}>
        <Icon size={44} color={colors.primary} strokeWidth={2} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {actionLabel && onAction && (
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 },
  iconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(16, 185, 129, 0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '700', color: '#F8FAFC', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#94A3B8', textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },
  actionButton: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 9999, marginTop: 8 },
  actionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
