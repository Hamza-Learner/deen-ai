import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  Animated,
  Easing,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { COLORS, FONT_SIZES, TYPOGRAPHY, SPACING, BORDER_RADIUS, ANIMATION } from '../theme/designTokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function SplashScreen({ onReady }) {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulse animation for logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Fade in content
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Auto-navigate after 3 seconds
    const timer = setTimeout(() => {
      onReady();
    }, 3000);

    return () => clearTimeout(timer);
  }, [pulseAnim, fadeAnim, onReady]);

  const logoScale = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.9, 1.1, 0.9],
  });

  const logoOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.7, 1, 0.7],
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface, alignItems: 'center', justifyContent: 'center' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <Animated.View style={{ transform: [{ scale: logoScale }], opacity: logoOpacity }}>
        <Text style={{ fontSize: 72, marginBottom: SPACING.xl }}>🕌</Text>
      </Animated.View>
      <Animated.View style={{ opacity: fadeAnim, marginTop: SPACING.lg }}>
        <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.xxxl, color: COLORS.darkTextPrimary, marginBottom: SPACING.sm }}>
          Assalamualaikum,
        </Text>
        <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.primary, marginBottom: SPACING.xs }}>
          Welcome to <Text style={{ fontWeight: '700' }}>Deen.ai</Text>
        </Text>
        <View style={{ width: 220, height: 6, backgroundColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.full, marginTop: SPACING.xl, overflow: hidden }}>
          <Animated.View style={{ width: '100%', height: '100%', backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
        </View>
      </Animated.View>
    </View>
  );
}
