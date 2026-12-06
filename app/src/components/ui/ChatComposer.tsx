/**
 * ChatComposer - Floating message input with attachment and send button
 * Zero emojis - uses Material Icons vector icons
 */
import React, { useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
  KeyboardAvoidingView,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Paperclip, Send } from 'lucide-react-native';
import { useTheme, triggerHaptic, useBorderRadius } from '../../theme/ThemeProvider';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ChatComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: (text: string) => void;
  onAttach?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatComposer({ value, onChangeText, onSubmit, onAttach, disabled = false, placeholder = 'Type your question…' }: ChatComposerProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    if (disabled) return;
    scale.value = withSpring(0.95, { stiffness: 500, damping: 35, mass: 1 });
    triggerHaptic('buttonPress');
  }, [disabled]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { stiffness: 500, damping: 35, mass: 1 });
  }, []);

  const handleSend = useCallback(() => {
    if (disabled || !value.trim()) return;
    onSubmit(value.trim());
  }, [value, disabled, onSubmit]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardAvoider}>
      <View style={styles.container}>
        <Animated.View style={[styles.animatedWrapper, animatedStyle]}>
          <View style={[styles.composer, { borderColor: disabled ? colors.outlineVariant : colors.outlineVariant, backgroundColor: colors.surfaceContainerHigh }]}>
            {onAttach && (
              <TouchableOpacity style={styles.attachButton} onPress={onAttach} disabled={disabled} activeOpacity={0.6}>
                <Paperclip size={18} color={disabled ? '#64748B' : colors.onSurfaceVariant} strokeWidth={2} />
              </TouchableOpacity>
            )}
            <TextInput
              style={[styles.input, { color: colors.onSurface }]}
              value={value}
              onChangeText={onChangeText}
              onSubmitEditing={handleSend}
              editable={!disabled}
              placeholder={placeholder}
              placeholderTextColor={disabled ? '#64748B' : colors.onSurfaceVariant}
              multiline
              numberOfLines={disabled ? 1 : 4}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
            />
            <Animated.View style={[styles.sendButtonContainer, animatedStyle]}>
              <TouchableOpacity
                style={[styles.sendButton, { backgroundColor: disabled || !value.trim() ? '#64748B' : colors.primary }]}
                onPress={handleSend}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled || !value.trim()}
                activeOpacity={0.8}
              >
                <Send size={18} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: { flex: 0 },
  container: { width: '100%', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: 'transparent' },
  animatedWrapper: {},
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 14,
    paddingVertical: 2,
    backgroundColor: '#18181F',
  },
  sendButtonContainer: {},
  attachButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    maxHeight: 120,
    paddingVertical: 10,
    paddingHorizontal: 4,
    textAlignVertical: 'center',
  },
  sendButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
});
