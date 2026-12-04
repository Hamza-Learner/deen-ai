/**
 * SearchScreen - Unified Search (Chats + Corpus)
 * 
 * Material 3 Expressive with:
 * - Tabbed results (Chats, Quran, Hadith, Fatawa, Bahar)
 * - Real-time search with debounce
 * - Filter chips
 * - Infinite scroll
 * - Spring animations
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
  Easing,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, Motion, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';

const SEARCH_TABS = [
  { id: 'all', label: 'All', icon: '🔍' },
  { id: 'chats', label: 'Chats', icon: '💬' },
  { id: 'quran', label: 'Quran', icon: '📖' },
  { id: 'hadith', label: 'Hadith', icon: '📜' },
  { id: 'fatawa', label: 'Fatawa', icon: '⚖️' },
  { id: 'bahar', label: 'Bahar', icon: '📖' },
];

const MOCK_CHAT_RESULTS = [
  { id: '1', title: 'Zakat nisab for gold', preview: 'The nisab for gold is 7.5 tola...', time: '2 days ago' },
  { id: '2', title: 'How to perform wudu', preview: 'Wudu requires washing face, hands...', time: '1 week ago' },
  { id: '3', title: 'Quran surahs count', preview: 'There are 114 surahs in the Quran...', time: '2 weeks ago' },
];

const MOCK_CORPUS_RESULTS = [
  { id: '1', source: 'quran', title: 'Surah Al-Baqarah 2:267', excerpt: 'O you who have believed, spend from the good things which you have earned...', similarity: 0.85 },
  { id: '2', source: 'fatawa', title: 'Fatawa-e-Razvia Vol 1', excerpt: 'The ruling on Zakat for gold according to Imam Ahmad Raza Khan...', similarity: 0.78 },
  { id: '3', source: 'hadith', title: 'Sahih Bukhari - Book 2', excerpt: 'The Prophet said: Charity does not decrease wealth...', similarity: 0.72 },
];

export default function SearchScreen({ navigation }: { navigation: any }) {
  const { colors, tokens, isDark } = useTheme();
  
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const searchOpacity = useSharedValue(0);
  const searchTranslateY = useSharedValue(-50);
  const tabsOpacity = useSharedValue(0);
  const tabsTranslateY = useSharedValue(20);
  const listOpacity = useSharedValue(0);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    headerTranslateY.value = withDelay(100, withSpring(0, { stiffness: 300, damping: 30 }));
    
    searchOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));
    searchTranslateY.value = withDelay(200, withSpring(0, { stiffness: 400, damping: 35 }));
    
    tabsOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
    tabsTranslateY.value = withDelay(400, withSpring(0, { stiffness: 300, damping: 30 }));
    
    listOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));
  }, []);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.length > 2) {
      setIsSearching(true);
      // Debounced search would go here
      setTimeout(() => setIsSearching(false), 500);
    } else {
      setIsSearching(false);
    }
  }, []);

  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
    triggerHaptic('tabSwitch');
  }, []);

  const handleResultPress = useCallback((result: any) => {
    triggerHaptic('buttonPress');
    if (result.source === 'chats') {
      navigation.navigate('Chat', { conversationId: result.id });
    } else {
      navigation.navigate('SourceDetail', { source: result });
    }
  }, [navigation]);

  // Animated styles
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const searchStyle = useAnimatedStyle(() => ({
    opacity: searchOpacity.value,
    transform: [{ translateY: searchTranslateY.value }],
  }));

  const tabsStyle = useAnimatedStyle(() => ({
    opacity: tabsOpacity.value,
    transform: [{ translateY: tabsTranslateY.value }],
  }));

  const listStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: interpolate(listOpacity.value, [0, 1], [30, 0]) }],
  }));

  interface SearchResult {
    id: string;
    source: string;
    title: string;
    preview?: string;
    excerpt?: string;
    time?: string;
    similarity?: number;
  }

  const filteredResults = useMemo<SearchResult[]>(() => {
    if (activeTab === 'chats' || activeTab === 'all') {
      return MOCK_CHAT_RESULTS.filter(r => 
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.preview.toLowerCase().includes(searchQuery.toLowerCase())
      ).map(r => ({ ...r, source: 'chats' }));
    }
    return MOCK_CORPUS_RESULTS.filter(r => {
      if (activeTab !== 'all' && r.source !== activeTab) return false;
      return r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
             r.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [activeTab, searchQuery]);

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
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          onPressIn={() => triggerHaptic('buttonPress')}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        
        <Animated.Text style={styles.headerTitle}>Search</Animated.Text>
        
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => { setShowFilters(!showFilters); triggerHaptic('buttonPress'); }}
        >
          <Text style={styles.filterIcon}>⚙️</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Search Bar */}
      <Animated.View style={[styles.searchBar, searchStyle]}>
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={handleSearch}
          placeholder="Search chats, Quran, Hadith, Fatawa..."
          placeholderTextColor={colors.onSurfaceVariant}
          onFocus={() => triggerHaptic('keyPress')}
          autoFocus
        />
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, tabsStyle]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {SEARCH_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.tabActive,
              ]}
              onPress={() => handleTabChange(tab.id)}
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

      {/* Results */}
      <Animated.View style={[styles.listContainer, listStyle]}>
        {searchQuery.length < 2 ? (
          <View style={styles.emptySearch}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>Start searching</Text>
            <Text style={styles.emptyDescription}>
              Type at least 2 characters to search
            </Text>
          </View>
        ) : filteredResults.length > 0 ? (
          <View style={styles.list}>
            {filteredResults.map((result, index) => (
              <TouchableOpacity
                key={result.id}
                style={[
                  styles.resultCard,
                  result.source === 'chats' && styles.resultCardChat,
                ]}
                onPress={() => handleResultPress(result)}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <View style={styles.resultHeader}>
                  <View style={styles.resultMeta}>
                    <View style={[styles.resultBadge, { backgroundColor: resultColors[result.source] }]}>
                      <Text style={styles.resultBadgeText}>{resultIcons[result.source]}</Text>
                    </View>
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultType}>{resultLabels[result.source]}</Text>
                      {result.time && <Text style={styles.resultTime}>{result.time}</Text>}
                    </View>
                  </View>
                  {result.similarity && (
                    <Text style={styles.resultSimilarity}>
                      {(result.similarity * 100).toFixed(0)}% match
                    </Text>
                  )}
                </View>
                
                <Text style={styles.resultTitle} numberOfLines={1}>{result.title}</Text>
                <Text style={styles.resultPreview} numberOfLines={2}>{result.excerpt || result.preview}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No results found</Text>
            <Text style={styles.emptyDescription}>
              Try different keywords or filters
            </Text>
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const resultColors: Record<string, string> = {
  chats: '#10B981',
  quran: '#10B981',
  hadith: '#F59E0B',
  fatawa: '#3B82F6',
  bahar: '#8B5CF6',
};

const resultIcons: Record<string, string> = {
  chats: '💬',
  quran: '📖',
  hadith: '📜',
  fatawa: '⚖️',
  bahar: '📖',
};

const resultLabels: Record<string, string> = {
  chats: 'Chat',
  quran: 'Quran',
  hadith: 'Hadith',
  fatawa: 'Fatawa',
  bahar: 'Bahar',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 22,
    color: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: '#F8FAFC',
    flex: 1,
    textAlign: 'center',
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterIcon: {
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  list: {
    gap: 12,
  },
  resultCard: {
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  resultCardChat: {
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  resultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultBadgeText: {
    fontSize: 14,
  },
  resultInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultType: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  resultTime: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  resultSimilarity: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  resultPreview: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 20,
  },
  emptySearch: {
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 12,
  },
});