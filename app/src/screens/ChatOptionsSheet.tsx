/**
 * ChatOptionsSheet - Message Actions Bottom Sheet
 * 
 * Material 3 Expressive with:
 * - Action list with icons
 * - Spring animations
 * - Haptic feedback
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  Easing,
  interpolate,
  runOnJS,
  useAnimatedGestureHandler,
} from 'react-native-reanimated';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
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

export default function ChatOptionsSheet({ 
  message, 
  onCopy, 
  onEdit, 
  onRetry, 
  onBookmark, 
  onDelete, 
  onClose 
}: ChatOptionsSheetProps) {
  const { colors, tokens, isDark } = useTheme();
  
  // Animation values
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);
  const handleOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
    opacity.value = withTiming(1, { duration: 300 });
    handleOpacity.value = withDelay(200, withTiming(1, { duration: 300 }));
    contentOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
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

  // Animated styles
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const handleStyle = useAnimatedStyle(() => ({
    opacity: handleOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: interpolate(contentOpacity.value, [0, 1], [20, 0]) }],
  }));

  const dragGesture = useAnimatedGestureHandler({
    onStart: (_, ctx: any) => {
      ctx.startY = translateY.value;
    },
    onActive: (event, ctx: any) => {
      const translation = event.translationY;
      const newY = ctx.startY + translation;
      translateY.value = Math.max(0, Math.min(newY, SCREEN_HEIGHT));
    },
    onEnd: (event) => {
      const velocity = event.velocityY;
      const currentY = translateY.value;
      if (velocity > 500 || currentY > SCREEN_HEIGHT * 0.5) {
        translateY.value = withSpring(SCREEN_HEIGHT, { stiffness: 400, damping: 35 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(onClose)();
      } else {
        translateY.value = withSpring(0, { stiffness: 400, damping: 35 });
      }
    },
  });

  const ACTIONS = [
    { id: 'copy', icon: '📋', label: 'Copy', action: onCopy },
    { id: 'edit', icon: '✏️', label: 'Edit & Resend', action: onEdit, show: message.sender === 'user' },
    { id: 'retry', icon: '🔄', label: 'Retry', action: onRetry, show: message.sender === 'bot' },
    { id: 'bookmark', icon: '🔖', label: 'Bookmark', action: onBookmark },
    { id: 'delete', icon: '🗑️', label: 'Delete', action: onDelete, destructive: true },
  ].filter(a => a.show !== false);

  return (
    <GestureHandlerRootView style={styles.container}>
      <Animated.View style={[styles.overlay, { opacity }]}>
        <PanGestureHandler onGestureEvent={dragGesture}>
          <Animated.View style={[styles.sheet, sheetStyle]}>
            {/* Drag Handle */}
            <Animated.View style={[styles.handle, handleStyle]}>
              <Animated.View style={styles.dragIndicator} />
            </Animated.View>

            {/* Header */}
            <Animated.View style={[styles.header, contentStyle]}>
              <Animated.Text style={styles.headerTitle}>Message Options</Animated.Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <Animated.Text style={styles.closeIcon}>✕</Animated.Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Message Preview */}
            <Animated.View style={[styles.messagePreview, contentStyle]}>
              <View style={styles.messagePreviewBubble}>
                <Text style={styles.messagePreviewText}>{message.text.slice(0, 100)}...</Text>
              </View>
              <View style={styles.messagePreviewMeta}>
                <Text style={styles.messagePreviewSender}>
                  {message.sender === 'user' ? 'You' : 'Deen.ai'}
                </Text>
              </View>
            </Animated.View>

            {/* Actions */}
            <Animated.View style={[styles.actionsList, contentStyle]}>
              {ACTIONS.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  style={[
                    styles.actionItem,
                    action.destructive && styles.actionItemDestructive,
                  ]}
                  onPress={() => handleAction(action.action)}
                  onPressIn={() => triggerHaptic('buttonPress')}
                >
                  <Animated.Text style={styles.actionIcon}>{action.icon}</Animated.Text>
                  <Animated.Text style={[
                    styles.actionLabel,
                    action.destructive && styles.actionLabelDestructive,
                  ]}>{action.label}</Animated.Text>
                </TouchableOpacity>
              ))}
            </Animated.View>
          </Animated.View>
        </PanGestureHandler>
      </Animated.View>
    </GestureHandlerRootView>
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
    height: '50%',
    maxHeight: 400,
    backgroundColor: '#121216',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: '#2A2A33',
    zIndex: 101,
    display: 'flex',
    flexDirection: 'column',
  },
  handle: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  dragIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#64748B',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: '#F8FAFC',
  },
  messagePreview: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  messagePreviewBubble: {
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    marginBottom: 8,
  },
  messagePreviewText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#F8FAFC',
  },
  messagePreviewMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  messagePreviewSender: {
    fontSize: 12,
    fontWeight: '500',
    color: '#10B981',
  },
  actionsList: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A33',
  },
  actionItemDestructive: {
    // Destructive styles
  },
  actionIcon: {
    fontSize: 22,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#F8FAFC',
  },
  actionLabelDestructive: {
    color: '#EF4444',
  },
});

