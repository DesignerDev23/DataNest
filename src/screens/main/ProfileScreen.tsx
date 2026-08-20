import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { GoldGradient } from '../../components/GoldGradient';
import { BrandLogo } from '../../components/BrandLogo';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import { WhatsAppSupportRow } from '../../components/FloatingWhatsAppButton';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ProfileScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

const ACCOUNT_ITEMS = [
  { label: 'Edit profile', route: ROUTES.EDIT_PROFILE, icon: Icons.Create },
  { label: 'Change password', route: ROUTES.CHANGE_PASSWORD, icon: Icons.LockClosed },
  { label: 'Transaction PIN', route: ROUTES.TRANSACTION_PIN, icon: Icons.LockClosed },
  { label: 'Referrals', route: ROUTES.REFERRALS, icon: Icons.People },
  { label: 'Delete account', route: ROUTES.DELETE_ACCOUNT, icon: Icons.Trash, destructive: true },
] as const;

const APP_ITEMS = [
  { label: 'Notifications', route: ROUTES.NOTIFICATIONS, icon: Icons.Bell },
  { label: 'Data usage tracker', route: ROUTES.DATA_USAGE_TRACKER, icon: Icons.Stats },
  { label: 'Scheduled purchases', route: ROUTES.SCHEDULED_LIST, icon: Icons.Calendar },
] as const;

function MenuSection({
  title,
  items,
  onPress,
}: {
  title: string;
  items: readonly {
    label: string;
    route: string;
    icon: React.ComponentType<{ size?: number; color?: string }>;
    destructive?: boolean;
  }[];
  onPress: (route: string) => void;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>
        {items.map((item, index) => {
          const Icon = item.icon;
          const isLast = index === items.length - 1;
          return (
            <TouchableOpacity
              key={item.route}
              style={[styles.menuRow, !isLast && styles.menuRowBorder]}
              onPress={() => onPress(item.route)}
              activeOpacity={0.7}
            >
              <View style={styles.menuIconWrap}>
                <Icon size={20} color={theme.colors.primary} />
              </View>
              <Text style={[styles.menuLabel, item.destructive && styles.menuLabelDestructive]}>
                {item.label}
              </Text>
              <Icons.ChevronForward size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const { user, logout, refreshUser } = useAuth();

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const displayName =
    user?.name ||
    (user as { full_name?: string })?.full_name ||
    (user as { fullName?: string })?.fullName ||
    'User';
  const initial = (displayName || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Profile" subtitle="Manage your account and preferences" />

        <View style={styles.heroCard}>
          <View style={styles.avatarRing}>
            <GoldGradient style={styles.avatarGradient} variant="diagonal">
              <View style={styles.avatarInner}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            </GoldGradient>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.email}>{user?.email ?? '—'}</Text>
          <View style={styles.memberBadge}>
            <BrandLogo size={18} />
            <Text style={styles.memberText}>Inyass member</Text>
          </View>
        </View>

        <MenuSection title="Account" items={ACCOUNT_ITEMS} onPress={(route) => navigation.navigate(route)} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.sectionCard}>
            <WhatsAppSupportRow />
          </View>
        </View>

        <MenuSection title="App" items={APP_ITEMS} onPress={(route) => navigation.navigate(route)} />

        <Button title="Log out" variant="outline" onPress={() => logout()} style={styles.logoutBtn} />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0 },
  heroCard: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.borderGold,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  avatarRing: {
    borderRadius: 52,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  avatarGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 45,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 28,
    color: theme.colors.primaryLight,
  },
  name: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  email: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  memberText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.primaryLight,
    letterSpacing: 0.3,
  },
  section: { marginBottom: theme.spacing.xl },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
  menuLabel: {
    flex: 1,
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 16,
    color: theme.colors.text,
  },
  menuLabelDestructive: {
    color: theme.colors.error,
  },
  logoutBtn: { marginTop: theme.spacing.sm },
});
