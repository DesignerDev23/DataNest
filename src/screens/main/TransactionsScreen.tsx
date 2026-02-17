import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  TextInput,
  ScrollView,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { SafeView } from '../../components/SafeView';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { ROUTES } from '../../constants/config';
import { Icons } from '../../components/Icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type TransactionsScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

// API shape (snake_case)
type Tx = {
  id: string;
  transaction_type?: string;
  amount?: number;
  currency?: string;
  status?: string;
  created_at?: string;
  internal_reference?: string;
  external_reference?: string;
  [key: string]: unknown;
};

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

const DATE_RANGES = [
  { id: 'all', label: 'All time' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'Last 3 months' },
] as const;

const TYPE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wallet_funding', label: 'Wallet funding' },
  { id: 'data', label: 'Data' },
  { id: 'airtime', label: 'Airtime' },
  { id: 'electricity', label: 'Electricity' },
  { id: 'cable', label: 'Cable' },
  { id: 'exam', label: 'Exam pins' },
] as const;

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
] as const;

function getDateRangeBounds(rangeId: string): { from: Date | null; to: Date | null } {
  const to = new Date();
  to.setHours(23, 59, 59, 999);
  if (rangeId === 'all') return { from: null, to: null };
  const from = new Date();
  if (rangeId === 'week') from.setDate(from.getDate() - 7);
  else if (rangeId === 'month') from.setDate(from.getDate() - 30);
  else if (rangeId === 'quarter') from.setDate(from.getDate() - 90);
  else return { from: null, to: null };
  from.setHours(0, 0, 0, 0);
  return { from, to };
}

function typeMatchesFilter(txType: string | undefined, filterId: string): boolean {
  if (filterId === 'all') return true;
  const t = (txType || '').toLowerCase();
  if (filterId === 'wallet_funding') return t.includes('wallet') || t.includes('funding');
  if (filterId === 'data') return t.includes('data');
  if (filterId === 'airtime') return t.includes('airtime');
  if (filterId === 'electricity') return t.includes('electric');
  if (filterId === 'cable') return t.includes('cable');
  if (filterId === 'exam') return t.includes('exam');
  return true;
}

export function TransactionsScreen({ navigation }: TransactionsScreenProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pad = getScreenPadding(width);
  const [list, setList] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.transactions.list({ limit: 100 });
      const data = res.data?.data ?? res.data?.transactions ?? res.data ?? [];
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

  const { filteredList, totalIn, totalOut } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const { from: dateFrom, to: dateTo } = getDateRangeBounds(dateRange);
    const minAmt = amountMin.trim() ? Number(amountMin.replace(/,/g, '')) : null;
    const maxAmt = amountMax.trim() ? Number(amountMax.replace(/,/g, '')) : null;

    let result = list;

    if (q) {
      result = result.filter((tx) => {
        const label = getTxLabel(tx.transaction_type).toLowerCase();
        const ref = [tx.internal_reference, tx.external_reference].join(' ').toLowerCase();
        const amt = String(tx.amount ?? '');
        return label.includes(q) || ref.includes(q) || amt.includes(q);
      });
    }

    if (dateFrom && dateTo) {
      result = result.filter((tx) => {
        const d = tx.created_at ? new Date(tx.created_at).getTime() : 0;
        return d >= dateFrom.getTime() && d <= dateTo.getTime();
      });
    }

    result = result.filter((tx) => typeMatchesFilter(tx.transaction_type, typeFilter));

    if (statusFilter !== 'all') {
      result = result.filter((tx) => (tx.status || '').toLowerCase() === statusFilter);
    }

    if (minAmt != null && !Number.isNaN(minAmt)) {
      result = result.filter((tx) => Number(tx.amount ?? 0) >= minAmt);
    }
    if (maxAmt != null && !Number.isNaN(maxAmt)) {
      result = result.filter((tx) => Number(tx.amount ?? 0) <= maxAmt);
    }

    let inSum = 0;
    let outSum = 0;
    result.forEach((tx) => {
      const amt = Number(tx.amount ?? 0);
      if (isCredit(tx.transaction_type)) inSum += amt;
      else outSum += amt;
    });

    return { filteredList: result, totalIn: inSum, totalOut: outSum };
  }, [list, searchQuery, dateRange, typeFilter, statusFilter, amountMin, amountMax]);

  const transactionCountText = `${filteredList.length} transaction${filteredList.length !== 1 ? 's' : ''}`;

  const renderItem = useCallback(
    ({ item }: { item: Tx }) => {
      const IconComponent = getTxIcon(item.transaction_type);
      const credit = isCredit(item.transaction_type);
      const statusStyle = getStatusStyle(item.status);
      const amount = Number(item.amount ?? 0);
      return (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate(ROUTES.TRANSACTION_DETAIL, { id: item.id })}
          style={styles.card}
        >
          <View style={styles.txIconWrap}>
            <IconComponent size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.txBody}>
            <Text style={styles.txLabel} numberOfLines={1}>
              {getTxLabel(item.transaction_type)}
            </Text>
            <View style={styles.txMetaRow}>
              <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                  {(item.status || '—').toLowerCase()}
                </Text>
              </View>
              <Text style={styles.txDate}>
                {item.created_at
                  ? new Date(item.created_at).toLocaleDateString(undefined, {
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
              { color: credit ? theme.colors.success : theme.colors.error },
            ]}
          >
            {credit ? '+' : '-'}₦{amount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </Text>
        </TouchableOpacity>
      );
    },
    [navigation]
  );

  if (loading) {
    return (
      <SafeView style={styles.container}>
        <View style={[styles.headerContent, { paddingHorizontal: pad }]}>
          <ScreenHeader title="Transactions" subtitle="Search and filter your payment history" />
        </View>
        <View style={[styles.skeletonWrap, { paddingHorizontal: pad }]}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} height={72} style={styles.skeleton} />
          ))}
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container}>
      <View style={[styles.fixedHeader, { paddingHorizontal: pad }]}>
        <ScreenHeader title="Transactions" subtitle="Search and filter your payment history" />
        <View style={styles.summaryRow}>
          <View style={[styles.summaryBlock, styles.summaryIn]}>
            <Text style={styles.summaryLabel}>Total in</Text>
            <Text style={styles.summaryAmountIn}>
              ₦{totalIn.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={[styles.summaryBlock, styles.summaryOut]}>
            <Text style={styles.summaryLabel}>Total out</Text>
            <Text style={styles.summaryAmountOut}>
              ₦{totalOut.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>
        <View style={styles.searchWrap}>
          <View style={styles.searchInputWrap}>
            <Icons.Search size={18} color={theme.colors.textMuted} />
            <TextInput
              placeholder="Search by type, reference or amount"
              placeholderTextColor={theme.colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <Icons.Close size={18} color={theme.colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            onPress={() => setShowFilters(true)}
            style={styles.filterToggle}
          >
            <Icons.Filter size={18} color={theme.colors.primary} />
            <Text style={styles.filterToggleText}>Filters</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.resultCount}>{transactionCountText}</Text>
      </View>
      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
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
            <Icons.List size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptySub}>
              Try changing your filters or search term
            </Text>
          </View>
        }
      />

      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <Pressable style={styles.drawerOverlay} onPress={() => setShowFilters(false)}>
          <Pressable style={[styles.drawerSheet, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.drawerHandle} />
            <Text style={styles.drawerTitle}>Filters</Text>
            <ScrollView style={styles.drawerScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.filtersSectionLabel}>Date range</Text>
              <View style={styles.chipRow}>
                {DATE_RANGES.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => setDateRange(r.id)}
                    style={[styles.chip, dateRange === r.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, dateRange === r.id && styles.chipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.filtersSectionLabel}>Transaction type</Text>
              <View style={styles.chipRow}>
                {TYPE_FILTERS.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => setTypeFilter(r.id)}
                    style={[styles.chip, typeFilter === r.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, typeFilter === r.id && styles.chipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.filtersSectionLabel}>Status</Text>
              <View style={styles.chipRow}>
                {STATUS_FILTERS.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => setStatusFilter(r.id)}
                    style={[styles.chip, statusFilter === r.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, statusFilter === r.id && styles.chipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.filtersSectionLabel}>Amount range (₦)</Text>
              <View style={styles.amountRow}>
                <TextInput
                  placeholder="Min"
                  placeholderTextColor={theme.colors.textMuted}
                  value={amountMin}
                  onChangeText={(t) => setAmountMin(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  style={styles.amountInput}
                />
                <Text style={styles.amountDash}>–</Text>
                <TextInput
                  placeholder="Max"
                  placeholderTextColor={theme.colors.textMuted}
                  value={amountMax}
                  onChangeText={(t) => setAmountMax(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  style={styles.amountInput}
                />
              </View>
            </ScrollView>
            <Button title="Apply" onPress={() => setShowFilters(false)} style={styles.drawerApplyBtn} />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerContent: { paddingTop: 0, paddingBottom: theme.spacing.xs },
  fixedHeader: {
    paddingTop: 0,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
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
  summaryIn: {
    backgroundColor: 'rgba(18,183,106,0.08)',
    borderColor: 'rgba(18,183,106,0.3)',
  },
  summaryOut: {
    backgroundColor: 'rgba(244,67,54,0.06)',
    borderColor: 'rgba(244,67,54,0.25)',
  },
  summaryLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  summaryAmountIn: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.success,
  },
  summaryAmountOut: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.error,
  },
  searchWrap: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
    minHeight: 44,
  },
  filterToggleText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  drawerSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '85%',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  drawerHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
  },
  drawerTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 20,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  drawerScroll: {
    maxHeight: 340,
  },
  drawerApplyBtn: {
    marginTop: theme.spacing.lg,
  },
  filtersSectionLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipRowScroll: { marginHorizontal: -theme.spacing.md },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.text,
  },
  chipTextActive: { color: theme.colors.white },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  amountInput: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.text,
  },
  amountDash: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  resultCount: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  listContent: { paddingBottom: theme.spacing.sm },
  card: {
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
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'rgba(18,183,106,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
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
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
  },
  statusBadgeText: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 11 },
  txDate: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  txAmount: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    marginLeft: theme.spacing.sm,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  emptyTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  emptySub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  skeletonWrap: { padding: theme.spacing.md },
  skeleton: { marginBottom: 8 },
});
