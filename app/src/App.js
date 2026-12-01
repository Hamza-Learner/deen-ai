import React, { useState, useEffect } from 'react';
import { StatusBar, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import SplashScreen from './screens/SplashScreen';
import LandingScreen from './screens/LandingScreen';
import DashboardScreen from './screens/DashboardScreen';
import ChatScreen from './screens/ChatScreen';
import HistoryScreen from './screens/HistoryScreen';
import SettingsScreen from './screens/SettingsScreen';
import SourceDetailScreen from './screens/SourceDetailScreen';
import DatabaseSetupScreen from './screens/DatabaseSetupScreen';
import { COLORS } from './theme/designTokens';
import { databaseDownloadService } from './services/databaseDownloadService';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    async function init() {
      const ready = await databaseDownloadService.isDatabaseReady();
      setDbReady(ready);
      setIsReady(true);
    }
    init();
  }, []);

  const TabIcon = ({ icon, color }) => <Text style={{ color }}>{icon}</Text>;

  const TabNavigator = () => (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#18181F',
          borderTopWidth: 0,
          height: 76,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIconStyle: { width: 24, height: 24 },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <TabIcon icon="🏠" color={color} />,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ color }) => <TabIcon icon="💬" color={color} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ color }) => <TabIcon icon="📜" color={color} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => <TabIcon icon="⚙️" color={color} />,
        }}
      />
    </Tab.Navigator>
  );

  const StackNavigator = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Root" component={TabNavigator} />
      <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
      <Stack.Screen name="APIKeySetup" component={DatabaseSetupScreen} />
      <Stack.Screen name="SourceDetail" component={SourceDetailScreen} />
      <Stack.Screen name="LanguageSelect" component={SettingsScreen} />
    </Stack.Navigator>
  );

  if (!isReady) {
    return <SplashScreen onReady={() => setIsReady(true)} />;
  }

  if (!dbReady) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  if (showLanding) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Landing" component={LandingScreen} />
          <Stack.Screen name="Root" component={TabNavigator} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Root" component={TabNavigator} />
        <Stack.Screen name="DatabaseSetup" component={DatabaseSetupScreen} />
        <Stack.Screen name="APIKeySetup" component={DatabaseSetupScreen} />
        <Stack.Screen name="SourceDetail" component={SourceDetailScreen} />
        <Stack.Screen name="LanguageSelect" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
