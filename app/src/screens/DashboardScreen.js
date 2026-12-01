import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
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
  ANIMATION,
  EXAMPLE_QUESTIONS,
} from '../theme/designTokens';
import { dbService } from '../services/databaseService';
import { databaseDownloadService } from '../services/databaseDownloadService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - SPACING.xxl - SPACING.md) / 2;
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 24 : 0;

export default function DashboardScreen({ navigation }) {
  const [dbStatus, setDbStatus] = useState('checking');
  const [recentChats, setRecentChats] = useState([]);

  useEffect(() => {
    checkDbStatus();
    loadRecentChats();
  }, []);

  const checkDbStatus = async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    setDbStatus(ready ? 'ready' : 'missing');
  };

  const loadRecentChats = async () => {
    try {
      const chats = await dbService.getConversations();
      setRecentChats(chats.slice(0, 4));
    } catch (e) {
      setRecentChats([]);
    }
  };

  const handleDownload = () => {
    navigation.navigate('DatabaseSetup');
  };

  const handleAsk = () => {
    navigation.navigate('Chat');
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: SPACING.md, paddingBottom: LAYOUT.BOTTOM_TAB_HEIGHT + SPACING.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ marginTop: STATUS_BAR_HEIGHT + SPACING.sm, marginBottom: SPACING.lg }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary, marginBottom: SPACING.sm }}>
            Assalamualaikum,
          </Text>
          <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>
            Deen.ai
          </Text>
        </View>

        {/* Ask deen.ai Hero */}
        <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl, marginBottom: SPACING.lg, ...SHADOWS.md }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>
            Ask deen.ai
          </Text>
          <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.xl, color: COLORS.darkTextPrimary, marginBottom: SPACING.md }}>
            Islamic knowledge, sourced.
          </Text>
          <TouchableOpacity style={{ backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full, paddingVertical: SPACING.md, alignItems: 'center', ...SHADOWS.sm }} onPress={handleAsk}>
            <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md }}>Ask a Question</Text>
          </TouchableOpacity>
          <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.sm, textAlign: 'center' }}>
            Wudu, namaz, zakat, fiqh aur har Islamic sawal
          </Text>
        </View>

        {/* Quick Actions - Bento Grid */}
        <View style={{ marginBottom: SPACING.lg }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, marginBottom: SPACING.md }}>
            Quick Actions
          </Text>
          <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md }}>
            <TouchableOpacity style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, width: CARD_WIDTH, padding: SPACING.md, ...SHADOWS.sm }} onPress={() => handleAsk()}>
              <View style={{ width: 40, height: 40, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm }}>
                <Text style={{ color: COLORS.primary, fontSize: FONT_SIZES.md }}>💧</Text>
              </View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Wudu</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>Purification steps</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, width: CARD_WIDTH, padding: SPACING.md, ...SHADOWS.sm }} onPress={() => handleAsk()}>
              <View style={{ width: 40, height: 40, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm }}>
                <Text style={{ color: COLORS.primary, fontSize: FONT_SIZES.md }}>🕌</Text>
              </View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Namaz</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>Farz & sunnat</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.md }}>
            <TouchableOpacity style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, width: CARD_WIDTH, padding: SPACING.md, ...SHADOWS.sm }} onPress={() => handleAsk()}>
              <View style={{ width: 40, height: 40, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm }}>
                <Text style={{ color: COLORS.primary, fontSize: FONT_SIZES.md }}>💰</Text>
              </View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Zakat</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>Nisaab & calc</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, width: CARD_WIDTH, padding: SPACING.md, ...SHADOWS.sm }} onPress={() => handleAsk()}>
              <View style={{ width: 40, height: 40, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm }}>
                <Text style={{ color: COLORS.primary, fontSize: FONT_SIZES.md }}>📖</Text>
              </View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Quran</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>Surahs & refs</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* DB Status */}
        <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.lg }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Islamic Knowledge Base</Text>
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextSecondary }}>
              {dbStatus === 'ready' ? 'Ready to use' : 'Download required (~964 MB)'}
            </Text>
          </View>
          {dbStatus === 'missing' && (
            <TouchableOpacity style={{ backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, paddingVertical: 6, paddingHorizontal: 12 }} onPress={handleDownload}>
              <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>Download</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Recent Conversations */}
        <View style={{ marginBottom: SPACING.lg }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, marginBottom: SPACING.md }}>
            Recent Conversations
          </Text>
          {recentChats.length > 0 ? (
            recentChats.map((chat) => (
              <TouchableOpacity key={chat.id} style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, ...SHADOWS.sm }} onPress={() => navigation.navigate('Chat', { conversationId: chat.id, title: chat.title })}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 44, height: 44, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md }}>
                    <Text style={{ color: '#FFFFFF', fontSize: FONT_SIZES.md }}>{chat.title.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>{chat.title}</Text>
                    <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted }}>{new Date(chat.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextMuted, textAlign: 'center', marginTop: SPACING.lg }}>
              No conversations yet
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
