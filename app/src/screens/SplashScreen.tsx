/**
 * SplashScreen - Deen.ai Launch Screen
 * 
 * Material 3 Expressive with spring animations
 * Features:
 * - Logo animation with spring bounce
 * - Progress indicator for DB loading
 * - Dynamic color support
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Platform, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withRepeat,
  Easing,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import logo from '../../assets/logo.png';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const { colors, tokens, isDark } = useTheme();
  
  // Animation values
  const logoScale = useSharedValue(0.8);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const progress = useSharedValue(0);
  const progressWidth = useSharedValue(0);
  const loadingTextOpacity = useSharedValue(0);

  // Trigger animations on mount
  useEffect(() => {
    // Logo animation - spring bounce entrance
    logoScale.value = withSpring(1, { 
      stiffness: 300, 
      damping: 20, 
      mass: 1 
    });
    
    logoOpacity.value = withDelay(100, withTiming(1, { 
      duration: 500, 
      easing: Easing.out(Easing.cubic) 
    }));

    // Text fade in
    textOpacity.value = withDelay(400, withTiming(1, { 
      duration: 600, 
      easing: Easing.out(Easing.cubic) 
    }));

    // Tagline
    taglineOpacity.value = withDelay(600, withTiming(1, { 
      duration: 600, 
      easing: Easing.out(Easing.cubic) 
    }));

    // Progress bar animation
    progress.value = withDelay(800, withTiming(1, { 
      duration: 1500, 
      easing: Easing.linear 
    }));

    progressWidth.value = withDelay(800, withTiming(1, { 
      duration: 1500, 
      easing: Easing.linear 
    }));

    loadingTextOpacity.value = withDelay(1000, withTiming(1, { 
      duration: 500 
    }));

    // Complete after animations
    const timer = setTimeout(() => {
      onComplete();
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  // Animated styles
  const logoStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: logoScale.value },
    ],
    opacity: logoOpacity.value,
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: interpolate(textOpacity.value, [0, 1], [20, 0]) }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  const progressContainerStyle = useAnimatedStyle(() => ({
    opacity: loadingTextOpacity.value,
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${interpolate(progressWidth.value, [0, 1], [0, 100])}%`,
  }));

  const loadingTextStyle = useAnimatedStyle(() => ({
    opacity: loadingTextOpacity.value,
  }));

  return (
    <View style={styles.container}>
      {/* Logo Animation */}
      <Animated.View style={styles.logoContainer}>
        <Animated.View style={logoStyle}>
          <Image source={logo} style={styles.logoImage} resizeMode="contain" />
        </Animated.View>
        
        <Animated.Text style={[styles.appName, textStyle]}>
          Deen.ai
        </Animated.Text>
        
        <Animated.Text style={[styles.tagline, taglineStyle]}>
          Ilm se roshni tak
        </Animated.Text>
      </Animated.View>

      {/* Progress Section */}
      <Animated.View style={[styles.progressSection, progressContainerStyle]}>
        <Animated.Text style={[styles.loadingText, loadingTextStyle]}>
          Preparing your library...
        </Animated.Text>
        
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, progressBarStyle]} />
        </View>
        
        <Animated.Text style={[styles.poweredBy, loadingTextStyle]}>
          Powered by NVIDIA NIM
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C', // Will be overridden by theme
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoImage: {
    width: 120,
    height: 120,
  },
  appName: {
    fontSize: 45,
    fontWeight: '400',
    letterSpacing: 0,
    marginTop: 16,
    marginBottom: 8,
    color: '#F8FAFC', // White text for dark theme
  },
  tagline: {
    fontSize: 16,
    fontWeight: '400',
    opacity: 0.7,
    color: '#F8FAFC', // White text for dark theme
  },
  progressSection: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '400',
    marginBottom: 16,
    opacity: 0.7,
    color: '#F8FAFC', // White text for dark theme
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    borderRadius: 9999,
    backgroundColor: '#10B981',
  },
  poweredBy: {
    fontSize: 12,
    fontWeight: '400',
    opacity: 0.5,
    color: '#F8FAFC', // White text for dark theme
  },
});