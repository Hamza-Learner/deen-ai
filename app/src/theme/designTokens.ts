/**
 * Deen.ai Flagship Design Tokens
 * 
 * Color & Surface Hierarchy per flagship spec:
 * Dark Theme (Default):
 *   Base background: #07080D
 *   Surface 1 (Card): #0F111A with 1px border rgba(255,255,255,0.10)
 *   Surface 2 (User bubbles / secondary): #161925
 *   Surface 3 (Active toggles / pills): #1F2333
 *   Brand Gradient: Sky #38BDF8 → Indigo #818CF8 → Emerald #10B981
 *   Text: #F8FAFC (primary), #94A3B8 (muted)
 * Light Theme:
 *   Base background: #F4F6FB, Cards: #FFFFFF, Surface 2: #EAEFF8
 *   Text: #0F172A, Muted: #64748B
 */

import { Platform } from 'react-native';

// ============================================================================
// BRAND GRADIENT COLORS (Sky → Indigo → Emerald)
// ============================================================================

export const BRAND_GRADIENT = {
  // Dark theme gradient stops
  dark: {
    from: '#38BDF8', // sky-400
    via: '#818CF8',  // indigo-400
    to: '#10B981',   // emerald-500
  },
  // Light theme gradient stops
  light: {
    from: '#0EA5E9', // sky-500
    via: '#6366F1',  // indigo-500
    to: '#10B981',   // emerald-500
  },
  // CSS-style gradient string (for web/linear-gradient)
  cssDark: 'linear-gradient(to right, #38BDF8, #818CF8, #10B981)',
  cssLight: 'linear-gradient(to right, #0EA5E9, #6366F1, #10B981)',
} as const;

// ============================================================================
// SURFACE COLOR HIERARCHY
// ============================================================================

export const SURFACE_COLORS = {
  // Dark Theme (Default) — Flagship spec
  dark: {
    // Base surfaces
    surface: '#07080D',              // Level 0 - Base background
    surfaceContainer: '#0F111A',     // Level 1 - Cards, sheets (with border)
    surfaceContainerLow: '#0A0C14',  // Level 0.5 - Subtle containers
    surfaceContainerHigh: '#161925', // Level 2 - User bubbles, secondary
    surfaceContainerHighest: '#1F2333', // Level 3 - Active toggles, pills, modals

    // On-surface colors
    onSurface: '#F8FAFC',            // Primary text
    onSurfaceVariant: '#94A3B8',     // Muted text
    onSurfaceDisabled: '#64748B',    // Disabled text

    // Outlines
    outline: 'rgba(255, 255, 255, 0.10)', // 1px border on cards
    outlineVariant: 'rgba(255, 255, 255, 0.06)',

    // Inverse
    inverseSurface: '#F8FAFC',
    inverseOnSurface: '#07080D',
    inversePrimary: '#10B981',

    // Scrim / backdrop
    scrim: 'rgba(7, 8, 13, 0.6)',
    backdrop: 'rgba(7, 8, 13, 0.4)',

    // Brand gradient overlay tints
    gradientTint: 'rgba(56, 189, 248, 0.15)',
  },

  // Light Theme — Flagship spec
  light: {
    surface: '#F4F6FB',              // Base background
    surfaceContainer: '#FFFFFF',     // Cards
    surfaceContainerLow: '#F1F3F8',  // Subtle containers
    surfaceContainerHigh: '#EAEFF8', // Surface 2
    surfaceContainerHighest: '#D8DBE8', // Active/pills

    onSurface: '#0F172A',
    onSurfaceVariant: '#64748B',
    onSurfaceDisabled: '#94A3B8',

    outline: 'rgba(15, 23, 42, 0.08)',
    outlineVariant: 'rgba(15, 23, 42, 0.04)',

    inverseSurface: '#0F172A',
    inverseOnSurface: '#F4F6FB',
    inversePrimary: '#10B981',

    scrim: 'rgba(15, 23, 42, 0.5)',
    backdrop: 'rgba(15, 23, 42, 0.3)',

    gradientTint: 'rgba(14, 165, 233, 0.12)',
  },
};

// ============================================================================
// SEMANTIC COLOR MAPPINGS
// ============================================================================

export function getSemanticColors(isDark: boolean) {
  const surface = isDark ? SURFACE_COLORS.dark : SURFACE_COLORS.light;
  const gradient = isDark ? BRAND_GRADIENT.dark : BRAND_GRADIENT.light;
  const brandGradientTint = isDark ? SURFACE_COLORS.dark.gradientTint : SURFACE_COLORS.light.gradientTint;

  return {
    // Primary - Brand (Emerald)
    primary: '#10B981',
    onPrimary: '#000000',
    primaryContainer: isDark ? '#064E3B' : '#ECFDF5',
    onPrimaryContainer: isDark ? '#D1FAE5' : '#064E3B',
    primaryFixed: isDark ? '#ECFDF5' : '#064E3B',
    primaryFixedDim: isDark ? '#A7F3D0' : '#047857',
    onPrimaryFixed: isDark ? '#064E3B' : '#ECFDF5',
    onPrimaryFixedVariant: isDark ? '#047857' : '#059669',

    // Secondary - Indigo
    secondary: '#818CF8',
    onSecondary: '#FFFFFF',
    secondaryContainer: isDark ? '#1E3A8A' : '#EFF6FF',
    onSecondaryContainer: isDark ? '#DBEAFE' : '#1E3A8A',

    // Tertiary - Sky
    tertiary: '#38BDF8',
    onTertiary: '#FFFFFF',
    tertiaryContainer: isDark ? '#1E3A8A' : '#EFF6FF',

    // Error
    error: '#EF4444',
    onError: '#FFFFFF',
    errorContainer: isDark ? '#7F1D1D' : '#FEF2F2',
    onErrorContainer: isDark ? '#FEE2E2' : '#7F1D1D',

    // Success - Emerald
    success: '#10B981',
    onSuccess: '#FFFFFF',
    successContainer: isDark ? '#064E3B' : '#F0FDF4',
    onSuccessContainer: isDark ? '#DCFCE7' : '#064E3B',

    // Warning - Amber
    warning: '#F59E0B',
    onWarning: '#000000',
    warningContainer: isDark ? '#78350F' : '#FFFBEB',
    onWarningContainer: isDark ? '#FCD34D' : '#78350F',

    // Info - Sky
    info: '#38BDF8',
    onInfo: '#FFFFFF',
    infoContainer: isDark ? '#1E3A8A' : '#EFF6FF',
    onInfoContainer: isDark ? '#DBEAFE' : '#1E3A8A',

    // Surface
    ...surface,

    // Outline
    outline: surface.outline,
    outlineVariant: surface.outlineVariant,

    // Shadow
    shadow: isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.08)',
    shadowColor: isDark ? '#000000' : '#000000',

    // Brand gradient values
    gradientFrom: gradient.from,
    gradientVia: gradient.via,
    gradientTo: gradient.to,
    gradientTint: brandGradientTint,
  };
}

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export const FONT_FAMILIES = {
  latin: {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    semiBold: 'Inter-SemiBold',
    bold: 'Inter-Bold',
    display: 'Inter-Bold',
  },
  urdu: {
    regular: 'NotoNastaliqUrdu-Regular',
    medium: 'NotoNastaliqUrdu-Regular',
    semiBold: 'NotoNastaliqUrdu-Regular',
    bold: 'NotoNastaliqUrdu-Bold',
  },
  arabic: {
    regular: 'Amiri-Regular',
    medium: 'Amiri-Regular',
    semiBold: 'Amiri-Regular',
    bold: 'Amiri-Bold',
  },
  mono: {
    regular: 'monospace',
    medium: 'monospace',
  },
};

// ============================================================================
// TYPE SCALE
// ============================================================================

export const TYPE_SCALE = {
  displayLarge: { fontSize: 57, lineHeight: 64, fontWeight: '400', letterSpacing: -0.25 },
  displayMedium: { fontSize: 45, lineHeight: 52, fontWeight: '400', letterSpacing: 0 },
  displaySmall: { fontSize: 36, lineHeight: 44, fontWeight: '400', letterSpacing: 0 },

  headlineLarge: { fontSize: 32, lineHeight: 40, fontWeight: '800', letterSpacing: -1 },
  headlineMedium: { fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: 0 },
  headlineSmall: { fontSize: 24, lineHeight: 32, fontWeight: '800', letterSpacing: 0 },

  titleLarge: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: 0 },
  titleMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  titleSmall: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },

  bodyLarge: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5 },
  bodyMedium: { fontSize: 14.5, lineHeight: 22, fontWeight: '400', letterSpacing: 0.25 },
  bodySmall: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4 },

  labelLarge: { fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: 0.1 },
  labelMedium: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
  labelSmall: { fontSize: 11, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },

  caption: { fontSize: 11, lineHeight: 14, fontWeight: '500', letterSpacing: 0.5 },

  // Emphasized
  headlineLargeEmphasized: { fontSize: 32, lineHeight: 40, fontWeight: '800', letterSpacing: -1 },
  titleLargeEmphasized: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: 0 },
  bodyLargeEmphasized: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.5 },
} as const;

export function getFontFamily(language: 'latin' | 'urdu' | 'arabic' | 'mono', weight: 'regular' | 'medium' | 'semiBold' | 'bold' = 'regular') {
  const families = FONT_FAMILIES[language as keyof typeof FONT_FAMILIES];
  return (families as Record<string, string>)[weight] || families.regular;
}

export function getTypeStyle(styleKey: keyof typeof TYPE_SCALE, language: 'latin' | 'urdu' | 'arabic' = 'latin', emphasized = false) {
  const baseStyle = TYPE_SCALE[styleKey];
  const emphasizedKey = `${styleKey}Emphasized` as keyof typeof TYPE_SCALE;
  const emphasizedStyle = TYPE_SCALE[emphasizedKey];

  const style = emphasized && emphasizedStyle ? emphasizedStyle : baseStyle;
  const fontFamily = getFontFamily(language, style.fontWeight as 'regular' | 'medium' | 'semiBold' | 'bold');

  // CRITICAL ANDROID RULE: Remove fontWeight when using custom TTF fonts
  // On Android, setting fontWeight alongside custom fontFamily causes fallback to system font
  const isCustomFont = language !== 'latin';
  return {
    ...style,
    fontFamily,
    ...(isCustomFont ? {} : { fontWeight: style.fontWeight as 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' }),
  };
}

// ============================================================================
// SPACING - 4px Base Grid
// ============================================================================

export const SPACING = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  11: 44,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
} as const;

export const SPACING_SEMANTIC = {
  none: SPACING[0],
  xs: SPACING[1],
  sm: SPACING[2],
  md: SPACING[4],
  lg: SPACING[6],
  xl: SPACING[8],
  xxl: SPACING[12],
  xxxl: SPACING[16],
} as const;

// ============================================================================
// SHAPES
// ============================================================================

export const BORDER_RADIUS = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 28,
  full: 9999,
} as const;

export const SHAPES = {
  circle: BORDER_RADIUS.full,
  square: BORDER_RADIUS.none,
  roundedSquare: BORDER_RADIUS.lg,
  pill: BORDER_RADIUS.full,
  pillSmall: BORDER_RADIUS.sm,
  pillLarge: BORDER_RADIUS.xl,
  card: BORDER_RADIUS.lg,
  cardElevated: BORDER_RADIUS.xl,
  cardOutlined: BORDER_RADIUS.lg,
  bottomSheet: BORDER_RADIUS.xxl,
  modal: BORDER_RADIUS.xl,
  dialog: BORDER_RADIUS.lg,
  button: BORDER_RADIUS.full,
  buttonOutlined: BORDER_RADIUS.full,
  fab: BORDER_RADIUS.full,
  textField: BORDER_RADIUS.md,
  chip: BORDER_RADIUS.full,
  snackbar: BORDER_RADIUS.lg,
  badge: BORDER_RADIUS.full,
  avatar: BORDER_RADIUS.full,
  progressLinear: BORDER_RADIUS.full,
  tooltip: BORDER_RADIUS.sm,
} as const;

// ============================================================================
// ELEVATION & SHADOWS
// ============================================================================

export const ELEVATION = {
  level0: { elevation: 0, shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 } },
  level1: { elevation: 1, shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  level2: { elevation: 3, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  level3: { elevation: 6, shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  level4: { elevation: 12, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
} as const;

export const ELEVATION_SEMANTIC = {
  surface: ELEVATION.level0,
  card: ELEVATION.level1,
  cardHover: ELEVATION.level2,
  button: ELEVATION.level1,
  fab: ELEVATION.level3,
  bottomSheet: ELEVATION.level4,
  modal: ELEVATION.level4,
  dropdown: ELEVATION.level3,
  tooltip: ELEVATION.level3,
  snackbar: ELEVATION.level4,
  navBar: ELEVATION.level1,
} as const;

// ============================================================================
// ICON SIZES
// ============================================================================

export const ICON_SIZES = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 28,
  xl: 32,
  xxl: 36,
  xxxl: 48,
} as const;

// ============================================================================
// ANIMATION TOKENS
// ============================================================================

export const ANIMATION = {
  duration: {
    micro: 50,
    fast: 150,
    default: 280,
    slow: 400,
    hero: 600,
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    emphasized: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    decelerated: 'cubic-bezier(0, 0, 0.2, 1)',
    accelerated: 'cubic-bezier(0.4, 0, 1, 1)',
  },
  stagger: {
    item: 65,
    group: 100,
    hero: 100,
  },
} as const;

// ============================================================================
// Z-INDEX LAYERS
// ============================================================================

export const Z_INDEX = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  fixed: 300,
  modalBackdrop: 400,
  modal: 500,
  popover: 600,
  tooltip: 700,
  toast: 800,
  snackbar: 900,
} as const;

// ============================================================================
// COMPONENT DEFAULTS
// ============================================================================

export const COMPONENT_DEFAULTS = {
  button: {
    height: 48,
    minWidth: 88,
    paddingHorizontal: 24,
    borderRadius: BORDER_RADIUS.full,
  },
  iconButton: {
    size: 40,
    borderRadius: BORDER_RADIUS.full,
  },
  fab: {
    size: 56,
    miniSize: 40,
    borderRadius: BORDER_RADIUS.full,
  },
  card: {
    padding: SPACING[4],
    gap: SPACING[3],
    borderRadius: BORDER_RADIUS.lg,
  },
  textField: {
    height: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
  },
  chip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  listItem: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  bottomSheet: {
    handleSize: { width: 36, height: 4 },
    handleBorderRadius: BORDER_RADIUS.full,
    headerPadding: SPACING[4],
    contentPadding: SPACING[4],
    borderRadius: BORDER_RADIUS.xxl,
  },
  snackbar: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.lg,
    actionGap: 8,
  },
  progress: {
    linearHeight: 4,
    linearHeightEmphasized: 8,
    circularSize: 24,
    circularSizeLarge: 48,
    trackBorderRadius: BORDER_RADIUS.full,
  },
  divider: {
    thickness: 1,
    gap: 16,
  },
  avatar: {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 56,
    xxl: 72,
  },
  badge: {
    minWidth: 16,
    height: 16,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: 4,
    fontSize: 10,
  },
  tooltip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.sm,
    fontSize: 12,
    maxWidth: 280,
  },
} as const;

// ============================================================================
// EXPORTS
// ============================================================================

export const DesignTokens = {
  BRAND_GRADIENT,
  SURFACE_COLORS,
  getSemanticColors,
  FONT_FAMILIES,
  TYPE_SCALE,
  getFontFamily,
  getTypeStyle,
  SPACING,
  SPACING_SEMANTIC,
  BORDER_RADIUS,
  SHAPES,
  ELEVATION,
  ELEVATION_SEMANTIC,
  ICON_SIZES,
  ANIMATION,
  Z_INDEX,
  COMPONENT_DEFAULTS,
};

export default DesignTokens;
