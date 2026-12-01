import { Dimensions, Platform, StatusBar } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_ANDROID = Platform.OS === 'android';
const STATUS_BAR_HEIGHT = IS_ANDROID ? StatusBar.currentHeight || 24 : 0;

// Material 3 Expressive - Emerald Primary
export const COLORS = {
  // Primary (Emerald)
  primary: '#10B981',
  primaryContainer: '#ECFDF5',
  primaryFixed: '#86EFAC',
  onPrimary: '#000000',
  onPrimaryContainer: '#004D40',

  // Dark surface
  darkSurface: '#0A0A0C',
  darkSurfaceDim: '#0C0C10',
  darkSurfaceElevated: '#18181F',
  darkSurfaceElevated2: '#23232E',
  darkBorder: '#2A2A33',
  darkTextPrimary: '#F8FAFC',
  darkTextSecondary: '#94A3B8',
  darkTextMuted: '#64748B',

  // Light surface
  lightSurface: '#FFFFFF',
  lightSurfaceElevated: '#F8FAFC',
  lightBorder: '#E2E8F0',
  lightTextPrimary: '#0F172A',
  lightTextSecondary: '#64748B',
  lightTextMuted: '#94A3B8',

  // Semantic
  error: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Overlay
  overlayDark: 'rgba(10, 10, 12, 0.6)',
  overlayLight: 'rgba(255, 255, 255, 0.6)',
};

export const getThemeColors = (isDark) => ({
  surface: isDark ? COLORS.darkSurface : COLORS.lightSurface,
  surfaceElevated: isDark ? COLORS.darkSurfaceElevated : COLORS.lightSurfaceElevated,
  surfaceElevated2: isDark ? COLORS.darkSurfaceElevated2 : COLORS.lightSurface,
  border: isDark ? COLORS.darkBorder : COLORS.lightBorder,
  textPrimary: isDark ? COLORS.darkTextPrimary : COLORS.lightTextPrimary,
  textSecondary: isDark ? COLORS.darkTextSecondary : COLORS.lightTextSecondary,
  textMuted: isDark ? COLORS.darkTextMuted : COLORS.lightTextMuted,
  primary: COLORS.primary,
  primaryContainer: isDark ? COLORS.primaryContainer : COLORS.primaryContainer,
  onPrimary: COLORS.onPrimary,
  overlay: isDark ? COLORS.overlayDark : COLORS.overlayLight,
});

export const TYPOGRAPHY = {
  fontRegular: 'Inter-Regular',
  fontMedium: 'Inter-Medium',
  fontSemiBold: 'Inter-SemiBold',
  fontBold: 'Inter-Bold',
  fontUrdu: 'NotoNastaliqUrdu-Regular',
  fontUrduBold: 'NotoNastaliqUrdu-Bold',
  fontCode: 'JetBrainsMono-Regular',
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const LINE_HEIGHTS = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.6,
  urdu: 1.75,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  lg2: 20,
  xl: 24,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const LAYOUT = {
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  STATUS_BAR_HEIGHT,
  BOTTOM_TAB_HEIGHT: 76,
  COMPOSER_HEIGHT: 56,
  CARD_RADIUS: 16,
};

export const ANIMATION = {
  durationFast: 150,
  durationNormal: 250,
  durationSlow: 350,
  easingOut: 'ease-out',
  easingInOut: 'ease-in-out',
};

export const LANGUAGES = [
  { code: 'english', label: 'English', rtl: false },
];

export const EXAMPLE_QUESTIONS = [
  { id: 'q1', label: 'Wudu ka tarika batayein' },
  { id: 'q2', label: 'Namaz ke farz kya hain?' },
  { id: 'q3', label: 'Zakat nisaab kitna hai?' },
  { id: 'q4', label: 'Quran ki pehli surah kaun si hai?' },
];

export default {
  COLORS,
  getThemeColors,
  TYPOGRAPHY,
  FONT_SIZES,
  LINE_HEIGHTS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  LAYOUT,
  ANIMATION,
  LANGUAGES,
  EXAMPLE_QUESTIONS,
};
