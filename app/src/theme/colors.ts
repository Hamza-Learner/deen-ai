/**
 * Deen.ai Color Tokens
 * Brand palette per Phase 2 specification
 * 
 * Light theme:
 *   Background: #F5F3F0
 *   Primary: #7778F7
 *   Secondary: #A99AFB
 *   Accent: #C7BDFE
 *   Main text: #242536
 *   Secondary text: #656575
 * 
 * Dark theme:
 *   Background: #171824
 *   Primary: #8988FF
 *   Secondary: #A99AFB
 *   Accent: #C7BDFE
 *   Main text: #F4F1FF
 *   Secondary text: #B8B5C9
 */

export type ColorScheme = 'light' | 'dark';

// Light theme colors
export const LIGHT_COLORS = {
  background: '#F5F3F0',
  surface: '#FFFFFF',
  surfaceContainer: '#F5F3F0',
  surfaceContainerHigh: '#E8E5DF',
  primary: '#7778F7',
  primaryContainer: '#E3E2FC',
  secondary: '#A99AFB',
  accent: '#C7BDFE',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#242536',
  mainText: '#242536',
  secondaryText: '#656575',
  border: '#E8E5DF',
  error: '#EF4444',
  errorContainer: '#FDECEC',
  onErrorContainer: '#EF4444',
  success: '#22C55E',
  inverseSurface: '#242536',
  inverseOnSurface: '#F5F3F0',
} as const;

// Dark theme colors
export const DARK_COLORS = {
  background: '#171824',
  surface: '#1E1F2C',
  surfaceContainer: '#171824',
  surfaceContainerHigh: '#2A2B3A',
  primary: '#8988FF',
  primaryContainer: '#2A2B3A',
  secondary: '#A99AFB',
  accent: '#C7BDFE',
  onPrimary: '#171824',
  onPrimaryContainer: '#F4F1FF',
  mainText: '#F4F1FF',
  secondaryText: '#B8B5C9',
  border: '#2A2B3A',
  error: '#FF6B6B',
  errorContainer: '#3A1A1A',
  onErrorContainer: '#FF6B6B',
  success: '#4CAF50',
  inverseSurface: '#F4F1FF',
  inverseOnSurface: '#171824',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  primary: string;
  primaryContainer: string;
  secondary: string;
  accent: string;
  onPrimary: string;
  onPrimaryContainer: string;
  mainText: string;
  secondaryText: string;
  border: string;
  error: string;
  errorContainer: string;
  onErrorContainer: string;
  success: string;
  inverseSurface: string;
  inverseOnSurface: string;
}

export const getThemeColors = (scheme: ColorScheme): ThemeColors => {
  return scheme === 'light' ? LIGHT_COLORS : DARK_COLORS;
};

export const THEME_STORAGE_KEY = '@deen_ai_theme_mode';
