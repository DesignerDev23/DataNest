import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../constants/theme';
import { APP_NAME, APP_TAGLINE } from '../../constants/config';
import { storage } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/BrandLogo';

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
    }, 1800);
    return () => clearTimeout(timer);
  }, [isLoading, token, onFinish]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.glowTop} pointerEvents="none" />
      <View style={styles.glowBottom} pointerEvents="none" />

      <View style={styles.logoWrap}>
        <BrandLogo size={120} showGlow />
        <Text style={styles.name}>{APP_NAME}</Text>
        <Text style={styles.tagline}>{APP_TAGLINE}</Text>
        <ActivityIndicator size="small" color={theme.colors.primary} style={styles.loader} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowTop: {
    position: 'absolute',
    top: '15%',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: '10%',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(184, 134, 11, 0.06)',
  },
  logoWrap: {
    alignItems: 'center',
  },
  name: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 34,
    color: theme.colors.primary,
    marginTop: theme.spacing.lg,
    letterSpacing: 0.5,
  },
  tagline: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 15,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  loader: {
    marginTop: theme.spacing.xl,
  },
});
