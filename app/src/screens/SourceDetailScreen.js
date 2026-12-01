import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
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
  LINE_HEIGHTS,
} from '../theme/designTokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SourceDetailScreen({ route, navigation }) {
  const { title, topic, passage } = route?.params || {};
  const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.md, paddingTop: STATUS_BAR_HEIGHT + SPACING.sm, paddingBottom: SPACING.sm, backgroundColor: COLORS.darkSurfaceElevated, borderBottomWidth: 1, borderBottomColor: COLORS.darkBorder }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>←</Text>
        </TouchableOpacity>
        <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary, flex: 1, textAlign: 'center' }}>Source Detail</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.md }} showsVerticalScrollIndicator={false}>
        <View style={{ marginBottom: SPACING.lg }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>{title || 'Islamic Source'}</Text>
          <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.sm, color: COLORS.darkTextSecondary, marginTop: SPACING.xs }}>{topic || 'Topic not available'}</Text>
        </View>

        <View style={{ backgroundColor: COLORS.darkSurfaceElevated, borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl, ...SHADOWS.md }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontUrdu, fontSize: FONT_SIZES.xl, color: COLORS.darkTextPrimary, lineHeight: FONT_SIZES.xl * LINE_HEIGHTS.urdu }}>{passage || 'No passage available.'}</Text>
        </View>

        <View style={{ marginTop: SPACING.md, alignItems: 'center', paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.darkBorder }}>
          <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.xs, color: COLORS.darkTextMuted }}>
            Page • Volume • Read-only corpus • No chunk ID shown
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
