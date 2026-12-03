/**
 * Deen.ai - Message Bubble Component
 * Material 3 Expressive design
 * Single message rendering with animation
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Vibration,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import { TYPOGRAPHY } from '../../theme/typography';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
  sources?: Array<{ name: string; topic: string; similarity: number }>;
  isStreaming?: boolean;
  isError?: boolean;
};

type MessageBubbleProps = {
  message: Message;
};

export function MessageBubble({ message }: MessageBubbleProps) {
  const { colors } = useTheme();
  const isUser = message.sender === 'user';
  const isBot = message.sender === 'bot';

  const bubbleColor = isUser
    ? colors.primaryContainer
    : isError(message)
      ? colors.errorContainer
      : colors.surfaceContainer;

  const textColor = isUser ? colors.onPrimaryContainer : colors.mainText;

  const alignSelf = isUser ? 'flex-end' : 'flex-start';

  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 1 }],
  }));

  const bubbleAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  // Entrance animation
  const triggerEntrance = useCallback(() => {
    opacity.value = withTiming(1, { duration: 300 });
  }, []);

  // Run entrance on mount
  React.useEffect(() => {
    triggerEntrance();
  }, [triggerEntrance]);

  const renderStreamingCursor = () => {
    if (!isBot || !message.isStreaming) return null;
    return <Text style={[styles.streamingCursor, { color: textColor }]}>▌</Text>;
  };

  const renderSources = () => {
    if (!isBot || !message.sources || message.sources.length === 0) return null;
    return (
      <View style={styles.sourcesContainer}>
        <Text style={[styles.sourcesLabel, { color: colors.secondaryText }]}>
          Hawala (Sources):
        </Text>
        {message.sources.map((src, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.sourceChip}
            onPress={() => {
              if (Platform.OS === 'android') {
                Vibration.vibrate(50);
              }
            }}
          >
            <Text style={[styles.sourceChipText, { color: colors.primary }]}>
              {src.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderErrorState = () => {
    if (!isBot || !message.isError) return null;
    return (
      <View style={styles.errorBanner}>
        <Text style={[styles.errorBannerText, { color: colors.error }]}>
          ⚠ Response failed. Tap to retry.
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.messageContainer,
        { alignSelf, marginVertical: 6, marginHorizontal: 12 },
        animatedStyle,
      ]}
    >
      <Animated.View style={bubbleAnimatedStyle}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: bubbleColor,
            },
          ]}
        >
          <Text style={[styles.bubbleText, { color: textColor }]}>
            {message.text}
          </Text>
          {renderStreamingCursor()}
        </View>
      </Animated.View>

      {renderSources()}
      {renderErrorState()}
    </View>
  );
}

function isError(message: Message): boolean {
  return message.isError === true;
}

const styles = StyleSheet.create({
  messageContainer: {
    marginVertical: 6,
    marginHorizontal: 12,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    maxWidth: '85%',
  },
  bubbleText: {
    fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
    fontSize: 15,
    fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
    lineHeight: 1.6 * 15,
  },
  streamingCursor: {
    fontFamily: TYPOGRAPHY.bodyLarge.fontFamily as any,
    fontSize: 15,
    fontWeight: TYPOGRAPHY.bodyLarge.fontWeight as any,
    lineHeight: 1.6 * 15,
    color: '#7778F7',
  },
  sourcesContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  sourcesLabel: {
    fontFamily: TYPOGRAPHY.labelSmall.fontFamily as any,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.labelSmall.fontWeight as any,
    lineHeight: 1.4 * 11,
    marginBottom: 4,
  },
  sourceChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#E8E5DF',
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 4,
  },
  sourceChipText: {
    fontFamily: TYPOGRAPHY.labelSmall.fontFamily as any,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.labelSmall.fontWeight as any,
  },
  errorBanner: {
    paddingHorizontal: 4,
    marginTop: 4,
  },
  errorBannerText: {
    fontFamily: TYPOGRAPHY.labelSmall.fontFamily as any,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.labelSmall.fontWeight as any,
  },
});
