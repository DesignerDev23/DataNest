import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import ScreenHeader from '../../components/ScreenHeader';
import { BrandLogo } from '../../components/BrandLogo';
import { theme } from '../../constants/theme';
import { APP_NAME } from '../../constants/config';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ComingSoonScreenProps = {
  navigation: NativeStackNavigationProp<any>;
  route: { params?: { title?: string; subtitle?: string } };
};

export function ComingSoonScreen({ navigation, route }: ComingSoonScreenProps) {
  const title = route.params?.title ?? 'Coming soon';
  const subtitle = route.params?.subtitle ?? 'This service is not available yet.';

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <View style={styles.content}>
        <ScreenHeader title={title} subtitle={subtitle} />

        <View style={styles.hero}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Coming soon</Text>
          </View>
          <BrandLogo size={72} showGlow />
          <Text style={styles.heroTitle}>{title} on {APP_NAME}</Text>
          <Text style={styles.heroText}>
            We are putting the finishing touches on this service. Check back soon — you will be able to
            use it right from the Services tab.
          </Text>
        </View>

        <Button title="Back to services" variant="outline" onPress={() => navigation.goBack()} />
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  badge: {
    marginBottom: theme.spacing.lg,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  badgeText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    color: theme.colors.primaryLight,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 20,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  heroText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
});
