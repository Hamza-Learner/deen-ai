/**
 * Deen.ai — Main Entry Point (Flagship Edition)
 * 
 * Navigation:
 * - Stack navigator for modals (DatabaseSetup, SourceDetail, etc.)
 * - Custom 3-tab floating frosted pill dock: Home (Dashboard), Chat, Settings
 * - History moved inside Chat via hamburger drawer
 * - Backdrop blur on pill dock
 */
import React, { useState, useEffect } from 'react';
import {
  StatusBar,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { BlurView } from 'expo-blur';
import { Home, MessageSquare, Settings } from 'lucide-react-native';

import { ThemeProvider, useTheme } from './theme/ThemeProvider';
import SplashScreen from './screens/SplashScreen';
import LandingScreen from './screens/LandingScreen';
import DashboardScreen from './screens/DashboardScreen';
import ChatScreen from './screens/ChatScreen';
import SettingsScreen from './screens/SettingsScreen';
import SourceDetailScreen from './screens/SourceDetailScreen';
import DatabaseSetupScreen from './screens/DatabaseSetupScreen';
import { databaseDownloadService } from './services/databaseDownloadService';

const Stack = createStackNavigator();

const TAB_ITEMS = [
  { id: 'Dashboard', label: 'Home', Icon: Home },
  { id: 'Chat', label: 'Chat', Icon: MessageSquare },
  { id: 'Settings', label: 'Settings', Icon: Settings },
];

function RootContent({ navigation, activeTab, setActiveTab }) {
  return (
    <View style={{ flex: 1 }}>
      {activeTab === 'Dashboard' && <DashboardScreen navigation={navigation} />}
      {activeTab === 'Chat' && <ChatScreen navigation={navigation} />}
      {activeTab === 'Settings' && <SettingsScreen navigation={navigation} />}
      {activeTab !== 'Chat' && (
        <PillNav navigation={navigation} activeTab={activeTab} setActiveTab={setActiveTab} />
      )}
    </View>
  );
}

function PillNav({ navigation, activeTab, setActiveTab }) {
  const { colors } = useTheme();

  return (
    <BlurView
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 16,
        height: 56,
        borderRadius: 9999,
        backgroundColor: colors.isDark
          ? 'rgba(15, 17, 26, 0.85)'
          : 'rgba(255, 255, 255, 0.9)',
        borderWidth: 1,
        borderColor: colors.isDark
          ? 'rgba(255, 255, 255, 0.15)'
          : 'rgba(15, 23, 42, 0.1)',
      }}
      intensity={20}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingHorizontal: 6,
        }}
      >
        {TAB_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setActiveTab(item.id)}
              activeOpacity={0.8}
              style={[
                styles.pillItem,
                active && {
                  backgroundColor: 'rgba(56, 189, 248, 0.15)',
                  borderWidth: 1,
                  borderColor: 'rgba(56, 189, 248, 0.45)',
                },
              ]}
            >
              <item.Icon size={22} color={active ? '#38BDF8' : colors.onSurfaceVariant} strokeWidth={2} />
              <TextStyled
                text={item.label}
                active={active}
                colors={colors}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </BlurView>
  );
}

function TextStyled({ text, active, colors }) {
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: active ? '700' : '500',
        color: active ? '#38BDF8' : colors.onSurfaceVariant,
        marginTop: 2,
      }}
    >
      {text}
    </Text>
  );
}

const styles = {
  pillItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 22,
    minWidth: 70,
  },
};

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [dbReady, setDbReady] = useState(false);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const { colors } = useTheme();

  useEffect(() => {
    async function init() {
      const ready = await databaseDownloadService.isDatabaseReady();
      setDbReady(ready);
      setIsReady(true);
    }
    init();
  }, []);

  if (!isReady) {
    return (
      <ThemeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#07080D" />
        <SplashScreen
          onReady={() => {
            setIsReady(true);
            setActiveTab('Dashboard');
            setShowLanding(false);
          }}
        />
      </ThemeProvider>
    );
  }

  if (!dbReady) {
    return (
      <ThemeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#07080D" />
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </ThemeProvider>
    );
  }

  if (showLanding) {
    return (
      <ThemeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#07080D" />
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Landing" component={LandingScreen} />
            <Stack.Screen
              name="Root"
              component={({ navigation }) => <RootContent navigation={navigation} activeTab={activeTab} setActiveTab={setActiveTab} />}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <StatusBar barStyle="light-content" backgroundColor="#07080D" />
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="Root"
            component={({ navigation }) => <RootContent navigation={navigation} activeTab={activeTab} setActiveTab={setActiveTab} />}
          />
          <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
          <Stack.Screen name="APIKeySetup" component={DatabaseSetupScreen} />
          <Stack.Screen name="SourceDetail" component={SourceDetailScreen} />
          <Stack.Screen name="LanguageSelect" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </ThemeProvider>
  );
}
