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
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { GoldGradient } from '../../components/GoldGradient';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM, UI } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { ASSETS, ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import {
  getLedgerEntryLabel,
  getTransactionAmountParts,
} from '../../lib/transactions';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type WalletScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

type LedgerEntry = {
  id: string;
  type?: string;
  amount?: number;
  balance_after?: number;
  balanceAfter?: number;
  description?: string;
  created_at?: string;
  createdAt?: string;
  [key: string]: unknown;
};

function formatLedgerDate(entry: LedgerEntry) {
  const iso = entry.created_at ?? entry.createdAt;
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function WalletScreen({ navigation }: WalletScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [balance, setBalance] = useState<number | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [balRes, ledRes] = await Promise.all([
        api.wallet.getBalance(),
        api.wallet.getLedger({ limit: 30 }),
      ]);
      const balData = balRes.data?.data ?? balRes.data;
      setBalance(balData?.balance != null ? Number(balData.balance) : 0);
      const list = ledRes.data?.data ?? ledRes.data?.ledger ?? ledRes.data ?? [];
      setLedger(Array.isArray(list) ? list : []);
    } catch {
      setBalance(0);
      setLedger([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const balanceDisplay =
    balance != null
      ? `₦${Number(balance).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
      : '₦0.00';

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Wallet" subtitle="Your balance and activity" />

        <View style={styles.balanceCard}>
          <Image source={ASSETS.icon} style={styles.watermark} resizeMode="contain" />
          <View style={styles.balanceInner}>
            <View style={styles.balanceTop}>
              <View style={styles.balanceIconWrap}>
                <Icons.Wallet size={22} color={theme.colors.primary} />
              </View>
              <Text style={styles.balanceLabel}>Available balance</Text>
            </View>
            {loading ? (
              <Skeleton width="65%" height={42} style={styles.balanceSkeleton} />
            ) : (
              <Text style={styles.balanceAmount}>{balanceDisplay}</Text>
            )}
            <TouchableOpacity
              style={styles.fundLink}
              onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
              activeOpacity={0.85}
            >
              <GoldGradient style={styles.fundGradient}>
                <Text style={styles.fundLinkText}>Fund wallet</Text>
                <Icons.ArrowForward size={16} color={theme.colors.black} />
              </GoldGradient>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionsRow}>
          {[
            { label: 'Fund', icon: Icons.Wallet, route: ROUTES.FUND_WALLET },
            { label: 'Transactions', icon: Icons.List, route: 'MainTabs', params: { screen: ROUTES.TRANSACTIONS } },
            { label: 'History', icon: Icons.Stats, route: ROUTES.WALLET_HISTORY },
          ].map(({ label, icon: Icon, route, params }) => (
            <TouchableOpacity
              key={label}
              style={styles.actionCard}
              onPress={() => navigation.navigate(route as string, params)}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconWrap}>
                <Icon size={22} color={theme.colors.primary} />
              </View>
              <Text style={styles.actionLabel}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.WALLET_HISTORY)}>
              <Text style={styles.sectionLink}>View all</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            [1, 2, 3, 4].map((i) => <Skeleton key={i} height={68} style={styles.entrySkeleton} />)
          ) : ledger.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconWrap}>
                <Icons.List size={36} color={theme.colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No activity yet</Text>
              <Text style={styles.emptySub}>Fund your wallet via bank transfer to get started</Text>
              <Button title="Fund wallet" variant="outline" size="sm" onPress={() => navigation.navigate(ROUTES.FUND_WALLET)} />
            </View>
          ) : (
            ledger.slice(0, 10).map((entry) => {
              const { isCredit, prefix, amount } = getTransactionAmountParts(entry);
              return (
                <TouchableOpacity
                  key={entry.id}
                  style={styles.entryCard}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}
                >
                  <View style={[styles.entryIconWrap, isCredit ? styles.entryCredit : styles.entryDebit]}>
                    <Icons.Wallet size={18} color={isCredit ? theme.colors.success : theme.colors.error} />
                  </View>
                  <View style={styles.entryBody}>
                    <Text style={styles.entryDesc} numberOfLines={1}>{getLedgerEntryLabel(entry)}</Text>
                    <Text style={styles.entryDate}>{formatLedgerDate(entry)}</Text>
                  </View>
                  <Text style={[styles.entryAmount, isCredit ? styles.amountCredit : styles.amountDebit]}>
                    {prefix}₦{amount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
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
  scroll: { paddingTop: 0 },
  balanceCard: {
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.borderGold,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
    minHeight: 120,
    ...theme.shadows.gold,
  },
  watermark: {
    position: 'absolute',
    right: -12,
    bottom: -24,
    width: 120,
    height: 120,
    opacity: 0.2,
  },
  balanceInner: { padding: UI.cardPad, zIndex: 1 },
  balanceTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  balanceIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
  balanceLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
    color: theme.colors.textSecondary,
    letterSpacing: 0.5,
  },
  balanceAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: UI.balanceAmount,
    color: theme.colors.primaryLight,
    marginBottom: theme.spacing.md,
  },
  balanceSkeleton: { marginBottom: theme.spacing.md },
  fundLink: { alignSelf: 'flex-start', borderRadius: theme.borderRadius.full, overflow: 'hidden' },
  fundGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: theme.borderRadius.full,
  },
  fundLinkText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.black,
  },
  actionsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.xl },
  actionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  actionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  actionLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
    color: theme.colors.text,
    textAlign: 'center',
  },
  section: { marginBottom: theme.spacing.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  sectionLink: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.primaryLight,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  entryIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  entryCredit: { backgroundColor: 'rgba(74, 222, 128, 0.12)' },
  entryDebit: { backgroundColor: 'rgba(255, 107, 107, 0.1)' },
  entryBody: { flex: 1, minWidth: 0 },
  entryDesc: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  entryDate: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  entryAmount: { fontFamily: theme.typography.fontFamilySemiBold, fontSize: 14, marginLeft: theme.spacing.sm },
  amountCredit: { color: theme.colors.success },
  amountDebit: { color: theme.colors.error },
  entrySkeleton: { marginBottom: theme.spacing.sm, borderRadius: theme.borderRadius.md },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.backgroundElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  emptySub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
});
