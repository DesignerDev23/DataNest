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
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ProfileScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

const ACCOUNT_ITEMS = [
  { label: 'Edit profile', route: ROUTES.EDIT_PROFILE, icon: Icons.Create },
  { label: 'Change password', route: ROUTES.CHANGE_PASSWORD, icon: Icons.LockClosed },
  { label: 'Referrals', route: ROUTES.REFERRALS, icon: Icons.People },
] as const;

const APP_ITEMS = [
  { label: 'Data usage tracker', route: ROUTES.DATA_USAGE_TRACKER, icon: Icons.Stats },
  { label: 'Scheduled purchases', route: ROUTES.SCHEDULED_LIST, icon: Icons.Calendar },
] as const;

function MenuSection({
  title,
  items,
  onPress,
}: {
  title: string;
  items: readonly { label: string; route: string; icon: React.ComponentType<{ size?: number; color?: string }> }[];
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
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Icons.ChevronForward size={20} color={theme.colors.textMuted} />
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

  const displayName = user?.name || (user as { full_name?: string })?.full_name || (user as { fullName?: string })?.fullName || 'User';
  const initial = (displayName || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Profile" subtitle="Manage your account and preferences" />

        <View style={styles.hero}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.email}>{user?.email ?? '—'}</Text>
        </View>

        <MenuSection
          title="Account"
          items={ACCOUNT_ITEMS}
          onPress={(route) => navigation.navigate(route)}
        />
        <MenuSection
          title="App"
          items={APP_ITEMS}
          onPress={(route) => navigation.navigate(route)}
        />

        <Button
          title="Log out"
          variant="outline"
          onPress={() => logout()}
          style={styles.logoutBtn}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingTop: 0,
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  avatarWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  avatarText: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 32,
    color: theme.colors.white,
  },
  name: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 20,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  email: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'rgba(18,183,106,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  menuLabel: {
    flex: 1,
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 16,
    color: theme.colors.text,
  },
  logoutBtn: {
    marginTop: theme.spacing.lg,
  },
});
