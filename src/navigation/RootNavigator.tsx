import React, { useState, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useIntroGate } from '../context/IntroGateContext';
import { ROUTES } from '../constants/config';
import { ScheduleRunner } from '../components/ScheduleRunner';
import { NotificationWatcher } from '../components/NotificationWatcher';
import { AppLockOverlay } from '../components/AppLockOverlay';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';
import { KycOnboardingScreen } from '../screens/auth/KycOnboardingScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { MainTabs } from './MainTabs';
import { theme } from '../constants/theme';
import { navigationRef } from './navigationRef';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { isAuthenticated, isLoading, onboardingCompleted } = useAuth();
  const { introSeen, setIntroSeenFromSplash } = useIntroGate();
  const [splashDone, setSplashDone] = useState(false);

  const handleSplashFinish = useCallback(
    (_isAuth: boolean, seen: boolean) => {
      setSplashDone(true);
      setIntroSeenFromSplash(seen);
    },
    [setIntroSeenFromSplash]
  );

  if (!splashDone) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!introSeen) {
    return <OnboardingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen name={ROUTES.LOGIN} component={LoginScreen} />
          <Stack.Screen name={ROUTES.REGISTER} component={RegisterScreen} />
          <Stack.Screen name={ROUTES.FORGOT_PASSWORD} component={ForgotPasswordScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  if (!onboardingCompleted) {
    return (
      <>
        <KycOnboardingScreen onComplete={() => {}} />
        <AppLockOverlay />
      </>
    );
  }

  return (
    <>
      <NotificationWatcher />
      <ScheduleRunner />
      <AppLockOverlay />
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen name={ROUTES.MAIN} component={MainTabs} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
});
