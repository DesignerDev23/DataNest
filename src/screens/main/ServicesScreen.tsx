import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { GoldGradient } from '../../components/GoldGradient';
import { BrandLogo } from '../../components/BrandLogo';
import { theme } from '../../constants/theme';
import { APP_TAGLINE } from '../../constants/config';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM, UI } from '../../constants/layout';
import { APP_SERVICES, type AppService } from '../../constants/services';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ServicesScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

const FEATURED_IDS = ['data', 'airtime'];
const BILL_IDS = ['electricity', 'cable', 'exam'];

function pickServices(ids: string[]): AppService[] {
  return ids
    .map((id) => APP_SERVICES.find((s) => s.id === id))
    .filter((s): s is AppService => Boolean(s));
}

export function ServicesScreen({ navigation }: ServicesScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const featured = pickServices(FEATURED_IDS);
  const bills = pickServices(BILL_IDS);
  const comingSoon = APP_SERVICES.filter((s) => s.comingSoon);

  const openService = (service: AppService) => {
    navigation.navigate(service.route, {
      title: service.label,
      subtitle: service.subtitle,
    });
  };

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM }]}
        showsVerticalScrollIndicator={false}
      >
        <GoldGradient style={styles.hero} variant="diagonal">
          <View style={styles.heroGlow} pointerEvents="none" />
          <View style={styles.heroTop}>
            <BrandLogo size={36} showGlow />
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>Inyass marketplace</Text>
              <Text style={styles.heroTitle}>Services</Text>
              <Text style={styles.heroSub}>{APP_TAGLINE}</Text>
            </View>
          </View>
          <View style={styles.heroStats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{APP_SERVICES.filter((s) => !s.comingSoon).length}</Text>
              <Text style={styles.statLabel}>Live now</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{comingSoon.length}</Text>
              <Text style={styles.statLabel}>Coming soon</Text>
            </View>
          </View>
        </GoldGradient>

        <Text style={styles.sectionLabel}>Featured</Text>
        <View style={styles.featuredRow}>
          {featured.map((service) => {
            const Icon = service.icon;
            return (
              <TouchableOpacity
                key={service.id}
                style={styles.featuredCard}
                onPress={() => openService(service)}
                activeOpacity={0.85}
              >
                <View style={styles.featuredIcon}>
                  <Icon size={22} color={theme.colors.primary} />
                </View>
                <Text style={styles.featuredTitle}>{service.label}</Text>
                <Text style={styles.featuredSub} numberOfLines={2}>
                  {service.subtitle}
                </Text>
                <View style={styles.featuredCta}>
                  <Text style={styles.featuredCtaText}>Open</Text>
                  <Icons.ArrowForward size={14} color={theme.colors.primary} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Bill payments</Text>
        <View style={styles.listCard}>
          {bills.map((service, index) => (
            <ServiceRow
              key={service.id}
              service={service}
              isLast={index === bills.length - 1}
              onPress={() => openService(service)}
            />
          ))}
        </View>

        <Text style={styles.sectionLabel}>Expanding soon</Text>
        <View style={styles.listCard}>
          {comingSoon.map((service, index) => (
            <ServiceRow
              key={service.id}
              service={service}
              isLast={index === comingSoon.length - 1}
              onPress={() => openService(service)}
              muted
            />
          ))}
        </View>
      </ScrollView>
    </SafeView>
  );
}

function ServiceRow({
  service,
  isLast,
  onPress,
  muted = false,
}: {
  service: AppService;
  isLast: boolean;
  onPress: () => void;
  muted?: boolean;
}) {
  const Icon = service.icon;
  return (
    <TouchableOpacity
      style={[styles.row, !isLast && styles.rowBorder, muted && styles.rowMuted]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.rowIcon, muted && styles.rowIconMuted]}>
        <Icon size={18} color={muted ? theme.colors.textMuted : theme.colors.primary} />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <Text style={[styles.rowTitle, muted && styles.rowTitleMuted]}>{service.label}</Text>
          {service.comingSoon ? (
            <View style={styles.comingBadge}>
              <Text style={styles.comingBadgeText}>Soon</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.rowSub} numberOfLines={1}>
          {service.subtitle}
        </Text>
      </View>
      <Icons.ChevronForward size={18} color={theme.colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: theme.spacing.sm },
  hero: {
    borderRadius: 16,
    padding: UI.cardPad,
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
    ...theme.shadows.gold,
  },
  heroGlow: {
    position: 'absolute',
    top: -30,
    right: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  heroCopy: { flex: 1 },
  heroEyebrow: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 9,
    color: 'rgba(0,0,0,0.55)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
    color: theme.colors.black,
    marginTop: 1,
  },
  heroSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: 'rgba(0,0,0,0.65)',
    marginTop: 2,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: theme.borderRadius.md,
    paddingVertical: 8,
    paddingHorizontal: theme.spacing.sm,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: theme.colors.black,
  },
  statLabel: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 10,
    color: 'rgba(0,0,0,0.6)',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  sectionLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 11,
    color: theme.colors.primary,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  featuredRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  featuredCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    padding: 12,
    minHeight: 138,
  },
  featuredIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featuredTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  featuredSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 13,
    flex: 1,
  },
  featuredCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: theme.spacing.sm,
  },
  featuredCtaText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    color: theme.colors.primary,
  },
  listCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 10,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowMuted: { opacity: 0.92 },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconMuted: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
  },
  rowBody: { flex: 1 },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  rowTitleMuted: { color: theme.colors.textSecondary },
  rowSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  comingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
  comingBadgeText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 9,
    color: theme.colors.primaryLight,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
