import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useFonts } from '@expo-google-fonts/outfit/useFonts';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { AppLockProvider } from './src/context/AppLockContext';
import { IntroGateProvider } from './src/context/IntroGateContext';
import { ToastProvider } from './src/hooks';
import { RootNavigator } from './src/navigation/RootNavigator';
import { theme } from './src/constants/theme';

export default function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <IntroGateProvider>
        <AuthProvider>
          <AppLockProvider>
            <ToastProvider>
              <StatusBar style="light" backgroundColor={theme.colors.background} />
              <RootNavigator />
            </ToastProvider>
          </AppLockProvider>
        </AuthProvider>
      </IntroGateProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
});
