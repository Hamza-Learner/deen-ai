import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Animated,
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
import { dbService } from '../services/databaseService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HistoryScreen({ navigation }) {
  const [chats, setChats] = useState([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadChats();
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const loadChats = async () => {
    try {
      const data = await dbService.getConversations();
      setChats(data || []);
    } catch (e) {
      setChats([]);
    }
  };

  const deleteChat = async (id) => {
    try {
      await dbService.deleteConversation(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      console.warn('Delete failed:', e);
    }
  };

  const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.md, paddingTop: STATUS_BAR_HEIGHT + SPACING.sm, paddingBottom: SPACING.sm, backgroundColor: COLORS.darkSurfaceElevated, borderBottomWidth: 1, borderBottomColor: COLORS.darkBorder }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>←</Text>
        </TouchableOpacity>
        <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, flex: 1, textAlign: 'center' }}>History</Text>
        <View style={{ width: 44 }} />
      </View>

      <Animated.View style={{ opacity: fadeAnim, flex: 1, padding: SPACING.md }}>
        <View style={{ marginBottom: SPACING.lg }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, marginBottom: SPACING.sm }}>
            History
          </Text>
          <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextSecondary }}>
            Your past conversations
          </Text>
        </View>

        {chats.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: SPACING.xxl }}>
            <Text style={{ fontSize: 56, marginBottom: SPACING.md }}>📜</Text>
            <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>No conversations yet</Text>
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
              Start asking questions to see your history here.
            </Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xl }} showsVerticalScrollIndicator={false}>
            {chats.map((chat) => (
              <TouchableOpacity
                key={chat.id}
                style={{
                  backgroundColor: COLORS.darkSurfaceElevated,
                  borderWidth: 1,
                  borderColor: COLORS.darkBorder,
                  borderRadius: BORDER_RADIUS.lg,
                  padding: SPACING.md,
                  marginBottom: SPACING.sm,
                  ...SHADOWS.sm,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
                onPress={() => navigation.navigate('Chat', { conversationId: chat.id, title: chat.title })}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>{chat.title}</Text>
                  <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>
                    {new Date(chat.updated_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    deleteChat(chat.id);
                  }}
                  style={{ padding: SPACING.xs }}
                >
                  <Text style={{ color: COLORS.error, fontSize: FONT_SIZES.md }}>🗑️</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}
