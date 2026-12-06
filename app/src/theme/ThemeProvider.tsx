/**
 * Theme Provider for Deen.ai — Flagship Edition
 * 
 * Themes:
 * - Light
 * - Dark (Default)
 * - System (follows OS)
 * 
 * Features:
 * - Flagship color surface hierarchy (#07080D dark, #F4F6FB light)
 * - Brand gradient (Sky → Indigo → Emerald)
 * - Arabic font support (Amiri)
 * - Persistent theme selection via AsyncStorage
 * - Haptic feedback toggle
 * - Theme-aware components
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Appearance, ColorSchemeName, Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DesignTokens, getSemanticColors, SURFACE_COLORS, FONT_FAMILIES } from './designTokens';
import { setGlobalHapticsEnabled } from '../motion/motion';

// ============================================================================
// TYPES
// ============================================================================

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  theme: 'light' | 'dark';
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
  colors: ReturnType<typeof getSemanticColors>;
  tokens: typeof DesignTokens;
  isDark: boolean;
  dynamicColorSeed?: string;
  setDynamicColorSeed: (seed?: string) => void;
  // Haptics
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => Promise<void>;
}

const THEME_STORAGE_KEY = '@deen_ai_theme_mode';
const HAPTICS_STORAGE_KEY = '@deen_ai_haptics_enabled';
const DYNAMIC_COLOR_SEED_KEY = '@deen_ai_dynamic_color_seed';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// ============================================================================
// THEME PROVIDER
// ============================================================================

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultMode?: ThemeMode;
}

export function ThemeProvider({ children, defaultMode = 'light' }: ThemeProviderProps) {
  const [mode, setModeState] = useState<ThemeMode>(defaultMode);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [dynamicColorSeed, setDynamicColorSeedState] = useState<string | undefined>(undefined);
  const [hapticsEnabled, setHapticsEnabledState] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const systemTheme = Appearance.getColorScheme() || 'light';

  const computeResolvedTheme = useCallback((themeMode: ThemeMode): 'light' | 'dark' => {
    if (themeMode === 'system') {
      return systemTheme;
    }
    return themeMode;
  }, [systemTheme]);

  useEffect(() => {
    const initTheme = async () => {
      try {
        const storedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        const storedSeed = await AsyncStorage.getItem(DYNAMIC_COLOR_SEED_KEY);
        const storedHaptics = await AsyncStorage.getItem(HAPTICS_STORAGE_KEY);

        if (storedMode) {
          setModeState(storedMode as ThemeMode);
        }
        if (storedSeed) {
          setDynamicColorSeedState(storedSeed);
        }
        if (storedHaptics !== null) {
          const enabled = storedHaptics === 'true';
          setHapticsEnabledState(enabled);
          setGlobalHapticsEnabled(enabled);
        }
      } catch (error) {
        console.warn('Failed to load theme from storage:', error);
      } finally {
        setIsInitialized(true);
      }
    };
    initTheme();
  }, []);

  useEffect(() => {
    setResolvedTheme(computeResolvedTheme(mode));
  }, [mode, computeResolvedTheme]);

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (mode === 'system') {
        setResolvedTheme(colorScheme || 'light');
      }
    });
    return () => subscription.remove();
  }, [mode]);

  const setMode = useCallback(async (newMode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
      setModeState(newMode);
    } catch (error) {
      console.warn('Failed to save theme mode:', error);
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const newMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    await setMode(newMode);
  }, [resolvedTheme, setMode]);

  const setDynamicColorSeed = useCallback(async (seed?: string) => {
    try {
      if (seed) {
        await AsyncStorage.setItem(DYNAMIC_COLOR_SEED_KEY, seed);
      } else {
        await AsyncStorage.removeItem(DYNAMIC_COLOR_SEED_KEY);
      }
      setDynamicColorSeedState(seed);
    } catch (error) {
      console.warn('Failed to save dynamic color seed:', error);
    }
  }, []);

  const setHapticsEnabled = useCallback(async (enabled: boolean) => {
    try {
      setGlobalHapticsEnabled(enabled);
      await AsyncStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
      setHapticsEnabledState(enabled);
    } catch (error) {
      console.warn('Failed to save haptics setting:', error);
    }
  }, []);

  const colors = useMemo(() => getSemanticColors(resolvedTheme === 'dark'), [resolvedTheme]);

  const createStyles = useCallback(<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
    styles: (colors: ReturnType<typeof getSemanticColors>) => T
  ) => {
    return StyleSheet.create(styles(colors));
  }, [colors]);

  const value = useMemo<ThemeContextValue>(() => ({
    theme: resolvedTheme,
    mode,
    setMode,
    toggleTheme,
    colors,
    tokens: DesignTokens,
    isDark: resolvedTheme === 'dark',
    dynamicColorSeed,
    setDynamicColorSeed,
    hapticsEnabled,
    setHapticsEnabled,
  }), [resolvedTheme, mode, colors, dynamicColorSeed, hapticsEnabled]);

  // NEVER return null - render children immediately with default light theme
  // to prevent blank white screen on cold start or resume
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ============================================================================
// THEME-AWARE HOOKS
// ============================================================================

export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
  styleFactory: (colors: ReturnType<typeof getSemanticColors>) => T
): T {
  const { colors } = useTheme();
  return useMemo(() => StyleSheet.create(styleFactory(colors)), [colors]);
}

export function useColor(colorKey: keyof ReturnType<typeof getSemanticColors>): string {
  const { colors } = useTheme();
  return colors[colorKey];
}

export function useSpacing(key: keyof typeof DesignTokens.SPACING_SEMANTIC): number {
  return DesignTokens.SPACING_SEMANTIC[key];
}

export function useBorderRadius(key: keyof typeof DesignTokens.SHAPES): number {
  return DesignTokens.SHAPES[key];
}

export function useElevation(key: keyof typeof DesignTokens.ELEVATION_SEMANTIC) {
  return DesignTokens.ELEVATION_SEMANTIC[key];
}

export function useComponentDefaults<T extends keyof typeof DesignTokens.COMPONENT_DEFAULTS>(
  component: T
): typeof DesignTokens.COMPONENT_DEFAULTS[T] {
  return DesignTokens.COMPONENT_DEFAULTS[component];
}

// ============================================================================
// THEME-AWARE COMPONENT WRAPPERS
// ============================================================================

import { View, ViewStyle, Text, TextStyle } from 'react-native';

interface ThemedViewProps extends React.ComponentPropsWithoutRef<typeof View> {
  children: React.ReactNode;
  variant?: 'surface' | 'card' | 'elevated' | 'outlined';
  style?: ViewStyle;
}

export function ThemedView({ children, variant = 'surface', style, ...props }: ThemedViewProps) {
  const { colors, tokens } = useTheme();

  const baseStyle: ViewStyle = {
    backgroundColor:
      variant === 'surface' ? colors.surface :
      variant === 'card' ? colors.surfaceContainer :
      variant === 'elevated' ? colors.surfaceContainerHigh :
      colors.surfaceContainerHighest,
    borderRadius: tokens.BORDER_RADIUS.lg,
    ...tokens.ELEVATION_SEMANTIC.card,
  };

  const variantStyles: ViewStyle = variant === 'outlined'
    ? { borderWidth: 1, borderColor: colors.outline }
    : {};

  return (
    <View style={[baseStyle, variantStyles, style]} {...props}>
      {children}
    </View>
  );
}

interface ThemedTextProps extends React.ComponentPropsWithoutRef<typeof Text> {
  variant?: keyof typeof DesignTokens.TYPE_SCALE;
  emphasized?: boolean;
  color?: keyof ReturnType<typeof getSemanticColors>;
  language?: 'latin' | 'urdu' | 'arabic';
  style?: TextStyle;
}

export function ThemedText({
  children,
  variant = 'bodyLarge',
  emphasized = false,
  color,
  language = 'latin',
  style,
  ...props
}: ThemedTextProps) {
  const { colors, tokens } = useTheme();
  const isDark = useTheme().isDark;

  const textStyle = tokens.getTypeStyle(variant, language, emphasized);
  const colorValue = color ? colors[color] : colors.onSurface;

  return (
    <Text
      style={[
        textStyle,
        { color: colorValue },
        style,
      ]}
      {...props}
    >
      {children}
    </Text>
  );
}

// ============================================================================
// EXPORTS
// ============================================================================

export { DesignTokens } from './designTokens';
export { Motion, triggerHaptic } from '../motion/motion';

export default ThemeProvider;
