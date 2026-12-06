/**
 * SplashScreen - Deen.ai Launch Screen
 * Features:
 * - Uses the exact ChatScreen orbital SVG gradient ring spinning animation around Sparkles badge
 * - Container background themed (#F4F6FB light / #07080D dark)
 * - Top ambient aurora glow
 * - 2-step character-by-character typing: "Deen.ai" → "علم سے روشنی تک"
 * - Continuous WavyProgressBar
 * - "Made by Hamza" footer
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated as RNAnimated, Easing as RNEasing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { Sparkles } from 'lucide-react-native';
import { WavyProgressBar } from '../components/WavyProgressBar';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';

const ENGLISH_TEXT = 'Deen.ai';
const URDU_TEXT = 'علم سے روشنی تک';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const { colors, isDark } = useTheme();
  const [step, setStep] = useState<'english' | 'urdu' | 'complete'>('english');
  const [englishTyped, setEnglishTyped] = useState(0);
  const [urduTyped, setUrduTyped] = useState(0);
  const [progress, setProgress] = useState(0);

  // Exact ChatScreen orbital spinning ring animation (1100ms smooth continuous spin)
  const orbitAnim = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    const orbitLoop = RNAnimated.loop(
      RNAnimated.timing(orbitAnim, {
        toValue: 1,
        duration: 1100,
        easing: RNEasing.linear,
        useNativeDriver: true,
      })
    );
    orbitLoop.start();
    return () => orbitLoop.stop();
  }, [orbitAnim]);

  const orbitSpin = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Step 1: English typing
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      setEnglishTyped(i);
      i += 1;
      if (i > ENGLISH_TEXT.length) {
        clearInterval(timer);
        setStep('urdu');
      }
    }, 95);
    return () => clearInterval(timer);
  }, []);

  // Step 2: Urdu typing (English stays visible)
  useEffect(() => {
    if (step !== 'urdu') return;
    let i = 0;
    const timer = setInterval(() => {
      setUrduTyped(i);
      i += 1;
      if (i > URDU_TEXT.length) {
        clearInterval(timer);
        setStep('complete');
      }
    }, 75);
    return () => clearInterval(timer);
  }, [step]);

  // Progress bar smooth update without excessive re-renders
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 1) {
          clearInterval(timer);
          return 1;
        }
        return Math.min(1, p + 0.045);
      });
    }, 90);
    return () => clearInterval(timer);
  }, []);

  // Complete -> haptic + navigate
  useEffect(() => {
    if (step !== 'complete') return;
    const timer = setTimeout(() => {
      triggerHaptic('success');
      onComplete();
    }, 350);
    return () => clearTimeout(timer);
  }, [step, onComplete]);

  const englishText = ENGLISH_TEXT.slice(0, englishTyped);
  const urduText = URDU_TEXT.slice(0, urduTyped);

  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const urduColor = isDark ? '#F1F5F9' : '#1E293B';

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Top ambient aurora glow */}
      <View style={styles.auroraContainer}>
        <LinearGradient
          colors={['rgba(14,165,233,0.14)', 'rgba(99,102,241,0.12)', 'rgba(16,185,129,0.10)', 'transparent']}
          style={styles.auroraGlow}
        />
      </View>

      {/* Centered ChatScreen Orbital Gradient Ring around Sparkles Badge */}
      <View style={styles.orbitalWrap}>
        <RNAnimated.View
          style={[
            styles.orbitalRingWrap,
            { transform: [{ rotate: orbitSpin }] },
          ]}
        >
          <Svg width={76} height={76}>
            <Defs>
              <SvgLinearGradient id="splash-orbital-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#0EA5E9" />
                <Stop offset="50%" stopColor="#6366F1" />
                <Stop offset="85%" stopColor="#10B981" />
                <Stop offset="100%" stopColor="transparent" />
              </SvgLinearGradient>
            </Defs>
            <Circle
              cx={38}
              cy={38}
              r={33}
              stroke="url(#splash-orbital-ring)"
              strokeWidth={4}
              fill="none"
              strokeDasharray="142 66"
              strokeLinecap="round"
            />
          </Svg>
        </RNAnimated.View>

        <View
          style={[
            styles.avatarInner,
            {
              backgroundColor: isDark
                ? 'rgba(14,165,233,0.15)'
                : 'rgba(14,165,233,0.10)',
            },
          ]}
        >
          <Sparkles
            size={26}
            color={isDark ? '#38BDF8' : '#0284C7'}
            strokeWidth={2}
          />
        </View>
      </View>

      {/* Typing container - both visible */}
      <View style={styles.typingContainer}>
        <Text style={[styles.typingText, { color: textColor }]}>{englishText}</Text>
        {(step === 'urdu' || step === 'complete') && (
          <Text style={[styles.urduFont, { color: urduColor, marginTop: 10 }]}>
            {urduText}
          </Text>
        )}
      </View>

      {/* Google Wavy Progress Bar */}
      <View style={styles.progressContainer}>
        <WavyProgressBar
          progress={progress}
          width={220}
          height={20}
          isDark={isDark}
          active={progress < 1}
        />
        {progress < 1 && (
          <Text style={[styles.progressText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
            {Math.round(progress * 100)}%
          </Text>
        )}
      </View>

      {/* Footer always visible */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
          Made by Hamza
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auroraContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  auroraGlow: {
    flex: 1,
  },
  orbitalWrap: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 24,
  },
  orbitalRingWrap: {
    position: 'absolute',
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingContainer: {
    marginTop: 16,
    marginBottom: 32,
    width: '100%',
    alignItems: 'center',
    minHeight: 110,
  },
  typingText: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  urduFont: {
    fontFamily: 'NotoNastaliqUrdu-Bold',
    fontSize: 34,
    lineHeight: 62,
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    maxWidth: 260,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
