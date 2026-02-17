import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type WalletScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

// API may return snake_case or camelCase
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

function getEntryLabel(entry: LedgerEntry) {
  const desc = entry.description || entry.type;
  if (desc) return String(desc);
  const amt = entry.amount ?? 0;
  return amt >= 0 ? 'Credit' : 'Debit';
}

function formatLedgerDate(entry: LedgerEntry) {
  const iso = entry.created_at ?? entry.createdAt;
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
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
  const [currency, setCurrency] = useState<string>('NGN');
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
      setCurrency((balData?.currency ?? 'NGN') as string);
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
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Wallet" subtitle="Your balance and activity" />

        {/* Balance hero */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroIconWrap}>
              <Icons.Wallet size={28} color={theme.colors.white} />
            </View>
            <Text style={styles.heroLabel}>Available balance</Text>
          </View>
          {loading ? (
            <Skeleton width="60%" height={44} style={styles.heroSkeleton} />
          ) : (
            <Text style={styles.heroAmount}>{balanceDisplay}</Text>
          )}
          <Button
            title="Fund wallet"
            onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
            style={styles.heroBtn}
            textStyle={styles.heroBtnText}
          />
        </View>

        {/* Quick actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconWrap}>
              <Icons.Wallet size={22} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Fund</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconWrap}>
              <Icons.List size={22} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Transactions</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate(ROUTES.WALLET_HISTORY)}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconWrap}>
              <Icons.Stats size={22} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionLabel}>History</Text>
          </TouchableOpacity>
        </View>

        {/* Recent activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.WALLET_HISTORY)}>
              <Text style={styles.sectionLink}>View all</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} height={68} style={styles.entrySkeleton} />
              ))}
            </>
          ) : ledger.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconWrap}>
                <Icons.List size={40} color={theme.colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No activity yet</Text>
              <Text style={styles.emptySub}>
                Fund your wallet to get started
              </Text>
              <Button
                title="Fund wallet"
                variant="outline"
                size="sm"
                onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
                style={styles.emptyBtn}
              />
            </View>
          ) : (
            <View style={styles.entryList}>
              {ledger.slice(0, 10).map((entry) => {
                const amt = Number(entry.amount ?? 0);
                const isCredit = amt >= 0;
                return (
                  <TouchableOpacity
                    key={entry.id}
                    style={styles.entryCard}
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}
                  >
                    <View
                      style={[
                        styles.entryIconWrap,
                        isCredit ? styles.entryIconCredit : styles.entryIconDebit,
                      ]}
                    >
                      <Icons.Wallet
                        size={20}
                        color={isCredit ? theme.colors.success : theme.colors.error}
                      />
                    </View>
                    <View style={styles.entryBody}>
                      <Text style={styles.entryDesc} numberOfLines={1}>
                        {getEntryLabel(entry)}
                      </Text>
                      <Text style={styles.entryDate}>
                        {formatLedgerDate(entry)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.entryAmount,
                        isCredit ? styles.entryAmountCredit : styles.entryAmountDebit,
                      ]}
                    >
                      {isCredit ? '+' : '−'}₦
                      {Math.abs(amt).toLocaleString('en-NG', {
                        minimumFractionDigits: 2,
                      })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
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
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  heroLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  heroAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 32,
    color: theme.colors.white,
    marginBottom: theme.spacing.lg,
  },
  heroSkeleton: {
    marginBottom: theme.spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: theme.borderRadius.sm,
  },
  heroBtn: {
    backgroundColor: theme.colors.white,
    alignSelf: 'flex-start',
  },
  heroBtnText: {
    color: theme.colors.primary,
  },

  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  actionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
  },
  actionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(18,183,106,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  actionLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.text,
  },

  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
  },
  sectionLink: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.primary,
  },
  entryList: {},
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
  entryIconCredit: {
    backgroundColor: 'rgba(18,183,106,0.12)',
  },
  entryIconDebit: {
    backgroundColor: 'rgba(244,67,56,0.08)',
  },
  entryBody: {
    flex: 1,
    minWidth: 0,
  },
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
  entryAmount: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    marginLeft: theme.spacing.sm,
  },
  entryAmountCredit: {
    color: theme.colors.success,
  },
  entryAmountDebit: {
    color: theme.colors.error,
  },
  entrySkeleton: {
    marginBottom: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },

  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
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
  },
  emptyBtn: {},
});
