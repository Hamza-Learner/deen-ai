import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, RefreshControl, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, triggerHaptic } from '../theme/ThemeProvider';
import { DesignTokens } from '../theme/designTokens';
import { Motion } from '../motion/motion';
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ChatSession {
  id: string;
  title: string;
  messages: Array<{ id: string; text: string; sender: string; timestamp: string; sources?: any }>;
  createdAt: string;
  updatedAt: string;
}

interface HistoryScreenProps {
  navigation: any;
}

export default function HistoryScreen({ navigation }: HistoryScreenProps) {
  const { colors, tokens, isDark } = useTheme();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);

  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const listOpacity = useSharedValue(0);
  const listTranslateY = useSharedValue(30);

  useEffect(() => {
    headerOpacity.value = Motion.defaultSpring(1);
    headerTranslateY.value = Motion.defaultSpring(0);
    listOpacity.value = Motion.defaultTiming(1, 'standard');
    listTranslateY.value = Motion.defaultTiming(1, 'standard');
  }, []);

  useEffect(() => {
    const loadSessions = async () => {
      try {
        setLoading(true);
        const data = await dbService.getConversations();
        setSessions(data || []);
      } catch (error) {
        console.error('Load history error:', error);
      } finally {
        setLoading(false);
      }
    };
    loadSessions();
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const listStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: interpolate(listOpacity.value, [0, 1], [30, 0]) }],
  }));

  const handleSessionPress = useCallback((session: ChatSession) => {
    triggerHaptic('tabSwitch');
    navigation.navigate('Chat', { conversationId: session.id });
  }, [navigation]);

  const handleDeletePress = useCallback(async (sessionId: string, e: any) => {
    e.stopPropagation();
    triggerHaptic('buttonPress');
    try {
      await dbService.deleteConversation(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
    } catch (error) {
      console.error('Delete session error:', error);
    }
  }, []);

  const handleBack = useCallback(() => {
    triggerHaptic('buttonPress');
    navigation.goBack();
  }, [navigation]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack} onPressIn={() => triggerHaptic('buttonPress')}>
            <Text style={styles.backIcon}>›</Text>
          </TouchableOpacity>
          <Animated.View style={[styles.headerContent, headerStyle]}>
            <Text style={styles.headerTitle}>History</Text>
          </Animated.View>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack} onPressIn={() => triggerHaptic('buttonPress')}>
          <Text style={styles.backIcon}>›</Text>
        </TouchableOpacity>
        <Animated.View style={[styles.headerContent, headerStyle]}>
          <Text style={styles.headerTitle}>History</Text>
          <Text style={styles.headerSubtitle}>{sessions.length} conversations</Text>
        </Animated.View>
      </View>

      <ScrollView
        style={styles.scrollView}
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
        <Animated.View style={[styles.listContainer, listStyle]}>
          {sessions.length > 0 ? (
            sessions.map((session) => (
              <TouchableOpacity
                key={session.id}
                style={styles.sessionItem}
                onPress={() => handleSessionPress(session)}
                onPressIn={() => triggerHaptic('buttonPress')}
              >
                <View style={styles.sessionContent}>
                  <Text style={styles.sessionTitle}>{session.title}</Text>
                  <Text style={styles.sessionTime}>
                    {new Date(session.updatedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={(e) => handleDeletePress(session.id, e)}
                >
                  <Text style={styles.deleteIcon}>🗑️</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptyDescription}>
                Your conversations will appear here
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 22,
    color: '#94A3B8',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#94A3B8',
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 24,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: 12,
  },
  sessionContent: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  sessionTime: {
    fontSize: 13,
    fontWeight: '400',
    color: '#94A3B8',
  },
  deleteButton: {
    padding: 8,
  },
  deleteIcon: {
    fontSize: 16,
    color: '#64748B',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 16,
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#94A3B8',
  },
});
