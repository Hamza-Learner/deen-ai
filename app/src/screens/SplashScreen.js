/**
 * SplashScreen — Flagship Edition
 * Theme-matched background, orbital ring, 2-step typing (English → Urdu),
 * gradient progress bar, "Made by Hamza" footer, success haptic → Dashboard
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Animated,
  StatusBar,
  Dimensions,
  Platform,
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function SplashScreen({ onReady }) {
  const { colors, isDark } = useTheme();
  const [splashPct, setSplashPct] = useState(0);
  const [splashEng, setSplashEng] = useState('');
  const [splashUrdu, setSplashUrdu] = useState('');
  const [splashPhase, setSplashPhase] = useState('eng');

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cursorAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Logo pulse animation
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

    // Cursor blink
    Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(cursorAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Two-step typing: English "Deen.ai" then Urdu "علم سے روشنی تک"
    const engTarget = 'Deen.ai';
    const urduTarget = 'علم سے روشنی Till';
    setSplashPct(0);
    setSplashEng('');
    setSplashUrdu('');
    setSplashPhase('eng');

    let eIdx = 0;
    let uIdx = 0;
    let timer = null;

    const typeEng = () => {
      if (eIdx < engTarget.length) {
        eIdx += 1;
        setSplashEng(engTarget.slice(0, eIdx));
        setSplashPct(Math.round((eIdx / (engTarget.length + urduTarget.length)) * 100));
        timer = setTimeout(typeEng, 85);
      } else {
        setSplashPhase('urdu');
        timer = setTimeout(typeUrdu, 180);
      }
    };

    const typeUrdu = () => {
      if (uIdx < urduTarget.length) {
        uIdx += 1;
        setSplashUrdu(urduTarget.slice(0, uIdx));
        setSplashPct(Math.round(((engTarget.length + uIdx) / (engTarget.length + urduTarget.length)) * 100));
        timer = setTimeout(typeUrdu, 65);
      } else {
        setSplashPhase('done');
        setSplashPct(100);
        timer = setTimeout(() => {
          triggerHaptic('success');
          if (onReady) onReady();
        }, 550);
      }
    };

    timer = setTimeout(typeEng, 220);
    return () => clearTimeout(timer);
  }, [onReady, triggerHaptic]);

  const logoScale = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.9, 1.1, 0.9],
  });

  const logoOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.7, 1, 0.7],
  });

  const gradientColors = isDark
    ? ['#38BDF8', '#818CF8', '#10B981']
    : ['#0EA5E9', '#6366F1', '#10B981'];

  return (
    <LinearGradient
      colors={gradientColors}
      style={styles.container}
      locations={[0, 0.5, 1]}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />

      {/* Top Ambient Aurora */}
      <View style={styles.aurora} />

      <Animated.View style={{ opacity: fadeAnim, flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: STATUS_BAR_HEIGHT }}>
        {/* Orbital Sparkle Badge */}
        <View style={styles.orbitalContainer}>
          <Animated.View
            style={[
              styles.orbitRing,
              { transform: [{ scale: logoScale }, { opacity: logoOpacity }] },
            ]}
          />
          <View style={styles.badgeContainer}>
            <Sparkles size={24} color={colors.primary} strokeWidth={2} />
          </View>
        </View>

        {/* 1. English Bold Typing */}
        <View style={styles.typingContainer}>
          <LinearGradient
            colors={gradientColors}
            style={styles.gradientText}
            locations={[0, 0.5, 1]}
          >
            <Text style={styles.englishText}>{splashEng}</Text>
          </LinearGradient>
          {splashPhase === 'eng' && (
            <Animated.View style={[styles.cursor, { opacity: cursorAnim }]} />
          )}
        </View>

        {/* 2. Urdu Nastaliq Bold Typing */}
        <View
          style={styles.urduContainer}
          dir="rtl"
        >
          <Text style={[{ fontFamily: 'Noto Nastaliq Urdu' }, styles.urduText]}>
            {splashUrdu}
          </Text>
          {splashPhase === 'urdu' && (
            <Animated.View style={[styles.cursor, { opacity: cursorAnim, backgroundColor: '#10B981' }]} />
          )}
        </View>

        {/* Hairline Gradient Progress Beam */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                { width: `${splashPct}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>
          <Text style={styles.footerText}>Made by Hamza</Text>
        </View>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  aurora: {
    position: 'absolute',
    top: -60,
    left: -20,
    right: -20,
    height: 200,
    backgroundColor: 'transparent',
  },
  orbitalContainer: {
    position: 'relative',
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  orbitRing: {
    position: 'absolute',
    inset: 0,
    borderWidth: 2.5,
    borderRadius: 36,
    borderStyle: 'solid',
    WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
  },
  badgeContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.20)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  gradientText: {
    paddingHorizontal: 4,
  },
  englishText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 48,
    letterSpacing: -1,
  },
  urduContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  urduText: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'Noto Nastaliq Urdu',
    color: '#FFFFFF',
  },
  cursor: {
    width: 3,
    height: 32,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    alignSelf: 'center',
    marginTop: 4,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressTrack: {
    width: '100%',
    maxWidth: 200,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
  },
});
