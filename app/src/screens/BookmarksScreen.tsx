/**
 * BookmarksScreen - Saved Passages & Messages
 * 
 * Material 3 Expressive with:
 * - Tabbed view (Passages, Messages)
 * - Search and filter
 * - Swipe actions
 * - Spring animations
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, RefreshControl, Dimensions, TextInput } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  Easing,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const BOOKMARK_TABS = [
  { id: 'passages', label: 'Passages', icon: '📖' },
  { id: 'messages', label: 'Messages', icon: '💬' },
];

const MOCK_PASSAGES = [
  { id: '1', source: 'quran', title: 'Surah Al-Fatihah', excerpt: 'In the name of Allah, the Entirely Merciful...', topic: 'Opening', date: '2 days ago' },
  { id: '2', source: 'fatawa', title: 'Fatawa-e-Razvia - Mawlid', excerpt: 'The ruling on celebrating Mawlid according to Imam Ahmad Raza Khan...', topic: 'Mawlid', date: '1 week ago' },
  { id: '3', source: 'hadith', title: 'Sahih Bukhari - Intention', excerpt: 'Actions are but by intention...', topic: 'Faith', date: '2 weeks ago' },
];

const MOCK_MESSAGES = [
  { id: '1', text: 'What is the nisab for zakat on gold?', sender: 'user', date: '2 days ago', source: 'fatawa' },
  { id: '2', text: 'The nisab for gold is 7.5 tola (87.48g)...', sender: 'bot', date: '2 days ago', source: 'fatawa' },
  { id: '3', text: 'How to perform wudu correctly?', sender: 'user', date: '1 week ago', source: 'quran' },
];

export default function BookmarksScreen({ navigation }: { navigation: any }) {
  const { colors, tokens, isDark } = useTheme();
  
  const [activeTab, setActiveTab] = useState('passages');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const tabsOpacity = useSharedValue(0);
  const tabsTranslateY = useSharedValue(20);
  const listOpacity = useSharedValue(0);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    tabsOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    tabsTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
    
    listOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
  }, []);

  const filteredPassages = useMemo(() => {
    return MOCK_PASSAGES.filter(p => 
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.excerpt.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const filteredMessages = useMemo(() => {
    return MOCK_MESSAGES.filter(m => 
      m.text.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const handleBookmarkPress = useCallback((item: any) => {
    triggerHaptic('buttonPress');
    navigation.navigate('SourceDetail', { source: item });
  }, [navigation]);

  const handleMessagePress = useCallback((message: any) => {
    triggerHaptic('buttonPress');
    navigation.navigate('Chat', { conversationId: message.id });
  }, [navigation]);

  // Animated styles
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const tabsStyle = useAnimatedStyle(() => ({
    opacity: tabsOpacity.value,
    transform: [{ translateY: tabsTranslateY.value }],
  }));

  const listStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: interpolate(listOpacity.value, [0, 1], [30, 0]) }],
  }));

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    tabsOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    tabsTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
    
    listOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
  }, []);

  const currentItems = activeTab === 'passages' ? MOCK_PASSAGES : MOCK_MESSAGES;
  const filteredItems = activeTab === 'passages' ? filteredPassages : filteredMessages;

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
        <Animated.Text style={styles.headerTitle}>Bookmarks</Animated.Text>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, tabsStyle]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {BOOKMARK_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.tabActive,
              ]}
              onPress={() => {
                setActiveTab(tab.id);
                triggerHaptic('tabSwitch');
              }}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[
                styles.tabLabel,
                activeTab === tab.id && styles.tabLabelActive,
              ]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search bookmarks..."
          placeholderTextColor={colors.onSurfaceVariant}
          onFocus={() => triggerHaptic('keyPress')}
        />
      </View>

      {/* List */}
      <Animated.View style={[styles.listContainer, listStyle]}>
        {currentItems.length > 0 ? (
          <View style={styles.list}>
            {filteredItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={styles.bookmarkCard}
                onPress={() => activeTab === 'passages' ? handleBookmarkPress(item) : handleMessagePress(item)}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <View style={styles.bookmarkHeader}>
                  <View style={styles.bookmarkMeta}>
                    <View style={[styles.bookmarkBadge, { backgroundColor: sourceColors[item.source] }]}>
                      <Text style={styles.bookmarkBadgeText}>{sourceIcons[item.source]}</Text>
                    </View>
                    <View style={styles.bookmarkInfo}>
                      <Text style={styles.bookmarkType}>{sourceLabels[item.source]}</Text>
                      <Text style={styles.bookmarkDate}>{item.date}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.bookmarkDeleteButton}
                    onPress={(e) => { e.stopPropagation(); triggerHaptic('success'); }}
                  >
                    <Text style={styles.deleteIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.bookmarkTitle} numberOfLines={1}>{(item as any).title || (item as any).text.slice(0, 50)}</Text>
                <Text style={styles.bookmarkExcerpt} numberOfLines={2}>{(item as any).excerpt || (item as any).text.slice(0, 100)}</Text>
                {(item as any).topic && <Text style={styles.bookmarkTopic}>{(item as any).topic}</Text>}
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔖</Text>
            <Text style={styles.emptyTitle}>No bookmarks yet</Text>
            <Text style={styles.emptyDescription}>
              Long press messages or tap bookmark on passages to save them
            </Text>
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const sourceColors: Record<string, string> = {
  quran: '#10B981',
  hadith: '#F59E0B',
  fatawa: '#3B82F6',
  bahar: '#8B5CF6',
};

const sourceIcons: Record<string, string> = {
  quran: '📖',
  hadith: '📜',
  fatawa: '⚖️',
  bahar: '📖',
};

const sourceLabels: Record<string, string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  fatawa: 'Fatawa',
  bahar: 'Bahar-e-Shariat',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0C',
  },
  contentContainer: {
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  tabsContainer: {
    marginTop: 8,
  },
  tabsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  tabActive: {
    backgroundColor: '#10B981',
  },
  tabIcon: {
    fontSize: 16,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#94A3B8',
  },
  tabLabelActive: {
    color: '#000000',
    fontWeight: '600',
  },
  searchBar: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  searchInput: {
    height: 48,
    paddingHorizontal: 16,
    backgroundColor: '#121216',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#2A2A33',
    fontSize: 15,
    color: '#F8FAFC',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  list: {
    gap: 12,
  },
  bookmarkCard: {
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  bookmarkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  bookmarkMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookmarkBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookmarkBadgeText: {
    fontSize: 14,
  },
  bookmarkInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookmarkType: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  bookmarkDate: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  bookmarkDeleteButton: {
    padding: 4,
  },
  deleteIcon: {
    fontSize: 18,
  },
  bookmarkTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  bookmarkExcerpt: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 8,
  },
  bookmarkTopic: {
    fontSize: 12,
    fontWeight: '500',
    color: '#10B981',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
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
    color: '#64748B',
    textAlign: 'center',
  },
});

