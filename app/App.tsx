/**
 * Deen.ai - App Entry Point
 * Phase 2: Screen 01 - Splash Screen
 * 
 * Navigation architecture:
 *   RootStack (Stack Navigator)
 *   ├── Splash    → SplashScreen (implemented)
 *   ├── Downloading → Placeholder (route contract - Screen 02 pending)
 *   └── Chat      → Placeholder (route contract - Screen 03 pending)
 * 
 * ThemeProvider wraps the entire app for light/dark/system theme support.
 */

import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import SplashScreen from './src/screens/SplashScreen';
import ChatScreen from './src/screens/ChatScreen';
import DownloadingScreen from './src/screens/DownloadingScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createStackNavigator();

// ============================================================================
// ROOT STACK
// ============================================================================

function RootStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Downloading" component={DownloadingScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Chat" component={ChatScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ gestureEnabled: false }} />
    </Stack.Navigator>
  );
}

// ============================================================================
// MAIN APP
// ============================================================================

function AppContent() {
  const { isDark, colors } = useTheme();

  return (
    <NavigationContainer>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={Platform.OS === 'android'}
      />
      <RootStack />
    </NavigationContainer>
  );
}

// ============================================================================
// APP ROOT
// ============================================================================

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider defaultMode="system">
        <AppContent />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
