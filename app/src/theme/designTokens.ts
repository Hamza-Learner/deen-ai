/**
 * Material 3 Expressive Design Tokens for Deen.ai
 * 
 * Complete token system implementing M3 Expressive specs
 * Includes: Colors, Typography, Spacing, Shapes, Elevation, Motion, Breakpoints
 * 
 * Based on Material 3 Expressive (May 2025) with custom Deen.ai branding
 */

import { Platform } from 'react-native';

// ============================================================================
// COLOR SYSTEM - Material 3 Expressive
// ============================================================================

/**
 * Deen.ai Brand Colors
 * Primary: Emerald (Islamic green) - #10B981
 * Secondary: Gold/Amber - #F59E0B
 * Tertiary: Deep Blue - #3B82F6
 */
export const BRAND_COLORS = {
  // Primary - Emerald (Islamic identity)
  primary: {
    50: '#ECFDF5',
    100: '#D1FAE5',
    200: '#A7F3D0',
    300: '#6EE7B7',
    400: '#34D399',
    500: '#10B981',  // Main brand color
    600: '#059669',
    700: '#047857',
    800: '#065F46',
    900: '#064E3B',
    950: '#022C22',
  },
  
  // Secondary - Gold/Amber (Quranic gold)
  secondary: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',  // Main secondary
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
    950: '#451A03',
  },
  
  // Tertiary - Deep Blue (Knowledge/wisdom)
  tertiary: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',  // Main tertiary
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
    950: '#172554',
  },
  
  // Error - Red
  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
  },
  
  // Success - Green
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14b8a6',
    950: '#0d9488',
  },
  
  // Warning - Amber
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
    950: '#451A03',
  },
  
  // Info - Blue
  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
    950: '#172554',
  },
};

/**
 * Surface Colors - Material 3 Expressive
 * Multiple elevation levels for depth
 */
export const SURFACE_COLORS = {
  // Dark Theme (Default)
  dark: {
    // Base surfaces
    surface: '#0A0A0C',                    // Level 0 - Background
    surfaceContainer: '#121216',           // Level 1 - Cards, sheets
    surfaceContainerLow: '#101014',        // Level 0.5 - Subtle containers
    surfaceContainerHigh: '#1E1E24',       // Level 2 - Elevated cards
    surfaceContainerHighest: '#2A2A33',    // Level 3 - Modals, dialogs
    
    // On-surface colors
    onSurface: '#F8FAFC',                  // Primary text
    onSurfaceVariant: '#94A3B8',           // Secondary text
    onSurfaceDisabled: '#64748B',          // Disabled text
    
    // Outlines
    outline: '#2A2A33',                    // Borders, dividers
    outlineVariant: '#3A3A44',             // Subtle borders
    
    // Inverse (for light content on dark)
    inverseSurface: '#F8FAFC',
    inverseOnSurface: '#0A0A0C',
    inversePrimary: '#059669',
    
    // Scrim
    scrim: 'rgba(10, 10, 12, 0.6)',
    backdrop: 'rgba(10, 10, 12, 0.4)',
  },
  
  // Light Theme
  light: {
    surface: '#F8FAFC',
    surfaceContainer: '#F1F5F9',
    surfaceContainerLow: '#F8FAFC',
    surfaceContainerHigh: '#E2E8F0',
    surfaceContainerHighest: '#CBD5E1',
    
    onSurface: '#0F172A',
    onSurfaceVariant: '#475569',
    onSurfaceDisabled: '#94A3B8',
    
    outline: '#E2E8F0',
    outlineVariant: '#E2E8F0',
    
    inverseSurface: '#0F172A',
    inverseOnSurface: '#F8FAFC',
    inversePrimary: '#10B981',
    
    scrim: 'rgba(15, 23, 42, 0.6)',
    backdrop: 'rgba(15, 23, 42, 0.4)',
  },
};

/**
 * Semantic Color Mappings - Material 3 Expressive
 * Maps semantic roles to color values
 */
export function getSemanticColors(isDark: boolean) {
  const surface = isDark ? SURFACE_COLORS.dark : SURFACE_COLORS.light;
  const primary = BRAND_COLORS.primary;
  const secondary = BRAND_COLORS.secondary;
  const tertiary = BRAND_COLORS.tertiary;
  const error = BRAND_COLORS.error;
  const success = BRAND_COLORS.success;
  const warning = BRAND_COLORS.warning;
  const info = BRAND_COLORS.info;
  
  return {
    // Primary - Main brand actions
    primary: primary[500],
    onPrimary: '#000000',
    primaryContainer: isDark ? primary[900] : primary[100],
    onPrimaryContainer: isDark ? primary[100] : primary[900],
    primaryFixed: primary[100],
    primaryFixedDim: primary[200],
    onPrimaryFixed: primary[900],
    onPrimaryFixedVariant: primary[700],
    
    // Secondary - Supporting actions
    secondary: secondary[500],
    onSecondary: '#000000',
    secondaryContainer: isDark ? secondary[900] : secondary[100],
    onSecondaryContainer: isDark ? secondary[100] : secondary[900],
    secondaryFixed: secondary[100],
    secondaryFixedDim: secondary[200],
    onSecondaryFixed: secondary[900],
    onSecondaryFixedVariant: secondary[700],
    
    // Tertiary - Accent highlights
    tertiary: tertiary[500],
    onTertiary: '#FFFFFF',
    tertiaryContainer: isDark ? tertiary[900] : tertiary[100],
    onTertiaryContainer: isDark ? tertiary[100] : tertiary[900],
    tertiaryFixed: tertiary[100],
    tertiaryFixedDim: tertiary[200],
    onTertiaryFixed: tertiary[900],
    onTertiaryFixedVariant: tertiary[700],
    
    // Error
    error: error[500],
    onError: '#FFFFFF',
    errorContainer: isDark ? error[900] : error[100],
    onErrorContainer: isDark ? error[100] : error[900],
    
    // Success
    success: success[500],
    onSuccess: '#FFFFFF',
    successContainer: isDark ? success[900] : success[100],
    onSuccessContainer: isDark ? success[100] : success[900],
    
    // Warning
    warning: warning[500],
    onWarning: '#000000',
    warningContainer: isDark ? warning[900] : warning[100],
    onWarningContainer: isDark ? warning[100] : warning[900],
    
    // Info
    info: info[500],
    onInfo: '#FFFFFF',
    infoContainer: isDark ? info[900] : info[100],
    onInfoContainer: isDark ? info[100] : info[900],
    
    // Surface
    ...surface,
    
    // Outline
    outline: surface.outline,
    outlineVariant: surface.outlineVariant,
    
    // Shadow
    shadow: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.1)',
    shadowColor: isDark ? '#000000' : '#000000',
  };
}

// ============================================================================
// TYPOGRAPHY - Material 3 Expressive + Inter Variable
// ============================================================================

export const FONT_FAMILIES = {
  // Latin - Inter Variable (supports weight 100-900, optical size)
  latin: {
    regular: 'InterVariable_400Regular',
    medium: 'InterVariable_500Medium',
    semiBold: 'InterVariable_600SemiBold',
    bold: 'InterVariable_700Bold',
    display: 'InterVariable_400Regular', // Display uses same font, different size/weight
  },
  
  // Urdu - Noto Nastaliq Urdu Variable
  urdu: {
    regular: 'NotoNastaliqUrduVariable_400Regular',
    medium: 'NotoNastaliqUrduVariable_500Medium',
    semiBold: 'NotoNastaliqUrduVariable_600SemiBold',
    bold: 'NotoNastaliqUrduVariable_700Bold',
  },
  
  // Monospace - JetBrains Mono
  mono: {
    regular: 'JetBrainsMonoVariable_400Regular',
    medium: 'JetBrainsMonoVariable_500Medium',
  },
};

/**
 * Material 3 Expressive Type Scale
 * Includes emphasized styles for expressive design
 */
export const TYPE_SCALE = {
  // Display - Large headlines
  displayLarge: { fontSize: 57, lineHeight: 64, fontWeight: '400', letterSpacing: -0.25 },
  displayMedium: { fontSize: 45, lineHeight: 52, fontWeight: '400', letterSpacing: 0 },
  displaySmall: { fontSize: 36, lineHeight: 44, fontWeight: '400', letterSpacing: 0 },
  
  // Headline - Section headers
  headlineLarge: { fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: 0 },
  headlineMedium: { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: 0 },
  headlineSmall: { fontSize: 24, lineHeight: 32, fontWeight: '600', letterSpacing: 0 },
  
  // Title - Card titles, dialog titles
  titleLarge: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: 0 },
  titleMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  titleSmall: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  
  // Body - Reading text
  bodyLarge: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5 },
  bodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.25 },
  bodySmall: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4 },
  
  // Label - Buttons, chips, captions
  labelLarge: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  labelMedium: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
  labelSmall: { fontSize: 11, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
  
  // ============================================================
  // EXPRESSIVE EMPHASIZED STYLES (M3 Expressive)
  // ============================================================
  
  // Emphasized Display - Hero moments, onboarding
  displayLargeEmphasized: { fontSize: 57, lineHeight: 64, fontWeight: '700', letterSpacing: -0.25 },
  displayMediumEmphasized: { fontSize: 45, lineHeight: 52, fontWeight: '700', letterSpacing: 0 },
  displaySmallEmphasized: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: 0 },
  
  // Emphasized Headline - Key actions, important info
  headlineLargeEmphasized: { fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: 0 },
  headlineMediumEmphasized: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: 0 },
  headlineSmallEmphasized: { fontSize: 24, lineHeight: 32, fontWeight: '700', letterSpacing: 0 },
  
  // Emphasized Title - Important cards, dialogs
  titleLargeEmphasized: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: 0 },
  titleMediumEmphasized: { fontSize: 16, lineHeight: 24, fontWeight: '600', letterSpacing: 0.15 },
  titleSmallEmphasized: { fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: 0.1 },
  
  // Emphasized Body - Important reading text
  bodyLargeEmphasized: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.5 },
  bodyMediumEmphasized: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.25 },
  
  // Emphasized Label - Primary buttons, key actions
  labelLargeEmphasized: { fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: 0.1 },
  labelMediumEmphasized: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.5 },
};

/**
 * Get font family for language
 */
export function getFontFamily(language: 'latin' | 'urdu' | 'mono', weight: 'regular' | 'medium' | 'semiBold' | 'bold' = 'regular') {
  const families = FONT_FAMILIES[language as keyof typeof FONT_FAMILIES];
  return (families as Record<string, string>)[weight] || families.regular;
}

/**
 * Get type style for language
 */
export function getTypeStyle(styleKey: keyof typeof TYPE_SCALE, language: 'latin' | 'urdu' = 'latin', emphasized = false) {
  const baseStyle = TYPE_SCALE[styleKey];
  const emphasizedKey = `${styleKey}Emphasized` as keyof typeof TYPE_SCALE;
  const emphasizedStyle = TYPE_SCALE[emphasizedKey];
  
  const style = emphasized && emphasizedStyle ? emphasizedStyle : baseStyle;
  const fontFamily = getFontFamily(language, style.fontWeight as 'regular' | 'medium' | 'semiBold' | 'bold');
  
  return {
    ...style,
    fontFamily,
    fontWeight: style.fontWeight as 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900',
  };
}

// ============================================================================
// SPACING - 4px Base Grid (8px Scale)
// ============================================================================

export const SPACING = {
  0: 0,
  1: 4,    // 4px
  2: 8,    // 8px
  3: 12,   // 12px
  4: 16,   // 16px
  5: 20,   // 20px
  6: 24,   // 24px
  7: 28,   // 28px
  8: 32,   // 32px
  9: 36,   // 36px
  10: 40,  // 40px
  11: 44,  // 44px
  12: 48,  // 48px
  14: 56,  // 56px
  16: 64,  // 64px
  20: 80,  // 80px
  24: 96,  // 96px
  28: 112, // 112px
  32: 128, // 128px
} as const;

// Semantic spacing aliases
export const SPACING_SEMANTIC = {
  none: SPACING[0],
  xs: SPACING[1],      // 4px
  sm: SPACING[2],      // 8px
  md: SPACING[4],      // 16px
  lg: SPACING[6],      // 24px
  xl: SPACING[8],      // 32px
  xxl: SPACING[12],    // 48px
  xxxl: SPACING[16],   // 64px
} as const;

// ============================================================================
// SHAPES - Material 3 Expressive (35 Shapes + Corner Radius)
// ============================================================================

export const BORDER_RADIUS = {
  none: 0,
  xs: 4,       // Extra small - chips, small buttons
  sm: 8,       // Small - buttons, input fields
  md: 12,      // Medium - cards, dialogs
  lg: 16,      // Large - cards, sheets
  xl: 24,      // Extra large - bottom sheets, modals
  xxl: 28,     // Extra extra large - hero cards
  full: 9999,  // Full - pills, circular buttons, avatars
} as const;

// Shape tokens for M3 Expressive (35 shapes)
export const SHAPES = {
  // Basic
  circle: BORDER_RADIUS.full,
  square: BORDER_RADIUS.none,
  roundedSquare: BORDER_RADIUS.lg,
  
  // Pills
  pill: BORDER_RADIUS.full,
  pillSmall: BORDER_RADIUS.sm,
  pillLarge: BORDER_RADIUS.xl,
  
  // Cards
  card: BORDER_RADIUS.lg,
  cardElevated: BORDER_RADIUS.xl,
  cardOutlined: BORDER_RADIUS.lg,
  
  // Sheets
  bottomSheet: BORDER_RADIUS.xxl,
  modal: BORDER_RADIUS.xl,
  dialog: BORDER_RADIUS.lg,
  
  // Buttons
  button: BORDER_RADIUS.full,
  buttonOutlined: BORDER_RADIUS.full,
  buttonTonal: BORDER_RADIUS.full,
  fab: BORDER_RADIUS.full,
  extendedFab: BORDER_RADIUS.full,
  
  // Inputs
  textField: BORDER_RADIUS.md,
  textFieldOutlined: BORDER_RADIUS.md,
  
  // Chips
  chip: BORDER_RADIUS.full,
  filterChip: BORDER_RADIUS.full,
  inputChip: BORDER_RADIUS.full,
  suggestionChip: BORDER_RADIUS.full,
  
  // Navigation
  navBar: BORDER_RADIUS.none,
  navRail: BORDER_RADIUS.none,
  tabIndicator: BORDER_RADIUS.full,
  
  // Avatars
  avatar: BORDER_RADIUS.full,
  avatarSmall: BORDER_RADIUS.full,
  avatarLarge: BORDER_RADIUS.full,
  
  // Progress
  progressLinear: BORDER_RADIUS.full,
  progressCircular: BORDER_RADIUS.full,
  
  // Snackbar
  snackbar: BORDER_RADIUS.lg,
  
  // Tooltip
  tooltip: BORDER_RADIUS.sm,
  
  // Badge
  badge: BORDER_RADIUS.full,
} as const;

// ============================================================================
// ELEVATION & SHADOWS - Material 3 Expressive (5 Levels)
// ============================================================================

export const ELEVATION = {
  level0: { elevation: 0, shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 } },
  level1: { elevation: 1, shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  level2: { elevation: 3, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  level3: { elevation: 6, shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  level4: { elevation: 12, shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  level5: { elevation: 24, shadowOpacity: 0.15, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
} as const;

// Semantic elevation mapping
export const ELEVATION_SEMANTIC = {
  surface: ELEVATION.level0,
  card: ELEVATION.level1,
  cardHover: ELEVATION.level2,
  cardPressed: ELEVATION.level1,
  button: ELEVATION.level1,
  buttonHover: ELEVATION.level2,
  buttonPressed: ELEVATION.level1,
  fab: ELEVATION.level3,
  fabHover: ELEVATION.level4,
  bottomSheet: ELEVATION.level4,
  modal: ELEVATION.level4,
  dialog: ELEVATION.level4,
  dropdown: ELEVATION.level3,
  tooltip: ELEVATION.level3,
  snackbar: ELEVATION.level4,
  navBar: ELEVATION.level1,
} as const;

// ============================================================================
// BREAKPOINTS - Responsive Design
// ============================================================================

export const BREAKPOINTS = {
  xs: 0,      // Phone portrait
  sm: 600,    // Phone landscape / small tablet
  md: 840,    // Tablet portrait
  lg: 1200,   // Tablet landscape / desktop
  xl: 1600,   // Large desktop
} as const;

export const BREAKPOINT_NAMES = {
  xs: 'phone',
  sm: 'phone-landscape',
  md: 'tablet-portrait',
  lg: 'tablet-landscape',
  xl: 'desktop',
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
// ANIMATION TOKENS (Re-exported from motion.ts for convenience)
// ============================================================================

export const ANIMATION = {
  duration: {
    micro: 50,
    fast: 150,
    default: 250,
    slow: 400,
    hero: 600,
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
    decelerated: 'cubic-bezier(0, 0, 0.2, 1)',
    accelerated: 'cubic-bezier(0.4, 0, 1, 1)',
  },
  stagger: {
    item: 50,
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
  extendedFab: {
    height: 48,
    paddingHorizontal: 24,
    gap: 8,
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
    labelGap: 4,
    helperTextGap: 4,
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
  // Colors
  BRAND_COLORS,
  SURFACE_COLORS,
  getSemanticColors,
  
  // Typography
  FONT_FAMILIES,
  TYPE_SCALE,
  getFontFamily,
  getTypeStyle,
  
  // Spacing
  SPACING,
  SPACING_SEMANTIC,
  
  // Shapes
  BORDER_RADIUS,
  SHAPES,
  
  // Elevation
  ELEVATION,
  ELEVATION_SEMANTIC,
  
  // Breakpoints
  BREAKPOINTS,
  BREAKPOINT_NAMES,
  
  // Icons
  ICON_SIZES,
  
  // Animation
  ANIMATION,
  
  // Z-Index
  Z_INDEX,
  
  // Component Defaults
  COMPONENT_DEFAULTS,
};

export default DesignTokens;