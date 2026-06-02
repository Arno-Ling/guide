/**
 * 智游伴侣·AI 旅行管家 — 主入口
 *
 * 底部导航：地图规划 | 行程 | 我的
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import {
  StatusBar, View, ActivityIndicator, Text,
  TouchableOpacity, StyleSheet,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PaperProvider, MD3LightTheme as DefaultTheme } from 'react-native-paper';
import { Provider as ReduxProvider } from 'react-redux';
import { store } from './src/store';
import { printDevInfo } from './src/config/dev';
import { initSentry } from './src/services/sentry';
import { getAuthState } from './src/services/auth-client';

// Screens
import { LoginScreen } from './src/screens/LoginScreen';
import { MapPlanScreen } from './src/screens/MapPlanScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { PlanTripScreen } from './src/screens/PlanTripScreen';
import { TripDetailScreen } from './src/screens/TripDetailScreen';
import { BookingListScreen } from './src/screens/BookingListScreen';
import { ManualBookingGuide } from './src/screens/ManualBookingGuide';

// ---------- Types ----------

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  PlanTrip: undefined;
  TripDetail: { tripId: string };
  BookingList: { tripId: string };
  ManualGuide: {
    bookingId: string;
    providerName: string;
    productId: string;
    params: Record<string, unknown>;
    fallbackUrl: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// ---------- Bottom Tab Navigator ----------

type TabName = 'map' | 'trips' | 'profile';

interface TabBarProps {
  activeTab: TabName;
  onTabPress: (tab: TabName) => void;
}

function BottomTabBar({ activeTab, onTabPress }: TabBarProps): React.JSX.Element {
  const tabs: { key: TabName; icon: string; label: string }[] = [
    { key: 'map', icon: '🗺️', label: '规划' },
    { key: 'trips', icon: '📋', label: '行程' },
    { key: 'profile', icon: '👤', label: '我的' },
  ];

  return (
    <View style={tabStyles.container}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={tabStyles.tab}
          onPress={() => onTabPress(tab.key)}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === tab.key }}
          accessibilityLabel={tab.label}
        >
          <Text style={tabStyles.icon}>{tab.icon}</Text>
          <Text style={[tabStyles.label, activeTab === tab.key && tabStyles.labelActive]}>
            {tab.label}
          </Text>
          {activeTab === tab.key && <View style={tabStyles.indicator} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ---------- Main Screen (with bottom tabs) ----------

function MainScreen({ navigation }: { navigation: { navigate: (screen: string, params?: object) => void } }): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<TabName>('map');

  return (
    <View style={{ flex: 1 }}>
      {/* Tab Content */}
      <View style={{ flex: 1 }}>
        {activeTab === 'map' && <MapPlanScreen />}
        {activeTab === 'trips' && (
          <PlanTripScreen
            onTripCreated={(tripId) => navigation.navigate('TripDetail', { tripId })}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileScreen
            onNavigateToTrip={(tripId) => navigation.navigate('TripDetail', { tripId })}
            onNavigateToPlan={() => setActiveTab('trips')}
          />
        )}
      </View>

      {/* Bottom Tab Bar */}
      <BottomTabBar activeTab={activeTab} onTabPress={setActiveTab} />
    </View>
  );
}

// ---------- App ----------

function App(): React.JSX.Element {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    printDevInfo();
    initSentry();
    getAuthState().then((state) => {
      setIsAuthenticated(state.isAuthenticated);
    });
  }, []);

  if (isAuthenticated === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <ReduxProvider store={store}>
      <PaperProvider theme={DefaultTheme}>
        <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName={isAuthenticated ? 'Main' : 'Login'}
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Login">
              {({ navigation }) => (
                <LoginScreen
                  onLoginSuccess={() => {
                    setIsAuthenticated(true);
                    navigation.replace('Main');
                  }}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="Main">
              {({ navigation }) => <MainScreen navigation={navigation} />}
            </Stack.Screen>

            <Stack.Screen
              name="TripDetail"
              options={{ headerShown: true, title: '行程详情', headerStyle: { backgroundColor: '#FFFFFF' }, headerTintColor: '#111827' }}
            >
              {({ navigation, route }) => (
                <TripDetailScreen
                  tripId={(route.params as { tripId: string }).tripId}
                  onConfirmed={() => navigation.navigate('BookingList', { tripId: (route.params as { tripId: string }).tripId })}
                  onEdit={() => navigation.goBack()}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="BookingList"
              options={{ headerShown: true, title: '预订管理', headerStyle: { backgroundColor: '#FFFFFF' }, headerTintColor: '#111827' }}
            >
              {({ navigation, route }) => (
                <BookingListScreen
                  tripId={(route.params as { tripId: string }).tripId}
                  onManualGuide={(booking) =>
                    navigation.navigate('ManualGuide', {
                      bookingId: booking.id,
                      providerName: booking.provider,
                      productId: booking.id.slice(0, 8),
                      params: {},
                      fallbackUrl: booking.fallbackUrl,
                    })
                  }
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="ManualGuide"
              options={{ headerShown: true, title: '手动预订指引', headerStyle: { backgroundColor: '#FFFFFF' }, headerTintColor: '#111827' }}
            >
              {({ navigation, route }) => {
                const params = route.params as RootStackParamList['ManualGuide'];
                return (
                  <ManualBookingGuide
                    bookingId={params.bookingId}
                    providerName={params.providerName}
                    productId={params.productId}
                    params={params.params}
                    fallbackUrl={params.fallbackUrl}
                    onConfirmBooked={() => navigation.goBack()}
                    onCancel={() => navigation.goBack()}
                  />
                );
              }}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </ReduxProvider>
  );
}

export default App;

// ---------- Tab Styles ----------

const tabStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#161B22',
    borderTopWidth: 1,
    borderTopColor: '#30363D',
    paddingBottom: 8,
    paddingTop: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  icon: { fontSize: 22 },
  label: { fontSize: 11, color: '#8B949E', marginTop: 2, fontWeight: '500' },
  labelActive: { color: '#6366F1', fontWeight: '700' },
  indicator: {
    position: 'absolute',
    bottom: -4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#6366F1',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 3,
  },
});
