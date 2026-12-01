import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

export default function AppNavigator({ screens }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Root Tabs */}
      <Stack.Screen name="Root">
        {(props) => (
          <Tab.Navigator
            screenOptions={{
              tabBarStyle: { backgroundColor: '#18181F', borderTopWidth: 0 },
              tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
              tabBarIconStyle: { width: 24, height: 24 },
            }}
          >
            <Tab.Screen
              name="Dashboard"
              component={screens.DashboardScreen}
              options={{ tabBarLabel: 'Home', tabBarIcon: ({ color }) => screens.HomeIcon({ color }) }}
            />
            <Tab.Screen
              name="Chat"
              component={screens.ChatScreen}
              options={{ tabBarLabel: 'Chat', tabBarIcon: ({ color }) => screens.ChatIcon({ color }) }}
            />
            <Tab.Screen
              name="History"
              component={screens.HistoryScreen}
              options={{ tabBarLabel: 'History', tabBarIcon: ({ color }) => screens.HistoryIcon({ color }) }}
            />
            <Tab.Screen
              name="Settings"
              component={screens.SettingsScreen}
              options={{ tabBarLabel: 'Settings', tabBarIcon: ({ color }) => screens.SettingsIcon({ color }) }}
            />
          </Tab.Navigator>
        )}
      </Stack.Screen>

      {/* Modals / Stack screens pushed on top */}
      <Stack.Screen name="DatabaseSetup" component={screens.DatabaseSetupScreen} />
      <Stack.Screen name="APIKeySetup" component={screens.APIKeyScreen} />
      <Stack.Screen name="SourceDetail" component={screens.SourceDetailScreen} />
      <Stack.Screen name="LanguageSelect" component={screens.LanguageSelectScreen} />
    </Stack.Navigator>
  );
}
