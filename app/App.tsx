/**
 * Deen.ai - Main App Entry Point
 * 
 * Material 3 Expressive + React Native + Expo + TypeScript
 * Features:
 * - 3 Theme modes (Light, Dark, System)
 * - 4 Bottom Tab Navigation
 * - Modal/Sheet Navigation
 * - Material 3 Expressive Motion
 * - Dynamic Color Support
 */

import React, { useEffect, useState } from 'react';
import { StatusBar, Platform, Dimensions } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useSharedValue, withSpring, Easing } from 'react-native-reanimated';

import { ThemeProvider, useTheme, ThemeMode } from './src/theme/ThemeProvider';
import { Motion, triggerHaptic } from './src/motion/motion';
import { DesignTokens } from './src/theme/designTokens';

// ============================================================================
// SCREEN IMPORTS
// ============================================================================

// Primary Screens (Bottom Tabs)
import DashboardScreen from './src/screens/DashboardScreen';
import ChatScreen from './src/screens/ChatScreen';
import LibraryScreen from './src/screens/LibraryScreen';

// Modal/Sheet Screens
import SplashScreen from './src/screens/SplashScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import DatabaseSetupScreen from './src/screens/DatabaseSetupScreen';
import SourceDetailSheet from './src/screens/SourceDetailSheet';
import LanguagePickerSheet from './src/screens/LanguagePickerSheet';
import ThemePickerSheet from './src/screens/ThemePickerSheet';
import ChatOptionsSheet from './src/screens/ChatOptionsSheet';
import { databaseDownloadService } from './src/services/databaseDownloadService';

// Full-Screen Screens
import SearchScreen from './src/screens/SearchScreen';
import BookmarksScreen from './src/screens/BookmarksScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import HistoryScreen from './src/screens/HistoryScreen';

// ============================================================================
// SHEET WRAPPER COMPONENTS
// ============================================================================

import { RouteProp, NavigationProp } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';

type SourceDetailRoute = RouteProp<{ SourceDetail: { source: any; onClose: () => void } }, 'SourceDetail'>;
type SourceDetailNav = NavigationProp<{ SourceDetail: { source: any; onClose: () => void } }>;

function SourceDetailScreen({ route, navigation }: {
  route: SourceDetailRoute;
  navigation: SourceDetailNav;
}) {
  const { source, onClose } = route.params;
  const handleClose = onClose || (() => navigation.goBack());
  return <SourceDetailSheet source={source} onClose={handleClose} />;
}

type LanguageRoute = RouteProp<{ LanguagePicker: { selectedLanguage: string; onSelect: (lang: string) => void; onClose: () => void } }, 'LanguagePicker'>;
type LanguageNav = NavigationProp<{ LanguagePicker: { selectedLanguage: string; onSelect: (lang: string) => void; onClose: () => void } }>;

function LanguagePickerScreen({ route, navigation }: {
  route: LanguageRoute;
  navigation: LanguageNav;
}) {
  const { selectedLanguage, onSelect, onClose } = route.params;
  const handleClose = onClose || (() => navigation.goBack());
  return <LanguagePickerSheet selectedLanguage={selectedLanguage} onSelect={onSelect} onClose={handleClose} />;
}

type ThemeRoute = RouteProp<{ ThemePicker: { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void } }, 'ThemePicker'>;
type ThemeNav = NavigationProp<{ ThemePicker: { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void } }>;

function ThemePickerScreen({ route, navigation }: {
  route: ThemeRoute;
  navigation: ThemeNav;
}) {
  const { currentMode, onModeChange, dynamicColorSeed, onColorSeedChange, onClose } = route.params as { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void };
  const handleClose = onClose || (() => navigation.goBack());
  return <ThemePickerSheet currentMode={currentMode} onModeChange={onModeChange} dynamicColorSeed={dynamicColorSeed} onColorSeedChange={onColorSeedChange} onClose={handleClose} />;
}

type ChatOptionsMessage = { id: string; text: string; sender: 'user' | 'bot'; date: string; source: string };

type ChatOptionsRoute = RouteProp<{ ChatOptions: { message: ChatOptionsMessage; onCopy: () => void; onEdit: () => void; onRetry: () => void; onBookmark: () => void; onDelete: () => void; onClose: () => void } }, 'ChatOptions'>;
type ChatOptionsNav = NavigationProp<{ ChatOptions: { message: ChatOptionsMessage; onCopy: () => void; onEdit: () => void; onRetry: () => void; onBookmark: () => void; onDelete: () => void; onClose: () => void } }>;

function ChatOptionsScreen({ route, navigation }: {
  route: ChatOptionsRoute;
  navigation: ChatOptionsNav;
}) {
  const { message, onCopy, onEdit, onRetry, onBookmark, onDelete, onClose } = route.params as { message: ChatOptionsMessage; onCopy: () => void; onEdit: () => void; onRetry: () => void; onBookmark: () => void; onDelete: () => void; onClose: () => void };
  const handleClose = onClose || (() => navigation.goBack());
  return <ChatOptionsSheet message={message} onCopy={onCopy} onEdit={onEdit} onRetry={onRetry} onBookmark={onBookmark} onDelete={onDelete} onClose={handleClose} />;
}

// ============================================================================
// NAVIGATION SETUP
// ============================================================================

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Tab Bar Icons with Motion
function TabIcon({ 
  icon, 
  focused, 
  color, 
  size = 24 
}: { 
  icon: string; 
  focused: boolean; 
  color: string; 
  size?: number; 
}) {
  const { tokens } = useTheme();
  const scale = useSharedValue(focused ? 1.15 : 1);
  
  useEffect(() => {
    scale.value = withSpring(focused ? 1.15 : 1, { 
      stiffness: 500, 
      damping: 35, 
      mass: 1 
    });
  }, [focused]);
  
  return (
    <Animated.Text
      style={{
        fontSize: size * scale.value,
        color,
        transform: [{ scale: scale.value }],
      }}
    >
      {icon}
    </Animated.Text>
  );
}

// ============================================================================
// TAB NAVIGATOR
// ============================================================================

function TabNavigator() {
  const { colors, tokens, isDark } = useTheme();
  
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          fontFamily: DesignTokens.FONT_FAMILIES.latin.medium,
        },
        tabBarStyle: {
          backgroundColor: colors.surfaceContainer,
          borderTopWidth: 0,
          height: 76,
          paddingBottom: Platform.OS === 'ios' ? 8 : 0,
          ...DesignTokens.ELEVATION_SEMANTIC.navBar,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon="🏠" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon="💬" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryScreen}
        options={{
          tabBarLabel: 'Library',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon="📚" focused={focused} color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// ============================================================================
// STACK NAVIGATOR (Root)
// ============================================================================

function RootStack() {
  const { colors, tokens } = useTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: colors.surface },
        cardOverlayEnabled: true,
        cardStyleInterpolator: ({ current: { progress } }) => {
          const opacity = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1],
          });
          return { cardStyle: { opacity } };
        },
      }}
    >
      {/* Root Tabs */}
      <Stack.Screen name="Root" component={TabNavigator} />
      
      {/* Modal Sheets */}
      <Stack.Screen 
        name="SourceDetail" 
        component={SourceDetailScreen as any}
        options={{
          presentation: 'transparentModal',
          cardOverlayEnabled: true,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="LanguagePicker" 
        component={LanguagePickerScreen as any}
        options={{
          presentation: 'transparentModal',
          cardOverlayEnabled: true,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="ThemePicker" 
        component={ThemePickerScreen as any}
        options={{
          presentation: 'transparentModal',
          cardOverlayEnabled: true,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="ChatOptions" 
        component={ChatOptionsScreen as any}
        options={{
          presentation: 'transparentModal',
          cardOverlayEnabled: true,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      
      {/* Full-Screen Screens */}
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="Bookmarks" component={BookmarksScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
    </Stack.Navigator>
  );
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

function AppContent() {
  const { isDark, colors, tokens } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [dbReady, setDbReady] = useState(false);

  // Initialize app
  useEffect(() => {
    const init = async () => {
      try {
        // Check if onboarding completed
        const onboardingDone = await AsyncStorage.getItem('@deen_ai_onboarding_done');
        if (!onboardingDone) {
          setShowOnboarding(true);
        }
        
        // Check database
        const isDbReady = await databaseDownloadService.isDatabaseReady();
        setDbReady(isDbReady);
        
        // Simulate splash duration
        await new Promise(resolve => setTimeout(resolve, 2000));
        setShowSplash(false);
        setIsReady(true);
      } catch (error) {
        console.error('Init error:', error);
        setShowSplash(false);
        setIsReady(true);
      }
    };
    init();
  }, []);

  // Status bar
  useEffect(() => {
    StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    StatusBar.setBackgroundColor(colors.surface);
  }, [isDark, colors.surface]);

  if (!isReady) {
    return null;
  }

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (showOnboarding) {
    return (
      <OnboardingScreen 
        onComplete={() => {
          AsyncStorage.setItem('@deen_ai_onboarding_done', 'true');
          setShowOnboarding(false);
        }} 
      />
    );
  }

  if (!dbReady) {
    return (
      <DatabaseSetupScreen onComplete={() => setDbReady(true)} />
    );
  }

  return (
    <NavigationContainer>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
        translucent={Platform.OS === 'android'}
      />
      <RootStack />
    </NavigationContainer>
  );
}

// ============================================================================
// MAIN APP WITH THEME PROVIDER
// ============================================================================

export default function App() {
  return (
    <ThemeProvider defaultMode="system">
      <AppContent />
    </ThemeProvider>
  );
}

// ============================================================================
// EXPORTS FOR SCREENS
// ============================================================================

export { useTheme, useThemedStyles, useColor, useSpacing, useBorderRadius, useElevation, useComponentDefaults } from './src/theme/ThemeProvider';
export { Motion, triggerHaptic } from './src/motion/motion';
export { DesignTokens } from './src/theme/designTokens';