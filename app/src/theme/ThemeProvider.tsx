/**
 * Theme Provider for Deen.ai
 * 
 * Implements Material 3 Expressive theming with 3 modes:
 * - Light
 * - Dark (Default)
 * - System (follows OS)
 * 
 * Features:
 * - Dynamic color support (Android 14+)
 * - Persistent theme selection
 * - Theme-aware components
 * - Dynamic color seed from wallpaper
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Appearance, ColorSchemeName, Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DesignTokens, getSemanticColors, SURFACE_COLORS } from './designTokens';

// ============================================================================
// TYPES
// ============================================================================

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  // Current resolved theme
  theme: 'light' | 'dark';
  // User selected mode
  mode: ThemeMode;
  // Set theme mode
  setMode: (mode: ThemeMode) => Promise<void>;
  // Toggle between light/dark
  toggleTheme: () => Promise<void>;
  // Semantic colors for current theme
  colors: ReturnType<typeof getSemanticColors>;
  // Raw design tokens
  tokens: typeof DesignTokens;
  // Check if dark mode
  isDark: boolean;
  // Dynamic color support
  dynamicColorSeed?: string;
  setDynamicColorSeed: (seed?: string) => void;
}

const THEME_STORAGE_KEY = '@deen_ai_theme_mode';
const DYNAMIC_COLOR_SEED_KEY = '@deen_ai_dynamic_color_seed';

// ============================================================================
// THEME CONTEXT
// ============================================================================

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

export function ThemeProvider({ children, defaultMode = 'system' }: ThemeProviderProps) {
  const [mode, setModeState] = useState<ThemeMode>(defaultMode);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('dark');
  const [dynamicColorSeed, setDynamicColorSeedState] = useState<string | undefined>(undefined);
  const [isInitialized, setIsInitialized] = useState(false);

  // Resolve system theme
  const systemTheme = Appearance.getColorScheme() || 'dark';

  // Compute resolved theme based on mode
  const computeResolvedTheme = useCallback((themeMode: ThemeMode): 'light' | 'dark' => {
    if (themeMode === 'system') {
      return systemTheme;
    }
    return themeMode;
  }, [systemTheme]);

  // Initialize theme from storage
  useEffect(() => {
    const initTheme = async () => {
      try {
        const storedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        const storedSeed = await AsyncStorage.getItem(DYNAMIC_COLOR_SEED_KEY);
        
        if (storedMode) {
          setModeState(storedMode as ThemeMode);
        }
        if (storedSeed) {
          setDynamicColorSeedState(storedSeed);
        }
      } catch (error) {
        console.warn('Failed to load theme from storage:', error);
      } finally {
        setIsInitialized(true);
      }
    };
    initTheme();
  }, []);

  // Update resolved theme when mode or system theme changes
  useEffect(() => {
    setResolvedTheme(computeResolvedTheme(mode));
  }, [mode, computeResolvedTheme]);

  // Listen for system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (mode === 'system') {
        setResolvedTheme(colorScheme || 'dark');
      }
    });
    return () => subscription.remove();
  }, [mode]);

  // Persist mode changes
  const setMode = useCallback(async (newMode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
      setModeState(newMode);
    } catch (error) {
      console.warn('Failed to save theme mode:', error);
    }
  }, []);

  // Toggle between light and dark (skips system)
  const toggleTheme = useCallback(async () => {
    const newMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    await setMode(newMode);
  }, [resolvedTheme, setMode]);

  // Persist dynamic color seed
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

  // Get semantic colors for current theme
  const colors = useMemo(() => getSemanticColors(resolvedTheme === 'dark'), [resolvedTheme]);

  // Create theme-aware stylesheet helper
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
  }), [resolvedTheme, mode, colors, dynamicColorSeed]);

  // Don't render children until initialized to prevent flash
  if (!isInitialized) {
    return null;
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ============================================================================
// THEME-AWARE HOOKS
// ============================================================================

/**
 * Hook to get theme-aware styles
 * Usage: const styles = useThemedStyles(styleFactory);
 */
export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
  styleFactory: (colors: ReturnType<typeof getSemanticColors>) => T
): T {
  const { colors } = useTheme();
  return useMemo(() => StyleSheet.create(styleFactory(colors)), [colors]);
}

/**
 * Hook to get a specific color value
 */
export function useColor(colorKey: keyof ReturnType<typeof getSemanticColors>): string {
  const { colors } = useTheme();
  return colors[colorKey];
}

/**
 * Hook to get spacing value
 */
export function useSpacing(key: keyof typeof DesignTokens.SPACING_SEMANTIC): number {
  return DesignTokens.SPACING_SEMANTIC[key];
}

/**
 * Hook to get border radius value
 */
export function useBorderRadius(key: keyof typeof DesignTokens.SHAPES): number {
  return DesignTokens.SHAPES[key];
}

/**
 * Hook to get elevation style
 */
export function useElevation(key: keyof typeof DesignTokens.ELEVATION_SEMANTIC) {
  return DesignTokens.ELEVATION_SEMANTIC[key];
}

/**
 * Hook to get component defaults
 */
export function useComponentDefaults<T extends keyof typeof DesignTokens.COMPONENT_DEFAULTS>(
  component: T
): typeof DesignTokens.COMPONENT_DEFAULTS[T] {
  return DesignTokens.COMPONENT_DEFAULTS[component];
}

// ============================================================================
// THEME-AWARE COMPONENT WRAPPER
// ============================================================================

interface ThemedViewProps extends React.ComponentPropsWithoutRef<typeof View> {
  children: React.ReactNode;
  variant?: 'surface' | 'card' | 'elevated' | 'outlined';
}

import { View, ViewStyle } from 'react-native';

export function ThemedView({ 
  children, 
  variant = 'surface',
  style,
  ...props 
}: ThemedViewProps) {
  const { colors, tokens } = useTheme();
  
  const baseStyle: ViewStyle = {
    backgroundColor: colors[variant === 'surface' ? 'surface' : 
      variant === 'card' ? 'surfaceContainer' :
      variant === 'elevated' ? 'surfaceContainerHigh' :
      'surfaceContainerHighest'],
  };

  const variantStyles: Record<string, ViewStyle> = {
    surface: {},
    card: {
      borderRadius: tokens.BORDER_RADIUS.lg,
      ...tokens.ELEVATION_SEMANTIC.card,
    },
    elevated: {
      borderRadius: tokens.BORDER_RADIUS.xl,
      ...tokens.ELEVATION_SEMANTIC.cardHover,
    },
    outlined: {
      borderRadius: tokens.BORDER_RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.outline,
    },
  };

  return (
    <View
      style={[baseStyle, variantStyles[variant], style]}
      {...props}
    >
      {children}
    </View>
  );
}

// ============================================================================
// THEME-AWARE TEXT COMPONENT
// ============================================================================

import { Text, TextStyle } from 'react-native';

interface ThemedTextProps extends React.ComponentPropsWithoutRef<typeof Text> {
  variant?: keyof typeof DesignTokens.TYPE_SCALE;
  emphasized?: boolean;
  color?: keyof ReturnType<typeof getSemanticColors>;
}

export function ThemedText({ 
  children, 
  variant = 'bodyLarge',
  emphasized = false,
  color,
  style,
  ...props 
}: ThemedTextProps) {
  const { colors, tokens } = useTheme();
  const isDark = useTheme().isDark;
  
  const textStyle = tokens.getTypeStyle(variant, isDark ? 'urdu' : 'latin', emphasized);
  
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