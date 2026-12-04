/**
 * LibraryScreen - Sources Browser (Library Tab)
 * 
 * Material 3 Expressive with:
 * - Tabbed sources (Quran, Hadith, Fatawa, Bahar)
 * - Search with debounce
 * - Filter chips
 * - Infinite scroll
 * - Bookmark support
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Platform, RefreshControl, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const SOURCE_TABS = [
  { id: 'all', label: 'All', icon: '📚' },
  { id: 'quran', label: 'Quran', icon: '📖' },
  { id: 'hadith', label: 'Hadith', icon: '📜' },
  { id: 'fatawa', label: 'Fatawa', icon: '⚖️' },
  { id: 'bahar', label: 'Bahar', icon: '📖' },
];

const MOCK_SOURCES = [
  { id: '1', source: 'quran', title: 'Surah Al-Fatihah', excerpt: 'In the name of Allah, the Entirely Merciful, the Especially Merciful...', topic: 'Opening', verses: 7, bookmarked: false },
  { id: '2', source: 'quran', title: 'Surah Al-Baqarah', excerpt: 'This is the Book about which there is no doubt, a guidance for those conscious of Allah...', topic: 'The Cow', verses: 286, bookmarked: true },
  { id: '3', source: 'hadith', title: 'Sahih Bukhari - Book 1', excerpt: 'Actions are but by intention and every man shall have but that which he intended...', topic: 'Revelation', bookmarked: false },
  { id: '4', source: 'fatawa', title: 'Fatawa-e-Razvia Vol 1', excerpt: 'The ruling on celebrating Mawlid according to Imam Ahmad Raza Khan...', topic: 'Mawlid', bookmarked: true },
  { id: '5', source: 'bahar', title: 'Bahar-e-Shariat Vol 1', excerpt: 'The method of performing Wudu according to Hanafi Fiqh...', topic: 'Purification', bookmarked: false },
  { id: '6', source: 'quran', title: 'Surah Al-Ikhlas', excerpt: 'Say, He is Allah, [who is] One, Allah, the Eternal Refuge...', topic: 'Sincerity', verses: 4, bookmarked: true },
  { id: '7', source: 'hadith', title: 'Sahih Muslim - Book 1', excerpt: 'Islam is built upon five: testifying that there is no deity but Allah...', topic: 'Faith', bookmarked: false },
  { id: '8', source: 'fatawa', title: 'Fatawa-e-Razvia Vol 2', excerpt: 'The ruling on Zakat for gold and silver according to Hanafi school...', topic: 'Zakat', bookmarked: false },
];

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'bookmarked', label: 'Bookmarked' },
  { id: 'recent', label: 'Recent' },
];

export default function LibraryScreen({ navigation }: { navigation: any }) {
  const { colors, tokens, isDark } = useTheme();
  
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set(['2', '4', '6']));
  const [showSearch, setShowSearch] = useState(false);
  
  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const tabsOpacity = useSharedValue(0);
  const tabsTranslateY = useSharedValue(20);
  const listOpacity = useSharedValue(0);
  const searchOpacity = useSharedValue(0);
  const searchTranslateY = useSharedValue(-50);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    tabsOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    tabsTranslateY.value = withDelay(300, withSpring(0, { stiffness: 300, damping: 30 }));
    
    listOpacity.value = withDelay(500, withTiming(1, { duration: 500 }));
  }, []);

  const filteredSources = useMemo(() => {
    return MOCK_SOURCES.filter(source => {
      // Tab filter
      if (activeTab !== 'all' && source.source !== activeTab) return false;
      
      // Search filter
      if (searchQuery && !source.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !source.excerpt.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      
      // Filter chips
      if (activeFilter === 'bookmarked' && !bookmarkedIds.has(source.id)) return false;
      if (activeFilter === 'recent') return false; // Would need timestamp
      
      return true;
    });
  }, [activeTab, searchQuery, activeFilter, bookmarkedIds]);

  const handleBookmarkToggle = useCallback((id: string) => {
    triggerHaptic('success');
    setBookmarkedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSourcePress = useCallback((source: typeof MOCK_SOURCES[0]) => {
    triggerHaptic('buttonPress');
    navigation.navigate('SourceDetail', { source });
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

  const searchStyle = useAnimatedStyle(() => ({
    opacity: searchOpacity.value,
    transform: [{ translateY: searchTranslateY.value }],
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
          <Animated.Text style={styles.headerTitle}>Library</Animated.Text>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => {
              setShowSearch(true);
              searchOpacity.value = withTiming(1, { duration: 300 });
              searchTranslateY.value = withSpring(0, { stiffness: 400, damping: 35 });
              triggerHaptic('buttonPress');
            }}
          >
            <Text style={styles.searchIcon}>🔍</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <Animated.View style={[styles.searchBar, searchStyle]}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search Quran, Hadith, Fatawa..."
            placeholderTextColor={colors.onSurfaceVariant}
            onFocus={() => triggerHaptic('keyPress')}
            onBlur={() => {
              searchOpacity.value = withTiming(0, { duration: 300 });
              searchTranslateY.value = withSpring(-50, { stiffness: 400, damping: 35 });
            }}
          />
        </Animated.View>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, tabsStyle]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {SOURCE_TABS.map((tab) => (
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

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipsContent}
        >
          {FILTER_CHIPS.map((filter) => (
            <TouchableOpacity
              key={filter.id}
              style={[
                styles.filterChip,
                activeFilter === filter.id && styles.filterChipActive,
              ]}
              onPress={() => {
                setActiveFilter(filter.id);
                triggerHaptic('toggle');
              }}
            >
              <Text style={[
                styles.filterChipText,
                activeFilter === filter.id && styles.filterChipTextActive,
              ]}>{filter.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Sources List */}
      <Animated.View style={[styles.listContainer, listStyle]}>
        {filteredSources.length > 0 ? (
          <View style={styles.list}>
            {filteredSources.map((source, index) => (
              <TouchableOpacity
                key={source.id}
                style={styles.sourceCard}
                onPress={() => handleSourcePress(source)}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <View style={styles.sourceHeader}>
                  <View style={styles.sourceMeta}>
                    <View style={[styles.sourceBadge, { backgroundColor: sourceColors[source.source] }]}>
                      <Text style={styles.sourceBadgeText}>{sourceIcons[source.source]}</Text>
                    </View>
                    <View style={styles.sourceInfo}>
                      <Text style={styles.sourceType}>{sourceLabels[source.source]}</Text>
                      {source.verses && (
                        <Text style={styles.sourceVerses}>{source.verses} verses</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.bookmarkButton, bookmarkedIds.has(source.id) && styles.bookmarkButtonActive]}
                    onPress={(e) => { e.stopPropagation(); handleBookmarkToggle(source.id); }}
                  >
                    <Text style={styles.bookmarkIcon}>
                      {bookmarkedIds.has(source.id) ? '🔖' : '🔖'}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.sourceTitle} numberOfLines={1}>{source.title}</Text>
                <Text style={styles.sourceExcerpt} numberOfLines={2}>{source.excerpt}</Text>
                <Text style={styles.sourceTopic}>{source.topic}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyTitle}>No sources found</Text>
            <Text style={styles.emptyDescription}>
              Try adjusting your search or filters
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
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: 20,
  },
  searchBar: {
    marginHorizontal: 16,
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
  filterChipsContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  filterChipActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },
  filterChipTextActive: {
    color: '#000000',
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  list: {
    gap: 12,
  },
  sourceCard: {
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  sourceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  sourceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sourceBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceBadgeText: {
    fontSize: 14,
  },
  sourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sourceType: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  sourceVerses: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  bookmarkButton: {
    padding: 4,
  },
  bookmarkButtonActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 12,
  },
  bookmarkIcon: {
    fontSize: 18,
  },
  sourceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  sourceExcerpt: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 8,
  },
  sourceTopic: {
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

