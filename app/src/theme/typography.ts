/**
 * Deen.ai Typography Tokens
 * Arabic-inspired modern sans-serif for Latin characters
 * 
 * Brand font: IBM Plex Sans (geometric, modern, excellent Latin coverage)
 * Bundle locally in app/assets/fonts/ in production.
 * Falls back to system sans-serif if custom font is not bundled.
 */

export const FONT_FAMILIES = {
  brand: 'IBM Plex Sans',
  brandFallback: 'sans-serif',
  ui: 'sans-serif',
} as const;

export const FONT_WEIGHTS = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const FONT_SIZES = {
  wordmark: 40,
  tagline: 16,
  bodyLarge: 16,
  bodyMedium: 14,
  bodySmall: 12,
  caption: 12,
  error: 14,
} as const;

export const LINE_HEIGHTS = {
  wordmark: 1.0,
  tagline: 1.5,
  body: 1.6,
} as const;

export const LETTER_SPACING = {
  wordmark: -0.5,
  tagline: 0.2,
  body: 0.2,
} as const;

export interface TypographyTokens {
  wordmark: {
    fontFamily: string;
    fontSize: number;
    fontWeight: string;
    lineHeight: number;
    letterSpacing: number;
  };
  tagline: {
    fontFamily: string;
    fontSize: number;
    fontWeight: string;
    lineHeight: number;
    letterSpacing: number;
  };
  bodyLarge: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  bodyMedium: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  bodySmall: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  labelLarge: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  labelMedium: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  labelSmall: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  caption: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
  error: { fontFamily: string; fontSize: number; fontWeight: string; lineHeight: number; letterSpacing: number };
}

export const TYPOGRAPHY: TypographyTokens = {
  wordmark: {
    fontFamily: FONT_FAMILIES.brand,
    fontSize: FONT_SIZES.wordmark,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.wordmark,
    letterSpacing: LETTER_SPACING.wordmark,
  },
  tagline: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.tagline,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.tagline,
    letterSpacing: LETTER_SPACING.tagline,
  },
  bodyLarge: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.bodyLarge,
    fontWeight: FONT_WEIGHTS.regular,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.bodyMedium,
    fontWeight: FONT_WEIGHTS.regular,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  bodySmall: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.bodySmall,
    fontWeight: FONT_WEIGHTS.regular,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  labelLarge: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.bodyMedium,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  labelMedium: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: 14,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  labelSmall: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: 12,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  caption: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.caption,
    fontWeight: FONT_WEIGHTS.regular,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
  error: {
    fontFamily: FONT_FAMILIES.ui,
    fontSize: FONT_SIZES.error,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.body,
    letterSpacing: LETTER_SPACING.body,
  },
};

export type ThemeMode = 'light' | 'dark' | 'system';
