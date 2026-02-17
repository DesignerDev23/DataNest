import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../constants/theme';
import { storage } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import { Icons } from '../../components/Icons';

type SplashScreenProps = {
  onFinish: (isAuth: boolean, seenOnboarding: boolean) => void;
};

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const insets = useSafeAreaInsets();
  const { token, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(async () => {
      const seenOnboarding = await storage.isOnboardingDone();
      onFinish(!!token, seenOnboarding);
    }, 1500);
    return () => clearTimeout(timer);
  }, [isLoading, token, onFinish]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.logoWrap}>
        <View style={styles.logoIcon}>
          <Icons.Cellular size={56} color={theme.colors.white} />
        </View>
        <Text style={styles.name}>DataNest</Text>
        <Text style={styles.tagline}>Cheapest data & airtime hub</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWrap: {
    alignItems: 'center',
  },
  logoIcon: {
    marginBottom: theme.spacing.sm,
  },
  name: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 36,
    color: theme.colors.white,
  },
  tagline: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginTop: theme.spacing.xs,
  },
});
