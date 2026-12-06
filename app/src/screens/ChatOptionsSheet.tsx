/**
 * ChatOptionsSheet - Message Actions Bottom Sheet
 * 
 * Material 3 Expressive with:
 * - Action list with icons
 * - Spring animations
 * - Haptic feedback
 * - Zero emojis, lucide vector icons, theme-aware colors
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import { X, Copy, Edit2, RefreshCw, Bookmark, Trash2 } from 'lucide-react-native';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ChatOptionsSheetProps {
  message: {
    id: string;
    text: string;
    sender: 'user' | 'bot';
  };
  onCopy: () => void;
  onEdit: () => void;
  onRetry: () => void;
  onBookmark: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const ICON_MAP: Record<string, any> = {
  Copy,
  Edit: Edit2,
  Refresh: RefreshCw,
  Bookmark,
  Trash: Trash2,
};

export default function ChatOptionsSheet({ 
  message, 
  onCopy, 
  onEdit, 
  onRetry, 
  onBookmark, 
  onDelete, 
  onClose 
}: ChatOptionsSheetProps) {
  const { colors, isDark } = useTheme();
  
  const textColor = colors.onSurface;
  const mutedColor = colors.onSurfaceVariant;
  const sheetBg = colors.surfaceContainer;

  // Animation values
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(1, { duration: 300 });
  }, []);

  const handleClose = useCallback(() => {
    translateY.value = withSpring(SCREEN_HEIGHT, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(0, { duration: 200 });
    setTimeout(() => onClose(), 300);
  }, [onClose]);

  const handleAction = useCallback((action: () => void) => {
    action();
    triggerHaptic('success');
    handleClose();
  }, [handleClose]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: interpolate(opacity.value, [0, 1], [20, 0]) }],
  }));

  const ACTIONS = [
    { id: 'copy', icon: Copy, label: 'Copy', action: onCopy },
    { id: 'edit', icon: Edit2, label: 'Edit & Resend', action: onEdit, show: message.sender === 'user' },
    { id: 'retry', icon: RefreshCw, label: 'Retry', action: onRetry, show: message.sender === 'bot' },
    { id: 'bookmark', icon: Bookmark, label: 'Bookmark', action: onBookmark },
    { id: 'delete', icon: Trash2, label: 'Delete', action: onDelete, destructive: true },
  ].filter((a) => a.show !== false);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.overlay, overlayStyle]}
        onPress={handleClose}
        onPressIn={() => triggerHaptic('buttonPress')}
      />
      <Animated.View
        style={[styles.sheet, sheetStyle]}
      >
        {/* Drag Handle */}
        <View style={styles.handle}>
          <View style={styles.dragIndicator} />
        </View>

        {/* Header */}
        <View style={[styles.header, contentStyle]}>
          <Animated.Text style={[styles.headerTitle, { color: textColor }]}>Message Options</Animated.Text>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            onPressIn={() => triggerHaptic('buttonPress')}
          >
            <X size={20} color={mutedColor} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* Message Preview */}
        <View style={[styles.messagePreview, contentStyle]}>
          <View style={styles.messagePreviewBubble}>
            <Text style={[styles.messagePreviewText, { color: textColor }]}>{message.text.slice(0, 100)}...</Text>
          </View>
          <View style={styles.messagePreviewMeta}>
            <Text style={[styles.messagePreviewSender, { color: mutedColor }]}>
              {message.sender === 'user' ? 'You' : 'Deen.ai'}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={[styles.actionsList, contentStyle]}>
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <TouchableOpacity
                key={action.id}
                style={[
                  styles.actionItem,
                  action.destructive && styles.actionItemDestructive,
                ]}
                onPress={() => handleAction(action.action)}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Icon size={18} color={action.destructive ? '#EF4444' : colors.primary} strokeWidth={2} />
                <Text style={[styles.actionLabel, { color: action.destructive ? '#EF4444' : textColor }]}>{action.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 100,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '70%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    zIndex: 101,
    display: 'flex',
    flexDirection: 'column',
  },
  handle: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  dragIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagePreview: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  messagePreviewBubble: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
  },
  messagePreviewText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messagePreviewMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  messagePreviewSender: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsList: {
    padding: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    marginBottom: 8,
  },
  actionItemDestructive: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
});
