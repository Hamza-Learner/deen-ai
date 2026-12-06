/**
 * DashboardScreen - Home Tab
 * Material 3 Expressive - Light theme default
 * Features:
 * - SafeAreaView header with status bar padding
 * - Staggered M3 Expressive spring entrance
 * - Corpus Ready pill (real dbDownloadService.isDatabaseReady())
 * - Light/Dark toggle + Notification bell
 * - Greeting "Assalamualaikum, Seeker" + date
 * - Glowing Omnibar Ask Pill → Chat
 * - Spotlight pills (Quran, Namaz, Zakat, Wudu) → morph card → Chat with prompt
 * - Daily Verse card (Quran-only, AlQuran Cloud API + 1hr AsyncStorage cache)
 * - Continue Thread (real dbService.getConversations(), top 2 + All Sessions)
 * - Zero hardcoded mock data, zero emojis, lucide icons
 * - Theme-aware colors (no white-on-white in light theme)
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  InteractionManager,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { WavyProgressBar } from '../components/WavyProgressBar';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Droplets,
  Sun,
  Moon,
  Bell,
  Search,
  ChevronRight,
  Play,
  CheckCircle2,
} from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SPOTLIGHT_CATEGORIES = [
  { id: 'quran', label: 'Quran', icon: BookOpen, color: '#10B981', prompt: 'Tell me about the Quran' },
  { id: 'namaz', label: 'Namaz', icon: Compass, color: '#0EA5E9', prompt: 'How to perform Namaz' },
  { id: 'zakat', label: 'Zakat', icon: HeartHandshake, color: '#6366F1', prompt: 'What is Zakat nisab' },
  { id: 'wudu', label: 'Wudu', icon: Droplets, color: '#10B981', prompt: 'Steps of Wudu' },
];

interface Conversation {
  id: string;
  title: string;
  updated_at: string | number;
}

interface CachedAyah {
  arabic: string;
  translation: string;
  reference: string;
  fetchedAt: number;
}

const DAILY_VERSE_CACHE_KEY = '@deenai_hourly_ayah';

const FALLBACK_VERSE = {
  arabic: 'وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ',
  translation: 'And We have not sent you, [O Muhammad], except as a mercy to the worlds.',
  reference: 'Surah Al-Anbiya 21:107',
  fetchedAt: 0,
};

export default function DashboardScreen({ navigation }: { navigation: any }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const [dbReady, setDbReady] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [verse, setVerse] = useState<CachedAyah | null>(null);
  const [verseLoading, setVerseLoading] = useState(false);
  const [activeSpotlight, setActiveSpotlight] = useState<typeof SPOTLIGHT_CATEGORIES[0]>(SPOTLIGHT_CATEGORIES[0]);

  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 12;

  // Staggered entrance animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const greetingOpacity = useSharedValue(0);
  const omnibarOpacity = useSharedValue(0);
  const omnibarTranslateY = useSharedValue(20);
  const spotlightOpacity = useSharedValue(0);
  const verseCardOpacity = useSharedValue(0);
  const verseCardTranslateY = useSharedValue(30);
  const continueOpacity = useSharedValue(0);

  const loadVerse = useCallback(async () => {
    try {
      setVerseLoading(true);
      const cachedRaw = await AsyncStorage.getItem(DAILY_VERSE_CACHE_KEY);
      const now = Date.now();

      if (cachedRaw) {
        const cached: CachedAyah = JSON.parse(cachedRaw);
        if (now - cached.fetchedAt < 3600000) {
          setVerse(cached);
          setVerseLoading(false);
          return;
        }
      }

      // Fetch random Ayah from AlQuran Cloud API with 5s timeout
      const ayahNum = Math.floor(Math.random() * 6236) + 1;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${ayahNum}/editions/quran-uthmani,en.sahih`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      const data = await res.json();

      if (data && data.data && data.data.length >= 2) {
        const ayah = {
          arabic: data.data[0].text,
          translation: data.data[1].text,
          reference: `Surah ${data.data[0].surah.englishName} ${data.data[0].surah.number}:${data.data[0].numberInSurah}`,
          fetchedAt: now,
        };
        await AsyncStorage.setItem(DAILY_VERSE_CACHE_KEY, JSON.stringify(ayah));
        setVerse(ayah);
      } else {
        setVerse(FALLBACK_VERSE);
      }
    } catch (error) {
      console.error('Verse fetch error:', error);
      setVerse(FALLBACK_VERSE);
    } finally {
      setVerseLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const { databaseDownloadService } = require('../services/databaseDownloadService');
        const ready = await databaseDownloadService.isDatabaseReady();
        setDbReady(ready);
        const { dbService } = require('../services/databaseService');
        const convs = await dbService.getConversations();
        setConversations(convs);
        if (ready && !dbService.indexLoaded) {
          InteractionManager.runAfterInteractions(() => {
            setTimeout(() => {
              dbService.buildIndex(undefined, { background: true }).catch(() => {});
            }, 2200);
          });
        }
      } catch (error) {
        console.error('Dashboard load error:', error);
      }
      loadVerse();
    };
    loadData();
    const unsub = navigation?.addListener?.('focus', async () => {
      try {
        const { dbService } = require('../services/databaseService');
        const convs = await dbService.getConversations();
        setConversations(convs);
      } catch {}
    });
    return unsub;
  }, [loadVerse, navigation]);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withSpring(1, { stiffness: 300, damping: 30 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    greetingOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    omnibarOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    omnibarTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
    spotlightOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
    verseCardOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
    verseCardTranslateY.value = withDelay(500, withSpring(0, { stiffness: 300, damping: 30 }));
    continueOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));
  }, []);

  const spotlight = useMemo(() => activeSpotlight, [activeSpotlight]);
  const SpotIcon = spotlight.icon;

  const handleSpotlightPress = useCallback((cat: typeof SPOTLIGHT_CATEGORIES[0]) => {
    triggerHaptic('buttonPress');
    setActiveSpotlight(cat);
    navigation.navigate('Chat', { initialQuestion: cat.prompt });
  }, [navigation]);

  const handleOmnibarPress = useCallback(() => {
    triggerHaptic('sendMessage');
    navigation.navigate('Chat');
  }, [navigation]);

  const handleChatPress = useCallback((id: string) => {
    triggerHaptic('buttonPress');
    navigation.navigate('Chat', { conversationId: id });
  }, [navigation]);

  const handleCorpusPress = useCallback(() => {
    navigation.navigate('DatabaseSetup');
    triggerHaptic('buttonPress');
  }, [navigation]);

  const handleThemeToggle = useCallback(() => {
    toggleTheme();
    triggerHaptic('toggle');
  }, [toggleTheme]);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const greetingStyle = useAnimatedStyle(() => ({
    opacity: greetingOpacity.value,
  }));

  const omnibarStyle = useAnimatedStyle(() => ({
    opacity: omnibarOpacity.value,
    transform: [{ translateY: omnibarTranslateY.value }],
  }));

  const spotlightStyle = useAnimatedStyle(() => ({
    opacity: spotlightOpacity.value,
  }));

  const verseCardStyle = useAnimatedStyle(() => ({
    opacity: verseCardOpacity.value,
    transform: [{ translateY: verseCardTranslateY.value }],
  }));

  const continueStyle = useAnimatedStyle(() => ({
    opacity: continueOpacity.value,
  }));

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';
  const cardBg = isDark ? '#0F111A' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <Animated.View style={[styles.header, { paddingTop: statusBarHeight }, headerStyle]}>
          <View style={styles.headerRow}>
            {/* Corpus pill */}
            <TouchableOpacity
              style={styles.corpusPill}
              onPress={handleCorpusPress}
              onPressIn={() => triggerHaptic('buttonPress')}
            >
              <View style={styles.corpusPillLeft}>
                <CheckCircle2 size={14} color={dbReady ? '#10B981' : '#0EA5E9'} strokeWidth={2} />
                <Animated.Text style={[styles.corpusPillText, { color: dbReady ? '#10B981' : '#0EA5E9' }]}>
                  {dbReady ? 'Corpus Ready • 964 MB' : 'Setup Required'}
                </Animated.Text>
              </View>
              <ChevronRight size={12} color={mutedColor} strokeWidth={2} />
            </TouchableOpacity>

            <View style={styles.headerSpacer} />

            {/* Right actions */}
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.themeToggle}
                onPress={handleThemeToggle}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                {isDark ? (
                  <Sun size={20} color={mutedColor} strokeWidth={2} />
                ) : (
                  <Moon size={20} color={mutedColor} strokeWidth={2} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.notificationButton}
                onPress={() => { triggerHaptic('buttonPress'); }}
              >
                <Bell size={20} color={mutedColor} strokeWidth={2} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Greeting */}
          <View style={styles.greetingContainer}>
            <Animated.Text style={[styles.greeting, greetingStyle, { color: textColor }]}>
              Assalamualaikum,{' '}
              <Text style={[styles.greetingAccent, { color: colors.primary }]}>Seeker</Text>
            </Animated.Text>
            <Animated.Text style={[styles.date, greetingStyle, { color: mutedColor }]}>{dateStr}</Animated.Text>
          </View>
        </Animated.View>

        {/* Glowing Omnibar Ask Pill */}
        <Animated.View style={[styles.omnibarContainer, omnibarStyle]}>
          <TouchableOpacity
            style={[styles.omnibarPill, { backgroundColor: colors.surfaceContainer, borderColor: colors.outline }]}
            onPress={handleOmnibarPress}
            onPressIn={() => triggerHaptic('buttonPress')}
          >
            <Search size={18} color={mutedColor} strokeWidth={2} />
            <Text style={[styles.omnibarText, { color: mutedColor }]}>Ask anything in English, Urdu, or Arabic...</Text>
            <Play size={18} color={colors.primary} strokeWidth={2} />
          </TouchableOpacity>
        </Animated.View>

        {/* Spotlight */}
        <Animated.View style={[styles.section, spotlightStyle]}>
          <View style={styles.sectionHeader}>
            <Animated.Text style={[styles.sectionTitle, { color: textColor }]}>Spotlight</Animated.Text>
          </View>
          <View style={styles.pillRow}>
            {SPOTLIGHT_CATEGORIES.map((cat) => {
              const active = activeSpotlight.id === cat.id;
              const PillIcon = cat.icon;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.spotlightPill,
                    active && {
                      backgroundColor: `${cat.color}15`,
                      borderColor: `${cat.color}45`,
                    },
                  ]}
                  onPress={() => handleSpotlightPress(cat)}
                >
                  <PillIcon size={16} color={active ? cat.color : mutedColor} strokeWidth={2} />
                  <Animated.Text style={[styles.pillLabel, { color: active ? cat.color : mutedColor, fontWeight: active ? '700' : '500' }]}>{cat.label}</Animated.Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Morphing spotlight card */}
          <View style={[styles.spotlightCard, { borderLeftWidth: 4, borderLeftColor: spotlight.color }]}>
            <View style={styles.spotlightCardContent}>
              <SpotIcon size={24} color={spotlight.color} strokeWidth={2} />
            </View>
            <View style={styles.spotlightCardText}>
              <Animated.Text style={[styles.spotlightTitle, { color: textColor }]}>{spotlight.label}</Animated.Text>
              <Animated.Text style={[styles.spotlightSubtitle, { color: mutedColor }]}>Tap to explore {spotlight.label.toLowerCase()}</Animated.Text>
            </View>
          </View>
        </Animated.View>

        {/* Daily Verse Card (Quran-only) */}
        <Animated.View style={[styles.dailyCard, verseCardStyle]}>
          <View style={styles.dailyHeader}>
            <BookOpen size={20} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.dailyTitle, { color: textColor }]}>Daily Verse</Text>
            <Text style={[styles.dailyRef, { color: colors.primary }]}>{verse?.reference || 'Surah Al-Anbiya 21:107'}</Text>
          </View>
          {verseLoading ? (
            <View style={styles.verseLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : verse ? (
            <View style={styles.dailyContent}>
              <Text style={[styles.dailyArabic, { fontFamily: 'Amiri-Regular', color: textColor }]}>{verse.arabic}</Text>
              <Text style={[styles.dailyTranslation, { color: mutedColor }]}>{verse.translation}</Text>
            </View>
          ) : null}
        </Animated.View>

        {/* Continue Thread */}
        <Animated.View style={[styles.section, continueStyle]}>
          <View style={styles.sectionHeader}>
            <Animated.Text style={[styles.sectionTitle, { color: textColor }]}>Continue Thread</Animated.Text>
            <TouchableOpacity style={styles.viewAllButton} onPress={() => { navigation.navigate('Chat'); triggerHaptic('buttonPress'); }}>
              <Animated.Text style={styles.viewAllText}>All Sessions</Animated.Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2} />
            </TouchableOpacity>
          </View>
          <View style={styles.chatList}>
            {conversations.slice(0, 2).map((chat) => (
              <TouchableOpacity
                key={chat.id}
                style={styles.chatItem}
                onPress={() => handleChatPress(chat.id)}
              >
                <View style={styles.chatContent}>
                  <Animated.Text style={[styles.chatTitle, { color: textColor }]}>{chat.title}</Animated.Text>
                  <Animated.Text style={[styles.chatMeta, { color: mutedColor }]}>{new Date(chat.updated_at).toLocaleDateString()}</Animated.Text>
                </View>
                <ChevronRight size={16} color={mutedColor} strokeWidth={2} />
              </TouchableOpacity>
            ))}
            {conversations.length === 0 && (
              <View style={styles.emptyContinue}>
                <Animated.Text style={[styles.emptyContinueText, { color: mutedColor }]}>No recent chats</Animated.Text>
              </View>
            )}
          </View>
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  corpusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    alignSelf: 'flex-start',
  },
  corpusPillLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  corpusPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  headerSpacer: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  greetingContainer: {
    marginTop: 12,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 4,
  },
  greetingAccent: {
    fontWeight: '800',
  },
  date: {
    fontSize: 14,
    fontWeight: '400',
  },
  omnibarContainer: {
    marginHorizontal: 16,
    marginTop: 20,
  },
  omnibarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 9999,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  omnibarText: {
    flex: 1,
    marginHorizontal: 10,
    fontSize: 15,
    fontWeight: '500',
  },
  section: {
    marginHorizontal: 16,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10B981',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  spotlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  pillLabel: {
    fontSize: 13,
  },
  spotlightCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    overflow: 'hidden',
  },
  spotlightCardContent: {
    flex: 1,
  },
  spotlightCardText: {
    flex: 1,
  },
  spotlightTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  spotlightSubtitle: {
    fontSize: 13,
    fontWeight: '400',
  },
  dailyCard: {
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  dailyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  dailyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  dailyRef: {
    fontSize: 13,
    fontWeight: '600',
  },
  dailyContent: {
    alignItems: 'center',
  },
  dailyArabic: {
    fontSize: 22,
    textAlign: 'center',
    lineHeight: 44,
    paddingTop: 10,
    paddingBottom: 6,
    textAlignVertical: 'center',
    marginBottom: 12,
  },
  dailyTranslation: {
    fontSize: 15,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  dailyReference: {
    fontSize: 12,
    fontWeight: '500',
  },
  verseLoading: {
    padding: 20,
    alignItems: 'center',
  },
  chatList: {
    gap: 10,
  },
  chatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  chatContent: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  chatMeta: {
    fontSize: 12,
    fontWeight: '400',
  },
  emptyContinue: {
    padding: 24,
    alignItems: 'center',
  },
  emptyContinueText: {
    fontSize: 14,
  },
  bottomSpacer: {
    height: 100,
  },
});
