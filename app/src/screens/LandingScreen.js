/**
 * LandingScreen - Elegant first-time experience
 * Zero emojis - uses Material Icons vector icons
 * Spring-based entrance animations
 */
import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { BookOpen, CheckCircle, Sparkles, Translate, Shield } from 'lucide-react-native';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import {
  EmptyState,
  PremiumButton,
  Surface,
  Badge,
  Divider,
} from '../components/ui';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function LandingScreen({ navigation }) {
  const { colors, isDark } = useTheme();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleGetStarted = () => {
    triggerHaptic('buttonPress');
    navigation.navigate('Root');
  };

  const fadeStyle = {
    opacity: fadeAnim,
    transform: [{ translateY: slideAnim }],
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 100,
          minHeight: SCREEN_HEIGHT,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View
          style={[
            { marginTop: 60, alignItems: 'center' },
            fadeStyle,
          ]}
        >
          <Surface variant="card" style={styles.brandContainer}>
            <Sparkles size={48} color={colors.primary} strokeWidth={2} style={styles.brandIcon} />
          </Surface>
          <Animated.Text
            style={[
              styles.heroTitle,
              { color: colors.onPrimary },
              fadeStyle,
            ]}
          >
            Deen.ai
          </Animated.Text>
          <Text
            style={[
              styles.heroSubtitle,
              { color: colors.onSurfaceVariant },
              fadeStyle,
            ]}
          >
            Islamic knowledge, powered by intelligence.
          </Text>
        </View>

        {/* Features */}
        <View style={[styles.featuresSection, fadeStyle]}>
          <View style={styles.featureRow}>
            <View style={styles.featureIconBg}>
              <BookOpen size={24} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Verified Islamic Corpus</Text>
              <Text style={styles.featureDesc}>
                215,000+ chunks from authentic sources
              </Text>
            </View>
          </View>
          <Divider />
          <View style={styles.featureRow}>
            <View style={styles.featureIconBg}>
              <CheckCircle size={24} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Source Citations</Text>
              <Text style={styles.featureDesc}>
                Every answer backed by references
              </Text>
            </View>
          </View>
          <Divider />
          <View style={styles.featureRow}>
            <View style={styles.featureIconBg}>
              <Translate size={24} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Multilingual</Text>
              <Text style={styles.featureDesc}>
                Urdu, Roman Urdu, Hindi, English
              </Text>
            </View>
          </View>
        </View>

        {/* CTA */}
        <View style={[styles.ctaSection, fadeStyle]}>
          <Surface variant="card" style={styles.ctaCard}>
            <Badge variant="primary" style={styles.badge}>
              Material 3 Expressive
            </Badge>
            <Text style={styles.ctaTitle}>Ask anything Islamic.</Text>
            <Text style={styles.ctaDesc}>
              Get sourced answers on wudu, namaz, zakat, Quran, Hadith, and fiqh
              — backed by authentic references.
            </Text>
          </Surface>

          <PremiumButton
            title="Get Started"
            onPress={handleGetStarted}
            fullWidth
            style={styles.ctaButton}
          />
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => {}}
            activeOpacity={0.8}
          >
            <Text style={styles.exploreText}>Explore Features</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = {
  brandContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  brandIcon: {},
  heroTitle: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1,
    textAlign: 'center',
    marginBottom: 12,
  },
  heroSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 40,
  },
  featuresSection: {
    marginTop: 40,
    gap: 0,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  featureIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  featureDesc: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginHorizontal: 0,
  },
  ctaSection: {
    marginTop: 50,
    gap: 16,
  },
  ctaCard: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  badge: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  ctaDesc: {
    fontSize: 15,
    color: '#94A3B8',
    lineHeight: 22,
  },
  ctaButton: {
    marginTop: 20,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  exploreText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
};
