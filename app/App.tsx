/**
 * Deen.ai - Main App Entry Point
 * Flagship Edition - 3 Tab Floating Frosted Pill Dock
 */

import React, { useEffect, useState, useCallback } from 'react';
import { StatusBar, Platform, Dimensions, AppState } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useSharedValue, withSpring, Easing, useAnimatedStyle } from 'react-native-reanimated';
import { Home, MessageSquare, Settings } from 'lucide-react-native';

import { ThemeProvider, useTheme, ThemeMode } from './src/theme/ThemeProvider';
import { Motion, triggerHaptic } from './src/motion/motion';
import { DesignTokens } from './src/theme/designTokens';
import { CrashBoundary } from './src/components/LiveInspector';

// ============================================================================
// SCREEN IMPORTS
// ============================================================================

// Primary Screens (Bottom Tabs - 3 tabs only)
import DashboardScreen from './src/screens/DashboardScreen';
import ChatScreen from './src/screens/ChatScreen';
import SettingsScreen from './src/screens/SettingsScreen';

// Modal/Sheet Screens
import SplashScreen from './src/screens/SplashScreen';
import DatabaseSetupScreen from './src/screens/DatabaseSetupScreen';
import SourceDetailSheet from './src/screens/SourceDetailSheet';
import LanguagePickerSheet from './src/screens/LanguagePickerSheet';
import ThemePickerSheet from './src/screens/ThemePickerSheet';
import ChatOptionsSheet from './src/screens/ChatOptionsSheet';
import { databaseDownloadService } from './src/services/databaseDownloadService';
import { dbService } from './src/services/databaseService';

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
  const params = route.params || {} as { source: any; onClose: () => void };
  const { source, onClose } = params;
  const handleClose = onClose || (() => navigation.goBack());
  return <SourceDetailSheet source={source} onClose={handleClose} />;
}

type LanguageRoute = RouteProp<{ LanguagePicker: { selectedLanguage: string; onSelect: (lang: string) => void; onClose: () => void } }, 'LanguagePicker'>;
type LanguageNav = NavigationProp<{ LanguagePicker: { selectedLanguage: string; onSelect: (lang: string) => void; onClose: () => void } }>;

function LanguagePickerScreen({ route, navigation }: {
  route: LanguageRoute;
  navigation: LanguageNav;
}) {
  const params = route.params || {} as { selectedLanguage: string; onSelect: (lang: string) => void; onClose: () => void };
  const { selectedLanguage, onSelect, onClose } = params;
  const handleClose = onClose || (() => navigation.goBack());
  return <LanguagePickerSheet selectedLanguage={selectedLanguage} onSelect={onSelect} onClose={handleClose} />;
}

type ThemeRoute = RouteProp<{ ThemePicker: { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void } }, 'ThemePicker'>;
type ThemeNav = NavigationProp<{ ThemePicker: { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void } }>;

function ThemePickerScreen({ route, navigation }: {
  route: ThemeRoute;
  navigation: ThemeNav;
}) {
  const params = route.params || {} as { currentMode: 'light' | 'dark' | 'system'; onModeChange: (mode: 'light' | 'dark' | 'system') => void; dynamicColorSeed?: string; onColorSeedChange: (seed?: string) => void; onClose: () => void };
  const { currentMode, onModeChange, dynamicColorSeed, onColorSeedChange, onClose } = params;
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
  const params = route.params || {} as { message: ChatOptionsMessage; onCopy: () => void; onEdit: () => void; onRetry: () => void; onBookmark: () => void; onDelete: () => void; onClose: () => void };
  const { message, onCopy, onEdit, onRetry, onBookmark, onDelete, onClose } = params;
  const handleClose = onClose || (() => navigation.goBack());
  return <ChatOptionsSheet message={message} onCopy={onCopy} onEdit={onEdit} onRetry={onRetry} onBookmark={onBookmark} onDelete={onDelete} onClose={handleClose} />;
}

// ============================================================================
// NAVIGATION SETUP
// ============================================================================

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Tab Bar Icons with Motion - using Animated.View for scale (not size * scale.value)
function TabIcon({ 
  icon, 
  focused, 
  color, 
  size = 24 
}: { 
  icon: React.ReactNode; 
  focused: boolean; 
  color: string; 
  size?: number; 
}) {
  const scale = useSharedValue(focused ? 1.15 : 1);
   
  useEffect(() => {
    scale.value = withSpring(focused ? 1.15 : 1, { 
      stiffness: 500, 
      damping: 35, 
      mass: 1 
    });
  }, [focused]);
   
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
   
  return (
    <Animated.View style={[iconStyle]}>
      {React.cloneElement(icon as React.ReactElement, { size, color, strokeWidth: 2 })}
    </Animated.View>
  );
}

// ============================================================================
// TAB NAVIGATOR (3-tab Floating Frosted Pill Dock)
// ============================================================================

function TabNavigator() {
  const { colors, isDark } = useTheme();

  const pillTabBarStyle: any = {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: isDark ? 'rgba(15,17,26,0.90)' : 'rgba(255,255,255,0.92)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    ...DesignTokens.ELEVATION_SEMANTIC.navBar,
  };

  return (
    <Tab.Navigator
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          fontFamily: DesignTokens.FONT_FAMILIES.latin.medium,
        },
        tabBarStyle: pillTabBarStyle,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon={<Home />} focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon={<MessageSquare />} focused={focused} color={color} size={size} />
          ),
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon icon={<Settings />} focused={focused} color={color} size={size} />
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
  const { colors } = useTheme();
  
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
      <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
      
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
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

function AppContent() {
  const { isDark, colors } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const [dbReady, setDbReady] = useState(false);
  const [dbChecked, setDbChecked] = useState(false);

  // Check if local database is already downloaded while splash plays
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const ready = await databaseDownloadService.isDatabaseReady();
        if (mounted) {
          setDbReady(Boolean(ready));
          setDbChecked(true);
        }
      } catch {
        if (mounted) {
          setDbReady(false);
          setDbChecked(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSplashComplete = useCallback(async () => {
    if (!dbChecked) {
      try {
        const ready = await databaseDownloadService.isDatabaseReady();
        setDbReady(Boolean(ready));
      } catch {
        setDbReady(false);
      }
      setDbChecked(true);
    }
    setShowSplash(false);
  }, [dbChecked]);

  // AppState listener - do NOT reset showSplash or dbReady on resume
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
        if (Platform.OS === 'android') {
          StatusBar.setBackgroundColor(colors.surface);
        }
      }
    });
    return () => subscription.remove();
  }, [isDark, colors.surface]);

  // Status bar
  useEffect(() => {
    StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(colors.surface);
    }
  }, [isDark, colors.surface]);

  // NEVER return null - always render SplashScreen or Surface view to prevent white screen
  if (showSplash) {
    return (
      <CrashBoundary>
        <SplashScreen onComplete={handleSplashComplete} />
      </CrashBoundary>
    );
  }

  if (!dbReady) {
    return (
      <CrashBoundary>
        <DatabaseSetupScreen onComplete={() => setDbReady(true)} />
      </CrashBoundary>
    );
  }

  return (
    <CrashBoundary>
      <NavigationContainer>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={colors.surface}
          translucent={Platform.OS === 'android'}
        />
        <RootStack />
      </NavigationContainer>
    </CrashBoundary>
  );
}

// ============================================================================
// MAIN APP WITH THEME PROVIDER
// ============================================================================

export default function App() {
  return (
    <ThemeProvider defaultMode="light">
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
