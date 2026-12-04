/**
 * DashboardScreen - Home Tab
 * 
 * Material 3 Expressive with bento grid, daily content
 * Features:
 * - Personalized greeting
 * - Daily verse/hadith
 * - Quick action grid
 * - Recent chats
 * - Staggered entrance animations
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, RefreshControl, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import {
  spring,
  defaultTiming,
  defaultSpring,
  slowSpring,
} from '../motion/motion';

const QUICK_ACTIONS = [
  { id: 'namaz', icon: '🕌', label: 'Namaz', color: '#10B981', route: 'Chat' },
  { id: 'dua', icon: '🤲', label: 'Dua', color: '#F59E0B', route: 'Chat' },
  { id: 'zakat', icon: '💰', label: 'Zakat', color: '#3B82F6', route: 'Chat' },
  { id: 'quran', icon: '📖', label: 'Quran', color: '#8B5CF6', route: 'Library' },
  { id: 'hadith', icon: '📜', label: 'Hadith', color: '#EC4899', route: 'Library' },
  { id: 'settings', icon: '⚙️', label: 'Settings', color: '#64748B', route: 'Profile' },
];

const DAILY_CONTENT = {
  verse: {
    arabic: 'وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ',
    translation: 'And We have not sent you, [O Muhammad], except as a mercy to the worlds.',
    reference: 'Surah Al-Anbiya 21:107',
  },
  hadith: {
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ',
    translation: 'Whoever follows a path in pursuit of knowledge, Allah will make easy for him a path to Paradise.',
    reference: 'Sahih Muslim 2699',
  },
};

const RECENT_CHATS = [
  { id: '1', title: 'Zakat nisab for gold', time: '2 hours ago', messages: 4 },
  { id: '2', title: 'How to perform wudu', time: 'Yesterday', messages: 6 },
  { id: '3', title: 'Quran surahs count', time: '2 days ago', messages: 2 },
];

export default function DashboardScreen({ navigation }: { navigation: any }) {
  const { colors, tokens, isDark } = useTheme();
  
  // Animation values using M3 Expressive motion system
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const greetingOpacity = useSharedValue(0);
  const dailyCardOpacity = useSharedValue(0);
  const dailyCardTranslateY = useSharedValue(30);
  const actionsOpacity = useSharedValue(0);
  const chatsOpacity = useSharedValue(0);
  const fabScale = useSharedValue(1);

  // Trigger entrance animations using M3 Expressive motion
  useEffect(() => {
    // Header entrance with expressive spring
    headerOpacity.value = spring(1, {
      scheme: 'expressive',
      type: 'effects',
      speed: 'default',
    });
    headerTranslateY.value = spring(0, {
      scheme: 'expressive',
      type: 'spatial',
      speed: 'default',
    });
    
    // Greeting with default timing
    greetingOpacity.value = defaultTiming(1, 'standard');
    
    // Daily card with default spring
    dailyCardOpacity.value = defaultSpring(1);
    dailyCardTranslateY.value = defaultSpring(0);
    
    // Actions with staggered delay
    actionsOpacity.value = defaultTiming(1, 'standard');
    chatsOpacity.value = defaultTiming(1, 'standard');
    
    // FAB with slow spring for hero moment
    fabScale.value = slowSpring(1);
  }, []);

  const handleActionPress = useCallback((action: typeof QUICK_ACTIONS[0]) => {
    triggerHaptic('buttonPress');
    if (action.route === 'Chat') {
      navigation.navigate('Chat', { initialQuestion: `Tell me about ${action.label.toLowerCase()}` });
    } else {
      navigation.navigate(action.route);
    }
  }, [navigation]);

  const handleChatPress = useCallback((chat: typeof RECENT_CHATS[0]) => {
    triggerHaptic('buttonPress');
    navigation.navigate('Chat', { conversationId: chat.id });
  }, [navigation]);

  const handleFabPress = useCallback(() => {
    triggerHaptic('sendMessage');
    navigation.navigate('Chat');
  }, [navigation]);

  // Animated styles
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const greetingStyle = useAnimatedStyle(() => ({
    opacity: greetingOpacity.value,
  }));

  const dailyCardStyle = useAnimatedStyle(() => ({
    opacity: dailyCardOpacity.value,
    transform: [{ translateY: dailyCardTranslateY.value }],
  }));

  const actionsStyle = useAnimatedStyle(() => ({
    opacity: actionsOpacity.value,
  }));

  const chatsStyle = useAnimatedStyle(() => ({
    opacity: chatsOpacity.value,
  }));

  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {}}
          colors={[colors.primary]}
          progressViewOffset={60}
        />
      }
    >
      {/* Header */}
      <Animated.View style={[styles.header, headerStyle]}>
        <View style={styles.headerContent}>
          <View style={styles.greetingContainer}>
            <Animated.Text style={[styles.greeting, greetingStyle]}>
              Assalamualaikum, Hamza
            </Animated.Text>
            <Animated.Text style={[styles.date, greetingStyle]}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Animated.Text>
          </View>
          
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => triggerHaptic('buttonPress')}
          >
            <Text style={styles.notificationIcon}>🔔</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Daily Content Card */}
      <Animated.View style={[styles.dailyCard, dailyCardStyle]}>
        <View style={styles.dailyTabs}>
          <TouchableOpacity
            style={[{ backgroundColor: colors.primaryContainer }, styles.dailyTab]}
            onPress={() => triggerHaptic('tabSwitch')}
          >
            <Text style={[styles.dailyTabText, { color: colors.onPrimaryContainer }]}>Verse</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dailyTab]}
            onPress={() => triggerHaptic('tabSwitch')}
          >
            <Text style={styles.dailyTabText}>Hadith</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dailyContent}>
          <Animated.Text style={styles.dailyArabic}>{DAILY_CONTENT.verse.arabic}</Animated.Text>
          <Animated.Text style={styles.dailyTranslation}>{DAILY_CONTENT.verse.translation}</Animated.Text>
          <Animated.Text style={styles.dailyReference}>— {DAILY_CONTENT.verse.reference}</Animated.Text>
        </View>
      </Animated.View>

      {/* Quick Actions */}
      <Animated.View style={[styles.section, actionsStyle]}>
        <View style={styles.sectionHeader}>
          <Animated.Text style={styles.sectionTitle}>Quick Actions</Animated.Text>
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => { triggerHaptic('buttonPress'); navigation.navigate('Library'); }}
          >
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionGrid}>
          {QUICK_ACTIONS.map((action, index) => (
            <TouchableOpacity
              key={action.id}
              style={[styles.actionCard, { backgroundColor: `${action.color}15` }]}
              onPress={() => handleActionPress(action)}
              onPressIn={() => { triggerHaptic('buttonPress'); }}
            >
              <View style={[styles.actionIconBg, { backgroundColor: `${action.color}20` }]}>
                <Text style={styles.actionIcon}>{action.icon}</Text>
              </View>
              <Animated.Text style={[styles.actionLabel, { color: action.color }]}>{action.label}</Animated.Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      {/* Recent Chats */}
      <Animated.View style={[styles.section, chatsStyle]}>
        <View style={styles.sectionHeader}>
          <Animated.Text style={styles.sectionTitle}>Recent Chats</Animated.Text>
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => { triggerHaptic('buttonPress'); navigation.navigate('History'); }}
          >
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {RECENT_CHATS.length > 0 ? (
          <View style={styles.chatList}>
            {RECENT_CHATS.map((chat, index) => (
              <TouchableOpacity
                key={chat.id}
                style={styles.chatItem}
                onPress={() => handleChatPress(chat)}
                onPressIn={() => { triggerHaptic('buttonPress'); }}
              >
                <View style={styles.chatContent}>
                  <Animated.Text style={styles.chatTitle}>{chat.title}</Animated.Text>
                  <Animated.Text style={styles.chatMeta}>
                    {chat.time} • {chat.messages} messages
                  </Animated.Text>
                </View>
                <Animated.Text style={styles.chatChevron}>›</Animated.Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Animated.View style={styles.emptyChats}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyTitle}>No chats yet</Text>
            <Text style={styles.emptyDescription}>
              Start your first conversation with Deen.ai
            </Text>
          </Animated.View>
        )}
      </Animated.View>

      {/* Bottom spacing for FAB */}
      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  contentContainer: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  date: {
    fontSize: 14,
    fontWeight: '400',
    color: '#94A3B8',
    marginTop: 4,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationIcon: {
    fontSize: 20,
  },
  dailyCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  dailyTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  dailyTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9999,
    alignItems: 'center',
  },
  dailyTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  dailyContent: {
    alignItems: 'center',
  },
  dailyArabic: {
    fontSize: 18,
    fontWeight: '400',
    textAlign: 'center',
    color: '#F8FAFC',
    lineHeight: 28,
    marginBottom: 12,
    fontFamily: 'NotoNastaliqUrduVariable_400Regular',
  },
  dailyTranslation: {
    fontSize: 15,
    fontWeight: '400',
    textAlign: 'center',
    color: '#E2E8F0',
    lineHeight: 22,
    marginBottom: 8,
  },
  dailyReference: {
    fontSize: 12,
    fontWeight: '500',
    color: '#10B981',
  },
  section: {
    marginHorizontal: 16,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  viewAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  actionCard: {
    width: '45%',
    aspectRatio: 1,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  actionIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 28,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  chatList: {
    gap: 12,
  },
  chatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  chatContent: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  chatMeta: {
    fontSize: 13,
    fontWeight: '400',
    color: '#94A3B8',
  },
  chatChevron: {
    fontSize: 20,
    color: '#64748B',
  },
  emptyChats: {
    alignItems: 'center',
    padding: 40,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 100,
  },
});