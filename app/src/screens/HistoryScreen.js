/**
 * HistoryScreen - Conversation history with search and swipe delete
 * Zero emojis - uses Material Icons vector icons
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StatusBar,
  Dimensions,
  Platform,
  TextInput,
} from 'react-native';
import { ArrowLeft, Search, Trash2 } from 'lucide-react-native';
import { useTheme, triggerHaptic, useBorderRadius } from '../theme/ThemeProvider';
import {
  Surface,
  Card,
  Avatar,
  Badge,
  Divider,
  EmptyState,
  PremiumButton,
} from '../components/ui';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function HistoryScreen({ navigation }) {
  const { colors } = useTheme();
  const borderRadius = useBorderRadius('card');
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredChats, setFilteredChats] = useState([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadChats();
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const loadChats = useCallback(async () => {
    try {
      const data = await dbService.getConversations();
      setChats(data || []);
      setFilteredChats(data || []);
    } catch (e) {
      setChats([]);
      setFilteredChats([]);
    }
  }, []);

  useEffect(() => {
    const filtered = chats.filter((c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredChats(filtered);
  }, [chats, searchQuery]);

  const deleteChat = async (id) => {
    try {
      await dbService.deleteConversation(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
      setFilteredChats((prev) => prev.filter((c) => c.id !== id));
      triggerHaptic('success');
    } catch (e) {
      console.warn('Delete failed:', e);
    }
  };

  const handleDeletePress = useCallback((id, e) => {
    e.stopPropagation();
    if (window.confirm('Delete this conversation?')) {
      deleteChat(id);
    }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.surface} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <ArrowLeft size={24} color={colors.onSurface} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>History</Text>
        <View style={{ width: 44 }} />
      </View>

      <Animated.View style={{ opacity: fadeAnim, flex: 1, padding: 16 }}>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations…"
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            clearButtonMode="while-editing"
          />
          <Search size={20} color="#94A3B8" strokeWidth={2} />
        </View>

        <View style={styles.sectionTitle}>
          <Text style={styles.sectionTitleText}>History</Text>
          <Text style={styles.sectionSubtitle}>Your past conversations</Text>
        </View>

        {filteredChats.length === 0 ? (
          <EmptyState
            iconName="history"
            title="No conversations yet"
            subtitle="Start asking questions to see your history here."
            actionLabel="Start Chatting"
            onAction={() => navigation.navigate('Chat')}
          />
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
          >
            {filteredChats.map((chat) => (
              <Card
                key={chat.id}
                pressable
                onPress={() => navigation.navigate('Chat', { conversationId: chat.id, title: chat.title })}
                style={styles.chatCard}
              >
                <View style={styles.chatRow}>
                  <View style={styles.chatInfo}>
                    <Text style={styles.chatTitle}>{chat.title}</Text>
                    <Text style={styles.chatDate}>
                      {new Date(chat.updated_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={(e) => handleDeletePress(chat.id, e)}
                    activeOpacity={0.6}
                    style={styles.deleteButton}
                  >
                    <Trash2 size={20} color="#EF4444" strokeWidth={2} />
                  </TouchableOpacity>
                </View>
                <Divider variant="muted" />
              </Card>
            ))}
          </ScrollView>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = {
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: STATUS_BAR_HEIGHT + 8,
    paddingBottom: 8,
    backgroundColor: colors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.outline,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.onSurface,
    flex: 1,
    textAlign: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginVertical: 16,
  },
  searchInput: {
    flex: 1,
    color: colors.onSurface,
    fontSize: 15,
    paddingVertical: 10,
  },
  sectionTitle: { marginBottom: 12 },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
  },
  chatCard: {
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    backgroundColor: colors.surfaceContainer,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatInfo: { flex: 1 },
  chatTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onSurface,
  },
  chatDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  deleteButton: {
    padding: 6,
    hitSlop: { top: 6, bottom: 6, left: 6, right: 6 },
  },
};
