/**
 * Deen.ai Theme Provider
 * 
 * Theme modes: System (default), Light, Dark
 * Persists explicit preference via AsyncStorage
 * Resolves system appearance when mode is 'system'
 * Theme changes do not restart the app or reset initialization
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Appearance, ColorSchemeName, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getThemeColors, LIGHT_COLORS, DARK_COLORS, THEME_STORAGE_KEY, ColorScheme } from './colors';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  theme: 'light' | 'dark';
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => Promise<void>;
  colors: ReturnType<typeof getThemeColors>;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

const DEFAULT_MODE: ThemeMode = 'system';

export function ThemeProvider({ children, defaultMode = DEFAULT_MODE }: { children: React.ReactNode; defaultMode?: ThemeMode }) {
  const [mode, setModeState] = useState<ThemeMode>(defaultMode);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(
    defaultMode === 'system' ? ((Appearance.getColorScheme() || 'dark') as 'light' | 'dark') : defaultMode
  );
  const [isInitialized, setIsInitialized] = useState(false);

  const systemTheme = Appearance.getColorScheme() || 'dark';
  const computeResolvedTheme = useCallback((themeMode: ThemeMode): 'light' | 'dark' => {
    if (themeMode === 'system') {
      return (systemTheme as 'light' | 'dark') || 'dark';
    }
    return themeMode;
  }, [systemTheme]);

  // Load saved theme preference from AsyncStorage
  useEffect(() => {
    const initTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setModeState(stored);
        }
      } catch (error) {
        console.warn('Failed to load theme preference:', error);
      } finally {
        setIsInitialized(true);
      }
    };
    initTheme();
  }, []);

  // Resolve theme when mode or system changes
  useEffect(() => {
    setResolvedTheme(computeResolvedTheme(mode));
  }, [mode, computeResolvedTheme]);

  // Listen for system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (mode === 'system') {
        setResolvedTheme((colorScheme as 'light' | 'dark') || 'dark');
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

  const colors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);

  const value = useMemo<ThemeContextValue>(() => ({
    theme: resolvedTheme,
    mode,
    setMode,
    colors,
    isDark: resolvedTheme === 'dark',
  }), [resolvedTheme, mode, colors]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
