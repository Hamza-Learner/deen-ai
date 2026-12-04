/**
 * DashboardScreen — Flagship Edition
 * 
 * Spec:
 * - Top bar: Corpus Ready pill → DatabaseSetup + Light/Dark toggle + Notification bell
 * - Hero Greeting: "Assalamualaikum, Hamza" with gradient name accent + formatted date
 * - Glowing Omnibar Ask Pill: gradient border, sparkle icon, gradient arrow → Chat
 * - Interactive Spotlight: topic pills (Quran/Namaz/Zakat/Wudu) + morphing spotlight card
 * - Daily Inspiration: Verse | Hadith segmented pill, RTL Arabic (Amiri/Noto Nastaliq), translation, source
 * - Continue Thread: top 2 recent chats + "All Sessions" link
 * - Zero emojis — lucide-react-native vector icons
 * - Staggered spring entrance (springRise, 60-70ms delays)
 */
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StatusBar,
  Dimensions,
  Platform,
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Droplets,
  Sun,
  Moon,
  Bell,
  Sparkles,
  ArrowRight,
  ChevronRight,
} from 'lucide-react-native';
import { useTheme, triggerHaptic, useThemedStyles } from '../theme/ThemeProvider';
import {
  Surface,
  Card,
  Badge,
  PremiumButton,
} from '../components/ui';
import { dbService } from '../services/databaseService';
import { databaseDownloadService } from '../services/databaseDownloadService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

const SPOTLIGHT_TOPICS = [
  {
    id: 'quran',
    label: 'Quran',
    title: 'Quran & Tafsir',
    subtitle: '114 Surahs • Verified classical exegesis',
    prompt: 'Explain Surah Al-Kahf virtues and key lessons',
    accent: 'sky',
    icon: BookOpen,
  },
  {
    id: 'namaz',
    label: 'Namaz',
    title: 'Prayer & Sunnah',
    subtitle: 'Fard, Wajib & step-by-step postures',
    prompt: 'What are the Fard acts of Namaz?',
    accent: 'emerald',
    icon: Compass,
  },
  {
    id: 'zakat',
    label: 'Zakat',
    title: 'Zakat & Nisab',
    subtitle: 'Gold, silver & annual calculation rules',
    prompt: 'What is the Zakat nisab for gold?',
    accent: 'indigo',
    icon: HeartHandshake,
  },
  {
    id: 'wudu',
    label: 'Wudu',
    title: 'Purification Guide',
    subtitle: '4 Fard acts & Sunnah sequence',
    prompt: 'How to perform Wudu step by step?',
    accent: 'cyan',
    icon: Droplets,
  },
];

const ACCENT_CONFIG = {
  sky: { from: '#38BDF8', via: '#818CF8', to: '#10B981', pillText: '#38BDF8', border: 'rgba(56,189,248,0.30)' },
  emerald: { from: '#10B981', via: '#059669', to: '#38BDF8', pillText: '#10B981', border: 'rgba(16,185,129,0.30)' },
  indigo: { from: '#818CF8', via: '#6366F1', to: '#38BDF8', pillText: '#818CF8', border: 'rgba(129,140,248,0.30)' },
  cyan: { from: '#06B6D4', via: '#0891B2', to: '#818CF8', pillText: '#06B6D4', border: 'rgba(6,182,212,0.30)' },
};

const DAILY_CONTENT = {
  verse: {
    arabic: 'وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ',
    trans: 'And We have not sent you, [O Muhammad], except as a mercy to the worlds.',
    ref: 'Surah Al-Anbiya 21:107',
  },
  hadith: {
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ',
    trans: 'Whoever follows a path in pursuit of knowledge, Allah will make easy for him a path to Paradise.',
    ref: 'Sahih Muslim 2699',
  },
};

export default function DashboardScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useThemedStyles((c) => ({
    container: { flex: 1, backgroundColor: c.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: STATUS_BAR_HEIGHT + 8,
      paddingBottom: 12,
      backgroundColor: c.surfaceElevated,
      borderBottomWidth: 1,
      borderBottomColor: c.outline,
    },
    corpusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.success,
      backgroundColor: 'rgba(16, 185, 129, 0.10)',
    },
    corpusText: {
      fontSize: 12,
      fontWeight: '700',
      color: c.success,
    },
    topRightGroup: {
      flexDirection: 'row',
      gap: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 16,
      backgroundColor: c.surfaceContainerHigh,
      borderWidth: 1,
      borderColor: c.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hero: {
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    greeting: {
      fontSize: 28,
      fontWeight: '800',
      color: c.onSurface,
      lineHeight: 40,
      letterSpacing: -1,
    },
    nameSpan: {
      color: c.primary,
    },
    dateText: {
      fontSize: 13,
      color: c.onSurfaceVariant,
      marginTop: 4,
    },
    omnibar: {
      marginHorizontal: 16,
      marginBottom: 20,
    },
    omnibarGradient: {
      padding: 1.5,
      borderRadius: 32,
      backgroundColor: colors.isDark
        ? 'rgba(56, 189, 248, 0.50)'
        : 'rgba(56, 189, 248, 0.40)',
    },
    omnibarCard: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: colors.isDark ? colors.surfaceContainer : '#FFFFFF',
      borderRadius: 30,
      overflow: 'hidden',
    },
    omnibarText: {
      flex: 1,
      fontSize: 15,
      fontWeight: '500',
      color: colors.onSurface,
      marginLeft: 10,
    },
    spotlightSection: {
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    spotlightPills: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },
    spotlightCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderRadius: 28,
      borderWidth: 1,
      minHeight: 100,
    },
    spotlightCardContent: {
      flex: 1,
    },
    spotlightBadge: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1,
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    spotlightTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: c.onSurface,
      marginBottom: 4,
    },
    spotlightSubtitle: {
      fontSize: 13,
      color: c.onSurfaceVariant,
    },
    spotlightIcon: {
      width: 48,
      height: 48,
      borderRadius: 22,
      backgroundColor: 'rgba(0,0,0,0.20)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.10)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    dailyCard: {
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    dailyCardWrapper: {
      padding: 16,
      borderRadius: 28,
      borderWidth: 1,
    },
    dailySegmented: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    dailySegmentBtn: {
      px: 13,
      py: 9,
      borderRadius: 20,
      fontSize: 12,
      fontWeight: '600',
    },
    dailyRef: {
      fontSize: 11,
      fontWeight: '600',
      color: c.primary,
      marginBottom: 10,
    },
    dailyArabic: {
      fontSize: 20,
      lineHeight: 30,
      marginBottom: 8,
    },
    dailyTrans: {
      fontSize: 14,
      lineHeight: 20,
      color: c.onSurfaceVariant,
    },
    continueSection: {
      paddingHorizontal: 16,
      marginBottom: 24,
    },
    continueHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    continueLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: c.onSurfaceVariant,
    },
    continueLink: {
      fontSize: 12,
      fontWeight: '600',
      color: c.tertiary,
    },
    continueCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      borderRadius: 20,
      borderWidth: 1,
      marginBottom: 8,
      backgroundColor: c.surfaceContainer,
    },
    continueCardInfo: {
      flex: 1,
      marginRight: 8,
    },
    continueTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: c.onSurface,
    },
    continueTime: {
      fontSize: 11,
      color: c.onSurfaceVariant,
      marginTop: 2,
    },
  }));

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [dailyTab, setDailyTab] = useState('verse');
  const [dbStatus, setDbStatus] = useState('checking');
  const [recentChats, setRecentChats] = useState([]);
  const mounted = useRef(false);

  const activeTopic = SPOTLIGHT_TOPICS[spotlightIdx];
  const accent = ACCENT_CONFIG[activeTopic.accent];

  // Staggered entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim1 = useRef(new Animated.Value(18)).current;
  const slideAnim2 = useRef(new Animated.Value(18)).current;
  const slideAnim3 = useRef(new Animated.Value(18)).current;
  const slideAnim4 = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    mounted.current = true;
    checkDbStatus();
    loadRecentChats();

    // Staggered spring entrance
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(slideAnim1, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      Animated.timing(slideAnim2, { toValue: 0, duration: 450, useNativeDriver: true }).start();
    }, 65);

    setTimeout(() => {
      Animated.timing(slideAnim3, { toValue: 0, duration: 450, useNativeDriver: true }).start();
    }, 130);

    setTimeout(() => {
      Animated.timing(slideAnim4, { toValue: 0, duration: 450, useNativeDriver: true }).start();
    }, 195);
  }, []);

  const checkDbStatus = useCallback(async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    setDbStatus(ready ? 'ready' : 'missing');
  }, []);

  const loadRecentChats = useCallback(async () => {
    try {
      const chats = await dbService.getConversations();
      setRecentChats(chats.slice(0, 2));
    } catch (e) {
      setRecentChats([]);
    }
  }, []);

  const handleOpenDatabase = () => {
    triggerHaptic('tap');
    navigation.navigate('DatabaseSetup');
  };

  const handleToggleTheme = () => {
    triggerHaptic('tap');
    toggleTheme();
  };

  const handleAsk = () => {
    triggerHaptic('send');
    navigation.navigate('Chat');
  };

  const handleSpotlightPress = (topic) => {
    triggerHaptic('tap');
    setSpotlightIdx(SPOTLIGHT_TOPICS.findIndex((t) => t.id === topic.id));
  };

  const handleSpotlightCardPress = () => {
    triggerHaptic('send');
    navigation.navigate('Chat', { initialQuestion: activeTopic.prompt });
  };

  const handleOpenSession = (chat) => {
    triggerHaptic('tap');
    navigation.navigate('Chat', { conversationId: chat.id, title: chat.title });
  };

  const handleAllSessions = () => {
    triggerHaptic('tap');
    navigation.navigate('Chat');
  };

  const getSectionStyle = (anim, delay) => {
    return {
      opacity: fadeAnim,
      transform: [{ translateY: anim.interpolate({ inputRange: [18, 0], outputRange: [18, 0] }) }],
    };
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />

      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleOpenDatabase}
          activeOpacity={0.8}
          style={styles.corpusPill}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
          <Text style={styles.corpusText}>
            {dbStatus === 'ready' ? 'Corpus Ready • 964 MB' : 'Download Required'}
          </Text>
        </TouchableOpacity>
        <View style={styles.topRightGroup}>
          <TouchableOpacity
            onPress={handleToggleTheme}
            activeOpacity={0.8}
            style={styles.iconButton}
          >
            {isDark ? (
              <Sun size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
            ) : (
              <Moon size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('tap');
            }}
            activeOpacity={0.8}
            style={styles.iconButton}
          >
            <Bell size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      >
        {/* Hero Greeting */}
        <Animated.View
          style={[
            { paddingHorizontal: 16, marginBottom: 16 },
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim1 }],
            },
          ]}
        >
          <Text style={[styles.greeting, { animationDelay: '0.02s' }]}>
            Assalamualaikum,{' '}
            <Text style={[styles.nameSpan, { fontWeight: '800' }]}>Hamza</Text>
          </Text>
          <Text style={[styles.dateText, { animationDelay: '0.05s' }]}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </Animated.View>

        {/* Glowing Omnibar Ask Pill */}
        <Animated.View
          style={[
            { marginHorizontal: 16, marginBottom: 20 },
            { opacity: fadeAnim, transform: [{ translateY: slideAnim2 }] },
          ]}
        >
          <TouchableOpacity onPress={handleAsk} activeOpacity={0.95}>
            <View style={styles.omnibarGradient}>
              <View style={styles.omnibarCard}>
                <Sparkles size={20} color={colors.primary} strokeWidth={2} />
                <Text style={styles.omnibarText}>
                  Ask anything in English, Urdu, or Arabic…
                </Text>
                <BlurView style={{ width: 44, height: 44, borderRadius: 22 }} intensity={10}>
                  <TouchableOpacity
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: 'rgba(56, 189, 248, 0.9)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowRight size={20} color='#FFFFFF' strokeWidth={2.5} />
                  </TouchableOpacity>
                </BlurView>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Interactive Spotlight Section */}
        <Animated.View
          style={[
            { paddingHorizontal: 16, marginBottom: 16 },
            { opacity: fadeAnim, transform: [{ translateY: slideAnim3 }] },
          ]}
        >
          <View style={styles.spotlightPills}>
            {SPOTLIGHT_TOPICS.map((t, i) => {
              const active = i === spotlightIdx;
              const ac = ACCENT_CONFIG[t.accent];
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => handleSpotlightPress(t)}
                  activeOpacity={0.9}
                  style={[
                    styles.spotlightPill,
                    active
                      ? {
                          backgroundColor: 'rgba(56, 189, 248, 0.20)',
                          borderColor: ac.border,
                          color: ac.pillText,
                        }
                      : {
                          backgroundColor: colors.isDark ? '#161925' : '#EAEFF8',
                          borderColor: colors.outline,
                          color: colors.onSurfaceVariant,
                        },
                  ]}
                >
                  {t.label}
                </TouchableOpacity>
              );
            })}
          </View>

          <Animated.View
            style={[
              styles.spotlightCard,
              {
                borderColor: accent.border,
                opacity: fadeAnim,
                transform: [{ translateX: slideAnim4.interpolate({ inputRange: [10, 0], outputRange: [10, 0] }) }],
              },
            ]}
          >
            <View style={styles.spotlightCardContent}>
              <Text style={[styles.spotlightBadge, { color: accent.pillText }]}>
                Interactive Spotlight
              </Text>
              <Text style={[styles.spotlightTitle, { color: colors.onSurface }]}>
                {activeTopic.title}
              </Text>
              <Text style={[styles.spotlightSubtitle, { color: colors.onSurfaceVariant }]}>
                {activeTopic.subtitle}
              </Text>
            </View>
            <View style={[styles.spotlightIcon, { backgroundColor: 'rgba(0,0,0,0.20)' }]}>
              <activeTopic.icon size={22} color={accent.pillText} strokeWidth={2} />
            </View>
          </Animated.View>
        </Animated.View>

        {/* Daily Inspiration Card */}
        <Animated.View
          style={[
            { paddingHorizontal: 16, marginBottom: 16 },
            { opacity: fadeAnim, transform: [{ translateY: slideAnim4 }] },
          ]}
        >
          <View style={[styles.dailyCardWrapper, { borderColor: colors.outline, backgroundColor: colors.isDark ? colors.surfaceContainer : '#FFFFFF' }]}>
            <View style={styles.dailySegmented}>
              <TouchableOpacity
                onPress={() => setDailyTab('verse')}
                activeOpacity={0.8}
                style={[
                  styles.dailySegmentBtn,
                  dailyTab === 'verse'
                    ? { backgroundColor: colors.isDark ? '#1E2333' : '#FFFFFF', color: colors.onSurface }
                    : { color: colors.onSurfaceVariant },
                ]}
              >
                Daily Verse
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setDailyTab('hadith')}
                activeOpacity={0.8}
                style={[
                  styles.dailySegmentBtn,
                  dailyTab === 'hadith'
                    ? { backgroundColor: colors.isDark ? '#1E2333' : '#FFFFFF', color: colors.onSurface }
                    : { color: colors.onSurfaceVariant },
                ]}
              >
                Hadith
              </TouchableOpacity>
            </View>

            <Text style={styles.dailyRef}>
              {DAILY_CONTENT[dailyTab].ref}
            </Text>

            <Text
              style={[
                styles.dailyArabic,
                { color: colors.onSurface, fontFamily: 'Amiri' },
              ]}
            >
              {DAILY_CONTENT[dailyTab].arabic}
            </Text>
            <Text style={styles.dailyTrans}>
              {DAILY_CONTENT[dailyTab].trans}
            </Text>
          </View>
        </Animated.View>

        {/* Continue Thread */}
        <View style={styles.continueSection}>
          <View style={styles.continueHeader}>
            <Text style={styles.continueLabel}>Continue Thread</Text>
            <TouchableOpacity onPress={handleAllSessions} activeOpacity={0.8}>
              <Text style={styles.continueLink}>All Sessions</Text>
            </TouchableOpacity>
          </View>
          {recentChats.length > 0 ? (
            recentChats.map((chat) => (
              <TouchableOpacity
                key={chat.id}
                onPress={() => handleOpenSession(chat)}
                activeOpacity={0.9}
                style={styles.continueCard}
              >
                <View style={styles.continueCardInfo}>
                  <Text style={styles.continueTitle}>{chat.title}</Text>
                  <Text style={styles.continueTime}>
                    {new Date(chat.updated_at).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
              </TouchableOpacity>
            ))
          ) : (
            <View style={[styles.continueCard, { justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ color: colors.onSurfaceVariant, fontSize: 13 }}>
                No recent conversations
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 40,
    letterSpacing: -1,
  },
  nameSpan: {
    fontWeight: '800',
  },
  dateText: {
    fontSize: 13,
    marginTop: 4,
  },
  omnibarGradient: {
    padding: 1.5,
    borderRadius: 32,
  },
  omnibarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 30,
    overflow: 'hidden',
  },
  omnibarText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 10,
  },
  spotlightPill: {
    px: 14,
    py: 8,
    borderRadius: 22,
    borderWidth: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  spotlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 28,
    borderWidth: 1,
    minHeight: 100,
  },
  spotlightCardContent: {
    flex: 1,
  },
  spotlightBadge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  spotlightTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  spotlightSubtitle: {
    fontSize: 13,
  },
  spotlightIcon: {
    width: 48,
    height: 48,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyCardWrapper: {
    padding: 16,
    borderRadius: 28,
    borderWidth: 1,
  },
  dailySegmented: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dailySegmentBtn: {
    px: 13,
    py: 9,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '600',
  },
  dailyRef: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 10,
  },
  dailyArabic: {
    fontSize: 20,
    lineHeight: 30,
    marginBottom: 8,
  },
  dailyTrans: {
    fontSize: 14,
    lineHeight: 20,
  },
  continueSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  continueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  continueLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  continueLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 8,
  },
  continueCardInfo: {
    flex: 1,
    marginRight: 8,
  },
  continueTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  continueTime: {
    fontSize: 11,
    marginTop: 2,
  },
});
