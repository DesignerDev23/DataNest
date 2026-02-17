import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type WalletHistoryScreenProps = {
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

export function WalletHistoryScreen({ navigation }: WalletHistoryScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [list, setList] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.wallet.getLedger({ limit: 100 });
      const data = res.data?.data ?? res.data?.ledger ?? res.data ?? [];
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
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

  const { totalCredits, totalDebits } = useMemo(() => {
    let credits = 0;
    let debits = 0;
    list.forEach((entry) => {
      const amt = Number(entry.amount ?? 0);
      if (amt >= 0) credits += amt;
      else debits += Math.abs(amt);
    });
    return { totalCredits: credits, totalDebits: debits };
  }, [list]);

  const renderItem = useCallback(
    ({ item }: { item: LedgerEntry }) => {
      const amt = Number(item.amount ?? 0);
      const isCredit = amt >= 0;
      return (
        <View style={styles.entryCard}>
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
              {getEntryLabel(item)}
            </Text>
            <Text style={styles.entryDate}>{formatLedgerDate(item)}</Text>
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
        </View>
      );
    },
    []
  );

  const listHeader = useMemo(
    () => (
      <View style={[styles.headerContent, { paddingHorizontal: pad }]}>
        <ScreenHeader title="Wallet history" subtitle="All credits and debits on your wallet" />
        <View style={styles.summaryRow}>
          <View style={[styles.summaryBlock, styles.summaryCredit]}>
            <Text style={styles.summaryLabel}>Total credits</Text>
            <Text style={styles.summaryAmountCredit}>
              ₦{totalCredits.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={[styles.summaryBlock, styles.summaryDebit]}>
            <Text style={styles.summaryLabel}>Total debits</Text>
            <Text style={styles.summaryAmountDebit}>
              ₦{totalDebits.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.transactionsLink}
          onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}
          activeOpacity={0.8}
        >
          <Icons.List size={18} color={theme.colors.primary} />
          <Text style={styles.transactionsLinkText}>View all transactions</Text>
        </TouchableOpacity>

        <Text style={styles.resultCount}>
          {list.length} entr{list.length === 1 ? 'y' : 'ies'}
        </Text>
      </View>
    ),
    [pad, totalCredits, totalDebits, list.length, navigation]
  );

  if (loading) {
    return (
      <SafeView style={styles.container} edges={['left', 'right']}>
        <View style={[styles.headerContent, { paddingHorizontal: pad }]}>
          <ScreenHeader title="Wallet history" subtitle="All credits and debits on your wallet" />
        </View>
        <View style={[styles.skeletonWrap, { paddingHorizontal: pad }]}>
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Skeleton key={i} height={68} style={styles.skeleton} />
          ))}
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={[
          styles.list,
          { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconWrap}>
              <Icons.Wallet size={48} color={theme.colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No history yet</Text>
            <Text style={styles.emptySub}>
              Credits and debits will appear here when you fund or spend from your wallet.
            </Text>
          </View>
        }
      />
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerContent: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  summaryBlock: {
    flex: 1,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
  },
  summaryCredit: {
    backgroundColor: 'rgba(18,183,106,0.08)',
    borderColor: 'rgba(18,183,106,0.3)',
  },
  summaryDebit: {
    backgroundColor: 'rgba(244,67,56,0.06)',
    borderColor: 'rgba(244,67,56,0.25)',
  },
  summaryLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  summaryAmountCredit: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.success,
  },
  summaryAmountDebit: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.error,
  },

  transactionsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  transactionsLinkText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  resultCount: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },

  list: {},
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

  emptyWrap: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
  },

  skeletonWrap: { padding: theme.spacing.md },
  skeleton: { marginBottom: theme.spacing.sm, borderRadius: theme.borderRadius.md },
});
