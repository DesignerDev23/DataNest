import React from 'react';
import {
  createBottomTabNavigator,
  BottomTabBar,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';
import { Icons } from '../components/Icons';
import { ROUTES } from '../constants/config';
import { HomeScreen } from '../screens/main/HomeScreen';
import { ServicesScreen } from '../screens/main/ServicesScreen';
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
import { NotificationsScreen } from '../screens/main/NotificationsScreen';
import { EditProfileScreen } from '../screens/main/EditProfileScreen';
import { ChangePasswordScreen } from '../screens/main/ChangePasswordScreen';
import { DeleteAccountScreen } from '../screens/main/DeleteAccountScreen';
import { AirtimeScreen } from '../screens/main/AirtimeScreen';
import { ElectricityScreen } from '../screens/main/ElectricityScreen';
import { CableScreen } from '../screens/main/CableScreen';
import { ExamPinsScreen } from '../screens/main/ExamPinsScreen';
import { ComingSoonScreen } from '../screens/main/ComingSoonScreen';
import { PurchaseResultScreen } from '../screens/main/PurchaseResultScreen';
import { TransactionPinScreen } from '../screens/main/TransactionPinScreen';
import { FloatingWhatsAppButton } from '../components/FloatingWhatsAppButton';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ icon: IconComponent, focused }: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; focused: boolean }) {
  const color = focused ? theme.colors.primary : theme.colors.textMuted;
  return (
    <View style={styles.tabItem}>
      <IconComponent size={18} color={color} />
    </View>
  );
}

const TAB_HORIZONTAL_MARGIN = 12;
const TAB_BAR_CONTENT_HEIGHT = 52;
const TAB_FLOAT_OFFSET = 12;

function FloatingTabBar(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, TAB_FLOAT_OFFSET);

  return (
    <View
      style={[styles.tabBarOuter, { paddingBottom: bottomGap }]}
      pointerEvents="box-none"
    >
      <View style={styles.tabBarInner}>
        <BottomTabBar
          {...props}
          safeAreaInsets={{ top: 0, right: 0, bottom: 0, left: 0 }}
          style={styles.tabBarDefault}
        />
      </View>
    </View>
  );
}

function TabNavigator() {
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, TAB_FLOAT_OFFSET);
  const sceneBottomPad = TAB_BAR_CONTENT_HEIGHT + bottomGap + TAB_FLOAT_OFFSET + 20;

  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabBarItem,
        tabBarIconStyle: styles.tabBarIcon,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: styles.tabBarDefault,
        sceneContainerStyle: { paddingBottom: sceneBottomPad },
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
        name={ROUTES.SERVICES}
        component={ServicesScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Icons.Grid} label="Services" focused={focused} />,
          tabBarLabel: 'Services',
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
    <View style={{ flex: 1 }}>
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
      <Stack.Screen name={ROUTES.BUY_DATA} component={BuyDataScreen} options={{ title: 'Buy data', headerShown: false }} />
      <Stack.Screen name={ROUTES.FUND_WALLET} component={FundWalletScreen} options={{ title: 'Fund wallet' }} />
      <Stack.Screen name={ROUTES.WALLET_HISTORY} component={WalletHistoryScreen} options={{ title: 'Wallet history' }} />
      <Stack.Screen name={ROUTES.TRANSACTION_DETAIL} component={TransactionDetailScreen} options={{ title: 'Transaction' }} />
      <Stack.Screen name={ROUTES.DATA_SCHEDULER} component={DataSchedulerScreen} options={{ title: 'Schedule data' }} />
      <Stack.Screen name={ROUTES.SCHEDULED_LIST} component={ScheduledListScreen} options={{ title: 'Scheduled' }} />
      <Stack.Screen name={ROUTES.GROUP_DATA} component={GroupDataScreen} options={{ title: 'Buy for friends' }} />
      <Stack.Screen name={ROUTES.DATA_USAGE_TRACKER} component={DataUsageTrackerScreen} options={{ title: 'Data usage' }} />
      <Stack.Screen name={ROUTES.REFERRALS} component={ReferralsScreen} options={{ title: 'Referrals' }} />
      <Stack.Screen name={ROUTES.NOTIFICATIONS} component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name={ROUTES.EDIT_PROFILE} component={EditProfileScreen} options={{ title: 'Edit profile' }} />
      <Stack.Screen name={ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} options={{ title: 'Change password' }} />
      <Stack.Screen name={ROUTES.DELETE_ACCOUNT} component={DeleteAccountScreen} options={{ title: 'Delete account' }} />
      <Stack.Screen name={ROUTES.TRANSACTION_PIN} component={TransactionPinScreen} options={{ title: 'Transaction PIN' }} />
      <Stack.Screen name={ROUTES.AIRTIME} component={AirtimeScreen} options={{ title: 'Airtime' }} />
      <Stack.Screen name={ROUTES.ELECTRICITY} component={ElectricityScreen} options={{ title: 'Electricity' }} />
      <Stack.Screen name={ROUTES.CABLE} component={CableScreen} options={{ title: 'Cable TV' }} />
      <Stack.Screen name={ROUTES.EXAM_PINS} component={ExamPinsScreen} options={{ title: 'Exam pins' }} />
      <Stack.Screen name={ROUTES.ESIM} component={ComingSoonScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.FLIGHT_TICKET} component={ComingSoonScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.GIFT_CARD} component={ComingSoonScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.PURCHASE_RESULT}
        component={PurchaseResultScreen}
        options={{ headerShown: false, presentation: 'modal' }}
      />
    </Stack.Navigator>
      <FloatingWhatsAppButton />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: TAB_HORIZONTAL_MARGIN,
    backgroundColor: 'transparent',
  },
  tabBarInner: {
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    overflow: 'hidden',
    paddingTop: 6,
    paddingBottom: 10,
    ...theme.shadows.md,
  },
  tabBarDefault: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    elevation: 0,
    shadowOpacity: 0,
    height: TAB_BAR_CONTENT_HEIGHT,
  },
  tabBarItem: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 4,
  },
  tabBarIcon: {
    marginTop: 0,
    marginBottom: 3,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 9,
    marginTop: 0,
    marginBottom: 2,
    paddingBottom: 2,
    lineHeight: 11,
  },
});
