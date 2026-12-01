import React, { useState, useEffect } from 'react';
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
import { databaseDownloadService } from '../services/databaseDownloadService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DatabaseSetupScreen({ navigation }) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('idle'); // idle, downloading, ready, error
  const [error, setError] = useState(null);

  const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    const ready = await databaseDownloadService.isDatabaseReady();
    if (ready) {
      setStatus('ready');
      setProgress(100);
    }
  };

  const startDownload = async () => {
    setStatus('downloading');
    setError(null);
    setProgress(0);
    try {
      await databaseDownloadService.downloadDatabase((p) => setProgress(p));
      setStatus('ready');
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Download failed');
    }
  };

  const retryDownload = () => {
    startDownload();
  };

  const goBack = () => {
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.darkSurface }}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0C" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: SPACING.md, paddingBottom: LAYOUT.BOTTOM_TAB_HEIGHT }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginTop: STATUS_BAR_HEIGHT + SPACING.sm, alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: BORDER_RADIUS.xl, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md }}>
            <Text style={{ fontSize: FONT_SIZES.xxl }}>📥</Text>
          </View>
          <Text style={{ fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.lg, color: COLORS.darkTextPrimary }}>
            Database Setup
          </Text>
          <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary, marginTop: SPACING.xs, textAlign: 'center' }}>
            Download Islamic corpus for offline search
          </Text>
        </View>

        <View style={{ marginTop: SPACING.xl, alignItems: 'center' }}>
          <View style={{ width: SCREEN_WIDTH - SPACING.xxl, height: 8, backgroundColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.full, overflow: hidden, marginBottom: SPACING.sm }}>
            <Animated.View style={{ width: progress + '%', height: '100%', backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.full }} />
          </View>
          <Text style={{ fontFamily: TYPOGRAPHY.fontMedium, fontSize: FONT_SIZES.md, color: COLORS.darkTextPrimary }}>{progress}%</Text>
        </View>

        {status === 'downloading' && (
          <View style={{ marginTop: SPACING.lg, alignItems: 'center' }}>
            <Text style={{ fontFamily: TYPOGRAPHY.fontRegular, fontSize: FONT_SIZES.md, color: COLORS.darkTextSecondary }}>
              Downloading from GitHub…
            </Text>
            <TouchableOpacity
              style={{ marginTop: SPACING.md, backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.darkBorder, borderRadius: BORDER_RADIUS.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md }}
              onPress={() => {
                // Cancel not easily supported; just go back
                goBack();
              }}
            >
              <Text style={{ color: COLORS.darkTextSecondary, fontFamily: TYPOGRAPHY.fontMedium }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {status === 'error' && (
          <View style={{ marginTop: SPACING.lg, alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderLeftWidth: 3, borderLeftColor: COLORS.error, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, width: '80%', alignSelf: 'center' }}>
            <Text style={{ color: COLORS.error, fontFamily: TYPOGRAPHY.fontMedium }}>{error}</Text>
            <TouchableOpacity
              style={{ marginTop: SPACING.md, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md }}
              onPress={retryDownload}
            >
              <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontMedium }}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {status === 'ready' && (
          <View style={{ marginTop: SPACING.lg, alignItems: 'center' }}>
            <Text style={{ color: COLORS.success, fontFamily: TYPOGRAPHY.fontMedium }}>Database Ready</Text>
            <TouchableOpacity style={{ marginTop: SPACING.md, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md }} onPress={goBack}>
              <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontMedium }}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}

        {status === 'idle' && (
          <TouchableOpacity
            style={{
              marginTop: SPACING.xl,
              backgroundColor: COLORS.primary,
              borderRadius: BORDER_RADIUS.full,
              paddingVertical: SPACING.md,
              width: '70%',
              alignItems: 'center',
              ...SHADOWS.md,
            }}
            onPress={startDownload}
          >
            <Text style={{ color: '#FFFFFF', fontFamily: TYPOGRAPHY.fontBold, fontSize: FONT_SIZES.md }}>Download Database</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}
