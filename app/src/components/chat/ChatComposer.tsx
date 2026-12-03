/**
 * Deen.ai - Chat Composer Component
 * Premium multiline composer with send/stop and haptic feedback
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Platform,
  Vibration,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

export interface ChatComposerProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
}

export function ChatComposer({ onSend, onStop, isStreaming, disabled = false }: ChatComposerProps) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const sendScale = useSharedValue(1);

  const handleSendPress = useCallback(() => {
    if (!text.trim() || disabled || isStreaming) return;
    console.log('[ChatComposer] handleSendPress called:', text.substring(0, 50));
    Vibration.vibrate(100);
    sendScale.value = withSpring(0.92, { damping: 18, stiffness: 300, mass: 1 });
    setTimeout(() => {
      sendScale.value = withSpring(1, { damping: 18, stiffness: 300, mass: 1 });
    }, 150);
    onSend(text);
    setText('');
    console.log('[ChatComposer] onSend called, input cleared');
  }, [text, disabled, isStreaming, onSend, sendScale]);

  const handleStopPress = useCallback(() => {
    Vibration.vibrate(100);
    onStop();
  }, [onStop]);

  const handleTextChange = useCallback((textValue: string) => {
    setText(textValue);
  }, []);

  const handleSubmitEditing = useCallback(() => {
    if (!isStreaming && text.trim()) {
      handleSendPress();
    }
  }, [text, isStreaming, handleSendPress]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  const hasText = text.trim().length > 0;
  const canSend = hasText && !disabled && !isStreaming;

  const sendAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      gap: 10,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      backgroundColor: colors.surface,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    input: {
      flex: 1,
      fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
      fontSize: 15,
      fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
      lineHeight: 1.6 * 15,
      color: colors.mainText,
      paddingHorizontal: 16,
      paddingVertical: 12,
      minHeight: 48,
      maxHeight: 120,
      textAlignVertical: 'top',
    },
    sendButtonWrapper: {
      marginRight: 8,
    },
    sendButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 4,
    },
    sendButtonDisabled: {
      backgroundColor: colors.border,
    },
    buttonText: {
      fontSize: 20,
      lineHeight: 20,
      textAlign: 'center',
    },
    stopButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 4,
    },
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceContainer }]}>
      <View style={styles.inputWrapper}>
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.mainText }]}
          value={text}
          onChangeText={handleTextChange}
          onSubmitEditing={handleSubmitEditing}
          placeholder="Ask anything…"
          placeholderTextColor={colors.secondaryText}
          multiline
          textAlignVertical="top"
          autoCorrect={false}
          spellCheck={false}
          onFocus={handleFocus}
          onBlur={handleBlur}
          editable={!disabled && !isStreaming}
        />
        {isStreaming ? (
          <TouchableOpacity
            style={[styles.stopButton, { backgroundColor: colors.error }]}
            onPress={handleStopPress}
            activeOpacity={0.8}
          >
            <Text style={[styles.buttonText, { color: colors.onErrorContainer }]}>⏹</Text>
          </TouchableOpacity>
        ) : (
          <Animated.View style={[styles.sendButtonWrapper, sendAnimatedStyle]}>
            <TouchableOpacity
              style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
              onPress={handleSendPress}
              disabled={!canSend}
              activeOpacity={0.8}
            >
              <Text style={[styles.buttonText, { color: canSend ? colors.onPrimary : colors.border }]}>
                ↗
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    </View>
  );
}
