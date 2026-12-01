import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Switch,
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
import { databaseDownloadService } from '../services/databaseDownloadService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SettingsScreen({ navigation }) {
  const [isDark, setIsDark] = useState(true);
  const [dbStatus, setDbStatus] = useState('checking');

  const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  useEffect(() => {
    checkDb();
  }, []);

  const checkDb = async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    setDbStatus(ready ? 'ready' : 'missing');
  };

  const handleDownload = () => {
    navigation.navigate('DatabaseSetup');
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.md, paddingTop: STATUS_BAR_HEIGHT + SPACING.sm, paddingBottom: SPACING.sm, backgroundColor: COLORS.darkSurfaceElevated, borderBottomWidth: 1, borderBottomColor: COLORS.darkBorder }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>←</Text>
        </TouchableOpacity>
        <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, flex: 1, textAlign: 'center' }}>Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.md }} showsVerticalScrollIndicator={false}>
        <View style={{ marginBottom: SPACING.xl }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.md }}>
            Appearance
          </Text>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Dark Mode</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
                Emerald accent theme
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={setIsDark}
              trackColor={{ false: COLORS.darkBorder, true: COLORS.primary }}
              thumbColor={isDark ? '#FFFFFF' : COLORS.primary}
            />
          </View>
        </View>

        <View style={{ marginBottom: SPACING.xl }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.md }}>
            Language
          </Text>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>English</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
                App language (LTR)
              </Text>
            </View>
            <Text style={{ color: COLORS.primary, fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>Active</Text>
          </View>
        </View>

        <View style={{ marginBottom: SPACING.xl }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.md }}>
            Database & API
          </Text>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm }}>
            <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Corpus</Text>
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
              Read-only, hosted on backend
            </Text>
          </View>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginTop: SPACING.sm, ...SHADOWS.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>NVIDIA API Key</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
                Stored locally — never exposed
              </Text>
            </View>
            <Text style={{ color: COLORS.primary, fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>Configured</Text>
          </View>
        </View>

        <View style={{ marginBottom: SPACING.xl }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontSemiBold, fontSize: FONT_SIZES.md, color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.md }}>
            About
          </Text>
          <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Version</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
                Deen.ai v1.0.0
              </Text>
            </View>
            <Text style={{ color: COLORS.darkTextMuted, fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>1.0.0</Text>
          </View>
          <TouchableOpacity style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, marginTop: SPACING.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }} onPress={handleDownload}>
            <View>
              <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>Database Status</Text>
              <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextMuted, marginTop: SPACING.xs }}>
                {dbStatus === 'ready' ? 'Ready to use' : 'Download required'}
              </Text>
            </View>
            <Text style={{ color: COLORS.primary, fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.sm }}>Download</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
