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
import { api } from '../../api/endpoints';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

type WalletBalance = { balance?: number; currency?: string };

// API shape: transaction_type, amount, status, created_at (snake_case)
type Tx = {
  id: string;
  transaction_type?: string;
  amount?: number;
  status?: string;
  created_at?: string;
};

const TAB_BAR_PADDING = 100;

function getTxIcon(transactionType: string | undefined) {
  const t = (transactionType || '').toLowerCase();
  if (t.includes('wallet') || t.includes('funding')) return Icons.Wallet;
  if (t.includes('data')) return Icons.Cellular;
  if (t.includes('airtime')) return Icons.Phone;
  if (t.includes('electric')) return Icons.Flash;
  if (t.includes('cable')) return Icons.Tv;
  if (t.includes('exam')) return Icons.Document;
  return Icons.List;
}

function getTxLabel(transactionType: string | undefined) {
  const t = (transactionType || '').toLowerCase();
  if (t.includes('wallet') || t.includes('funding')) return 'Wallet funding';
  if (t.includes('data')) return 'Data purchase';
  if (t.includes('airtime')) return 'Airtime';
  if (t.includes('electric')) return 'Electricity';
  if (t.includes('cable')) return 'Cable';
  if (t.includes('exam')) return 'Exam pin';
  return (transactionType || 'Transaction').replace(/_/g, ' ');
}

function isCredit(transactionType: string | undefined) {
  const t = (transactionType || '').toLowerCase();
  return t.includes('wallet') || t.includes('funding') || t.includes('referral');
}

function getStatusStyle(status: string | undefined) {
  const s = (status || '').toLowerCase();
  if (s === 'completed') return { bg: '#ECFDF3', text: theme.colors.success };
  if (s === 'pending') return { bg: '#FEF3C7', text: theme.colors.warning };
  if (s === 'failed') return { bg: '#FEE2E2', text: theme.colors.error };
  return { bg: theme.colors.border, text: theme.colors.textSecondary };
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { width } = useWindowDimensions();
  const pad = width > 400 ? theme.spacing.lg : theme.spacing.md;
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [recentTx, setRecentTx] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [balRes, txRes] = await Promise.all([
        api.wallet.getBalance(),
        api.transactions.list({ limit: 5 }),
      ]);
      const bal = balRes.data?.data ?? balRes.data;
      setBalance(
        typeof bal?.balance !== 'undefined'
          ? { balance: Number(bal.balance), currency: bal.currency }
          : { balance: 0, currency: 'NGN' }
      );
      const raw = txRes.data?.data ?? txRes.data?.transactions ?? txRes.data;
      const list = Array.isArray(raw) ? raw : [];
      setRecentTx(list);
    } catch {
      setBalance({ balance: 0, currency: 'NGN' });
      setRecentTx([]);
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
    balance?.balance != null
      ? `₦${Number(balance.balance).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
      : '₦0.00';

  return (
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING },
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
        {/* Header: logo + tagline */}
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <View style={styles.logoIconWrap}>
              <Icons.Cellular size={28} color={theme.colors.primary} />
            </View>
            <View>
              <Text style={styles.appName}>DataNest</Text>
              <Text style={styles.tagline}>Cheapest data & airtime hub</Text>
            </View>
          </View>
        </View>

        {/* Balance block */}
        <View style={styles.balanceBlock}>
          <Text style={styles.balanceLabel}>Available balance</Text>
          {loading ? (
            <Skeleton width="55%" height={40} style={styles.balanceSkeleton} />
          ) : (
            <Text style={styles.balanceAmount}>{balanceDisplay}</Text>
          )}
          <Button
            title="Fund wallet"
            size="sm"
            onPress={() => navigation.navigate(ROUTES.FUND_WALLET)}
            style={styles.fundBtn}
          />
        </View>

        {/* Quick actions: 2 rows */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionPrimary}
            onPress={() => navigation.navigate(ROUTES.BUY_DATA)}
            activeOpacity={0.9}
          >
            <Icons.Cellular size={28} color={theme.colors.white} />
            <Text style={styles.quickActionPrimaryText}>Buy Data</Text>
            <Text style={styles.quickActionPrimarySub}>Best prices</Text>
          </TouchableOpacity>
          <View style={[styles.quickActionRow, { gap: theme.spacing.sm }]}>
            {[
              { route: ROUTES.AIRTIME, icon: Icons.Phone, label: 'Airtime' },
              { route: ROUTES.ELECTRICITY, icon: Icons.Flash, label: 'Electricity' },
              { route: ROUTES.CABLE, icon: Icons.Tv, label: 'Cable' },
              { route: ROUTES.EXAM_PINS, icon: Icons.Document, label: 'Exam pins' },
            ].map(({ route, icon: Icon, label }) => (
              <TouchableOpacity
                key={route}
                style={[
                  styles.quickActionCard,
                  {
                    minWidth: (width - pad * 2 - theme.spacing.sm * 3) / 4,
                    maxWidth: (width - pad * 2 - theme.spacing.sm * 3) / 4,
                  },
                ]}
                onPress={() => navigation.navigate(route)}
                activeOpacity={0.9}
              >
                <Icon size={width > 360 ? 24 : 20} color={theme.colors.primary} />
                <Text
                  style={[
                    styles.quickActionLabel,
                    { fontSize: width > 360 ? 12 : 10 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.65}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Today's deal strip */}
        <TouchableOpacity
          style={styles.dealStrip}
          onPress={() => navigation.navigate(ROUTES.BUY_DATA)}
          activeOpacity={0.9}
        >
          <Icons.Gift size={20} color={theme.colors.primaryDark} />
          <Text style={styles.dealStripText}>Today's cheap data deal — tap to see offers</Text>
        </TouchableOpacity>

        {/* Recent transactions */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          {loading ? (
            [1, 2, 3].map((i) => (
              <Skeleton key={i} height={72} style={styles.txSkeleton} />
            ))
          ) : recentTx.length === 0 ? (
            <View style={styles.emptyCard}>
              <Icons.List size={32} color={theme.colors.textMuted} />
              <Text style={styles.emptyTx}>No recent transactions</Text>
            </View>
          ) : (
            recentTx.slice(0, 5).map((tx) => {
              const IconComponent = getTxIcon(tx.transaction_type);
              const credit = isCredit(tx.transaction_type);
              const statusStyle = getStatusStyle(tx.status);
              const amount = Number(tx.amount ?? 0);
              return (
                <TouchableOpacity
                  key={tx.id}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate(ROUTES.TRANSACTION_DETAIL, { id: tx.id })}
                  style={styles.txCard}
                >
                  <View style={styles.txIconWrap}>
                    <IconComponent size={22} color={theme.colors.primary} />
                  </View>
                  <View style={styles.txBody}>
                    <Text style={styles.txLabel} numberOfLines={1}>
                      {getTxLabel(tx.transaction_type)}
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
                  <Text
                    style={[
                      styles.txAmount,
                      credit ? styles.txAmountCredit : styles.txAmountDebit,
                    ]}
                  >
                    {credit ? '+' : '-'}₦{amount.toLocaleString()}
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
  header: { marginBottom: theme.spacing.xs },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
    color: theme.colors.text,
  },
  tagline: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  balanceBlock: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  balanceLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
  },
  balanceAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 28,
    color: theme.colors.white,
    marginVertical: theme.spacing.sm,
  },
  balanceSkeleton: { marginVertical: 8 },
  fundBtn: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  quickActions: { marginBottom: theme.spacing.lg },
  quickActionPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  quickActionPrimaryText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 17,
    color: theme.colors.white,
  },
  quickActionPrimarySub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginLeft: 4,
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  quickActionCard: {
    flex: 1,
    minWidth: '22%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quickActionLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.text,
    marginTop: 4,
  },
  dealStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: '#E8F5E9',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(18,183,106,0.25)',
  },
  dealStripText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    flex: 1,
  },
  section: { marginBottom: theme.spacing.lg },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 17,
    color: theme.colors.text,
  },
  seeAll: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.primary,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  txIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  txBody: { flex: 1, minWidth: 0 },
  txLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  txMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
  },
  statusBadgeText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
  },
  txDate: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  txAmount: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
  },
  txAmountCredit: { color: theme.colors.success },
  txAmountDebit: { color: theme.colors.error },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyTx: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.sm,
  },
  txSkeleton: { marginBottom: 8 },
});
