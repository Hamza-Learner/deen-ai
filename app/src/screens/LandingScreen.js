import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import {
  COLORS,
  FONT_SIZES,
  TYPOGRAPHY,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  LAYOUT,
} from '../theme/designTokens';
import { EXAMPLE_QUESTIONS } from '../theme/designTokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function LandingScreen({ navigation }) {
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Animate in on mount
  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handleGetStarted = () => {
    navigation.navigate('Root');
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: SPACING.md, paddingBottom: LAYOUT.BOTTOM_TAB_HEIGHT }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginTop: SPACING.xxl, alignItems: 'center' }}>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
            <View
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                borderWidth: 1,
                borderColor: 'rgba(16, 185, 129, 0.2)',
                borderRadius: BORDER_RADIUS.full,
                padding: SPACING.sm,
                alignItems: 'center',
                marginBottom: SPACING.lg,
              }}
            >
              <Text style={{ color: COLORS.primary, fontSize: FONT_SIZES.sm, fontWeight: '700' }}>
                ✨ Material 3 Expressive
              </Text>
            </View>
            <Text
              style={{
                fontFamily: TYPOGRAPHY.fontBold,
                fontSize: FONT_SIZES.xxxl,
                color: COLORS.darkTextPrimary,
                lineHeight: FONT_SIZES.xxxl * 1.05,
                textAlign: 'center',
              }}
            >
              Ask anything<br />
              Islamic.
            </Text>
            <Text
              style={{
                fontFamily: TYPOGRAPHY.fontRegular,
                fontSize: FONT_SIZES.md,
                color: COLORS.darkTextSecondary,
                textAlign: 'center',
                marginTop: SPACING.sm,
                lineHeight: FONT_SIZES.md * 1.6,
              }}
            >
              Get sourced answers on wudu, namaz, zakat, Quran, Hadith, and fiqh — backed by authentic references.
            </Text>
          </Animated.View>
        </View>

        <View style={{ marginTop: SPACING.xl, opacity: fadeAnim }}>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl, backdropFilter: 'blur(20px)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm }}>
              <View style={{ width: 10, height: 10, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary }}>
                Answers from verified Islamic corpus
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm }}>
              <View style={{ width: 10, height: 10, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary }}>
                Source cards with page references
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm }}>
              <View style={{ width: 10, height: 10, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary }}>
                Dark & light themes
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
              <View style={{ width: 10, height: 10, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary }}>
                Spring motion & snackbar feedback
              </Text>
            </View>
          </View>
        </View>

        <View style={{ marginTop: SPACING.xxl, opacity: fadeAnim }}>
          <TouchableOpacity
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: BORDER_RADIUS.full,
              paddingVertical: SPACING.md,
              alignItems: 'center',
              ...SHADOWS.md,
            }}
            onPress={handleGetStarted}
          >
            <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md }}>Get Started</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              marginTop: SPACING.sm,
              backgroundColor: 'transparent',
              borderWidth: 1,
              borderColor: COLORS.darkBorder,
              borderRadius: BORDER_RADIUS.full,
              paddingVertical: SPACING.sm,
              alignItems: 'center',
            }}
            onPress={() => {
              // Placeholder for features
            }}
          >
            <Text style={{ color: COLORS.darkTextSecondary, fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>Explore Features</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
