import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../constants/theme';
import { Icons } from '../components/Icons';
import { ROUTES } from '../constants/config';
import { HomeScreen } from '../screens/main/HomeScreen';
import { BuyDataScreen } from '../screens/main/BuyDataScreen';
import { WalletScreen } from '../screens/main/WalletScreen';
import { TransactionsScreen } from '../screens/main/TransactionsScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';
import { FundWalletScreen } from '../screens/main/FundWalletScreen';
import { WalletHistoryScreen } from '../screens/main/WalletHistoryScreen';
import { TransactionDetailScreen } from '../screens/main/TransactionDetailScreen';
import { DataSchedulerScreen } from '../screens/main/DataSchedulerScreen';
import { ScheduledListScreen } from '../screens/main/ScheduledListScreen';
import { GroupDataScreen } from '../screens/main/GroupDataScreen';
import { DataUsageTrackerScreen } from '../screens/main/DataUsageTrackerScreen';
import { ReferralsScreen } from '../screens/main/ReferralsScreen';
import { EditProfileScreen } from '../screens/main/EditProfileScreen';
import { ChangePasswordScreen } from '../screens/main/ChangePasswordScreen';
import { AirtimeScreen } from '../screens/main/AirtimeScreen';
import { ElectricityScreen } from '../screens/main/ElectricityScreen';
import { CableScreen } from '../screens/main/CableScreen';
import { ExamPinsScreen } from '../screens/main/ExamPinsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ icon: IconComponent, focused }: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; focused: boolean }) {
  const color = focused ? theme.colors.primary : theme.colors.textMuted;
  return (
    <View style={styles.tabItem}>
      <IconComponent size={22} color={color} />
    </View>
  );
}

const FLOATING_TAB_BOTTOM = 20;
const FLOATING_TAB_HORIZONTAL = 24;

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        sceneContainerStyle: styles.tabSceneContainer,
      }}
    >
      <Tab.Screen
        name={ROUTES.HOME}
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.Home} label="Home" focused={focused} />,
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name={ROUTES.BUY_DATA}
        component={BuyDataScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.Data} label="Data" focused={focused} />,
          tabBarLabel: 'Data',
        }}
      />
      <Tab.Screen
        name={ROUTES.WALLET}
        component={WalletScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.Wallet} label="Wallet" focused={focused} />,
          tabBarLabel: 'Wallet',
        }}
      />
      <Tab.Screen
        name={ROUTES.TRANSACTIONS}
        component={TransactionsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.List} label="History" focused={focused} />,
          tabBarLabel: 'History',
        }}
      />
      <Tab.Screen
        name={ROUTES.PROFILE}
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.Person} label="Profile" focused={focused} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}

export function MainTabs() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: theme.colors.background,
          height: 48,
        },
        headerShadowVisible: false,
        headerTitleStyle: {
          fontFamily: theme.typography.fontFamilySemiBold,
          fontSize: 17,
          color: theme.colors.text,
        },
        headerBackTitleVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
        headerTitleContainerStyle: { paddingVertical: 0 },
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen name={ROUTES.FUND_WALLET} component={FundWalletScreen} options={{ title: 'Fund wallet' }} />
      <Stack.Screen name={ROUTES.WALLET_HISTORY} component={WalletHistoryScreen} options={{ title: 'Wallet history' }} />
      <Stack.Screen name={ROUTES.TRANSACTION_DETAIL} component={TransactionDetailScreen} options={{ title: 'Transaction' }} />
      <Stack.Screen name={ROUTES.DATA_SCHEDULER} component={DataSchedulerScreen} options={{ title: 'Schedule data' }} />
      <Stack.Screen name={ROUTES.SCHEDULED_LIST} component={ScheduledListScreen} options={{ title: 'Scheduled' }} />
      <Stack.Screen name={ROUTES.GROUP_DATA} component={GroupDataScreen} options={{ title: 'Buy for friends' }} />
      <Stack.Screen name={ROUTES.DATA_USAGE_TRACKER} component={DataUsageTrackerScreen} options={{ title: 'Data usage' }} />
      <Stack.Screen name={ROUTES.REFERRALS} component={ReferralsScreen} options={{ title: 'Referrals' }} />
      <Stack.Screen name={ROUTES.EDIT_PROFILE} component={EditProfileScreen} options={{ title: 'Edit profile' }} />
      <Stack.Screen name={ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} options={{ title: 'Change password' }} />
      <Stack.Screen name={ROUTES.AIRTIME} component={AirtimeScreen} options={{ title: 'Airtime' }} />
      <Stack.Screen name={ROUTES.ELECTRICITY} component={ElectricityScreen} options={{ title: 'Electricity' }} />
      <Stack.Screen name={ROUTES.CABLE} component={CableScreen} options={{ title: 'Cable TV' }} />
      <Stack.Screen name={ROUTES.EXAM_PINS} component={ExamPinsScreen} options={{ title: 'Exam pins' }} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: FLOATING_TAB_HORIZONTAL,
    right: FLOATING_TAB_HORIZONTAL,
    bottom: FLOATING_TAB_BOTTOM,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 0,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    overflow: 'hidden',
    paddingTop: 8,
  },
  tabSceneContainer: {
    paddingBottom: 60 + FLOATING_TAB_BOTTOM + 16,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 10,
    marginTop: 2,
  },
});
