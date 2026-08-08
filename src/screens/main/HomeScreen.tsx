import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { BrandLogo } from '../../components/BrandLogo';
import { GoldGradient } from '../../components/GoldGradient';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { APP_NAME, APP_TAGLINE, ASSETS } from '../../constants/config';
import { ROUTES } from '../../constants/config';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM, UI } from '../../constants/layout';
import { Icons } from '../../components/Icons';
import {
  getTransactionLabel,
  getTransactionAmountParts,
} from '../../lib/transactions';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

type WalletBalance = { balance?: number; currency?: string };

type Tx = {
  id: string;
  transaction_type?: string;
  amount?: number;
  status?: string;
  created_at?: string;
};

const TAB_BAR_PADDING = TAB_BAR_PADDING_BOTTOM;

const QUICK_ACTIONS = [
  { route: ROUTES.AIRTIME, icon: Icons.Phone, label: 'Airtime' },
  { route: ROUTES.ELECTRICITY, icon: Icons.Flash, label: 'Electricity' },
  { route: ROUTES.CABLE, icon: Icons.Tv, label: 'Cable' },
  { route: ROUTES.EXAM_PINS, icon: Icons.Document, label: 'Exam pins' },
] as const;

function getTxIcon(transactionType: string | undefined) {
  const t = (transactionType || '').toLowerCase();
  if (
    t.includes('wallet') ||
    t.includes('funding') ||
    t.includes('referral') ||
    t.includes('credit') ||
    t.includes('debit') ||
    t.includes('topup') ||
    t.includes('deposit')
  ) {
    return Icons.Wallet;
  }
  if (t.includes('data')) return Icons.Cellular;
  if (t.includes('airtime')) return Icons.Phone;
  if (t.includes('electric')) return Icons.Flash;
  if (t.includes('cable')) return Icons.Tv;
  if (t.includes('exam')) return Icons.Document;
  return Icons.List;
}

function getStatusStyle(status: string | undefined) {
  const s = (status || '').toLowerCase();
  if (s === 'completed') return { bg: 'rgba(74, 222, 128, 0.15)', text: theme.colors.success };
  if (s === 'pending') return { bg: 'rgba(251, 191, 36, 0.15)', text: theme.colors.warning };
  if (s === 'failed') return { bg: 'rgba(255, 107, 107, 0.15)', text: theme.colors.error };
  return { bg: theme.colors.surfaceElevated, text: theme.colors.textSecondary };
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const actionSize = (width - pad * 2 - theme.spacing.sm * 3) / 4;

  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [recentTx, setRecentTx] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.notifications.list({ unreadOnly: true, limit: 1, offset: 0 });
      const raw = (res.data as Record<string, unknown>)?.data ?? res.data;
      const count =
        Number((raw as Record<string, unknown>)?.unreadCount) ||
        Number((res.data as Record<string, unknown>)?.unreadCount) ||
        0;
      setUnreadCount(count);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      await Promise.all([
        api.wallet.getBalance().then((balRes) => {
          const bal = balRes.data?.data ?? balRes.data;
          setBalance(
            typeof bal?.balance !== 'undefined'
              ? { balance: Number(bal.balance), currency: bal.currency }
              : { balance: 0, currency: 'NGN' }
          );
        }),
        api.transactions.list({ limit: 5 }).then((txRes) => {
          const raw = txRes.data?.data ?? txRes.data?.transactions ?? txRes.data;
          setRecentTx(Array.isArray(raw) ? raw : []);
        }),
        loadNotifications(),
      ]);
    } catch {
      setBalance({ balance: 0, currency: 'NGN' });
      setRecentTx([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadNotifications]);

  React.useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const balanceDisplay =
    balance?.balance != null
      ? `₦${Number(balance.balance).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
      : '₦0.00';

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <BrandLogo size={34} showGlow />
            <View style={styles.logoTextWrap}>
              <Text style={styles.appName}>{APP_NAME}</Text>
              <Text style={styles.tagline}>{APP_TAGLINE}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate(ROUTES.NOTIFICATIONS)}
            hitSlop={8}
          >
            <Icons.Bell size={18} color={theme.colors.primary} />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Balance card — reference layout + watermark */}
        <View style={styles.balanceCard}>
          <Image
            source={ASSETS.icon}
            style={styles.balanceWatermark}
            resizeMode="contain"
          />
          <View style={styles.balanceContent}>
            <Text style={styles.balanceLabel}>Available balance</Text>
            {loading ? (
              <Skeleton width="60%" height={32} style={styles.balanceSkeleton} />
            ) : (
              <Text style={styles.balanceAmount}>{balanceDisplay}</Text>
            )}
            <TouchableOpacity
              onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
              style={styles.fundLink}
              activeOpacity={0.8}
            >
              <Text style={styles.fundLinkText}>Fund wallet</Text>
              <Icons.ArrowForward size={16} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Primary CTA — gold gradient bar */}
        <TouchableOpacity
          onPress={() => navigation.navigate(ROUTES.BUY_DATA)}
          activeOpacity={0.9}
          style={styles.buyDataWrap}
        >
          <GoldGradient style={styles.buyDataBar} variant="horizontal">
            <Icons.Cellular size={20} color={theme.colors.black} />
            <View style={styles.buyDataTextWrap}>
              <Text style={styles.buyDataTitle}>Buy Data</Text>
              <Text style={styles.buyDataSub}>Best prices</Text>
            </View>
            <Icons.ChevronForward size={18} color={theme.colors.black} />
          </GoldGradient>
        </TouchableOpacity>

        {/* Quick actions grid */}
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map(({ route, icon: Icon, label }) => (
            <TouchableOpacity
              key={route}
              style={[styles.quickTile, { width: actionSize, height: actionSize }]}
              onPress={() => navigation.navigate(route)}
              activeOpacity={0.85}
            >
              <View style={styles.quickIconWrap}>
                <Icon size={18} color={theme.colors.primary} />
              </View>
              <Text style={styles.quickLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Promo strip */}
        <TouchableOpacity
          style={styles.dealStrip}
          onPress={() => navigation.navigate(ROUTES.BUY_DATA)}
          activeOpacity={0.9}
        >
          <Icons.Gift size={16} color={theme.colors.primary} />
          <Text style={styles.dealStripText}>Today's cheap data deal — tap to see offers</Text>
          <Icons.ChevronForward size={16} color={theme.colors.primary} />
        </TouchableOpacity>

        {/* Recent activity */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} height={58} style={styles.txSkeleton} />)
          ) : recentTx.length === 0 ? (
            <View style={styles.emptyCard}>
              <Icons.List size={24} color={theme.colors.textMuted} />
              <Text style={styles.emptyTx}>No recent transactions</Text>
            </View>
          ) : (
            recentTx.slice(0, 5).map((tx) => {
              const IconComponent = getTxIcon(tx.transaction_type);
              const { isCredit: credit, prefix, amount } = getTransactionAmountParts(tx);
              const statusStyle = getStatusStyle(tx.status);
              return (
                <TouchableOpacity
                  key={tx.id}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate(ROUTES.TRANSACTION_DETAIL, { id: tx.id })}
                  style={styles.txCard}
                >
                  <View style={styles.txIconWrap}>
                    <IconComponent size={16} color={theme.colors.primary} />
                  </View>
                  <View style={styles.txBody}>
                    <Text style={styles.txLabel} numberOfLines={1}>
                      {getTransactionLabel(tx.transaction_type)}
                    </Text>
                    <View style={styles.txMetaRow}>
                      <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                          {(tx.status || '—').toLowerCase()}
                        </Text>
                      </View>
                      <Text style={styles.txDate}>
                        {tx.created_at
                          ? new Date(tx.created_at).toLocaleDateString(undefined, {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.txAmount, credit ? styles.txCredit : styles.txDebit]}>
                    {prefix}₦{amount.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 4 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  logoTextWrap: { flex: 1 },
  appName: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 17,
    color: theme.colors.primary,
    letterSpacing: 0.2,
  },
  tagline: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.background,
  },
  badgeText: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 8,
    color: theme.colors.white,
  },
  balanceCard: {
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    minHeight: 136,
    ...theme.shadows.md,
  },
  balanceWatermark: {
    position: 'absolute',
    top: 0,
    right: -6,
    width: 148,
    height: 148,
    opacity: 0.22,
  },
  balanceContent: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    zIndex: 1,
  },
  balanceLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
    color: theme.colors.textSecondary,
    letterSpacing: 0.4,
  },
  balanceAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: UI.balanceAmount,
    color: theme.colors.primaryLight,
    marginVertical: 8,
    letterSpacing: -0.5,
  },
  balanceSkeleton: { marginVertical: 4 },
  fundLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  fundLinkText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 11,
    color: theme.colors.primary,
  },
  buyDataWrap: {
    marginBottom: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    ...theme.shadows.gold,
  },
  buyDataBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: UI.cardPad,
    gap: theme.spacing.sm,
  },
  buyDataTextWrap: { flex: 1 },
  buyDataTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 15,
    color: theme.colors.black,
  },
  buyDataSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: 'rgba(0,0,0,0.65)',
    marginTop: 1,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  quickTile: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    padding: 6,
  },
  quickIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  quickLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 10,
    color: theme.colors.text,
    textAlign: 'center',
  },
  dealStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: 'rgba(212, 175, 55, 0.06)',
  },
  dealStripText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
    color: theme.colors.text,
    flex: 1,
  },
  section: { marginBottom: theme.spacing.md },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  seeAll: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.primaryLight,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  txIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  txBody: { flex: 1, minWidth: 0 },
  txLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    color: theme.colors.text,
  },
  txMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: theme.borderRadius.full },
  statusBadgeText: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 9 },
  txDate: { fontFamily: theme.typography.fontFamily, fontSize: 9, color: theme.colors.textMuted },
  txAmount: { fontFamily: theme.typography.fontFamilyBold, fontSize: 13 },
  txCredit: { color: theme.colors.success },
  txDebit: { color: theme.colors.error },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyTx: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 6,
  },
  txSkeleton: { marginBottom: 6 },
});
