import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { getScreenPadding } from '../../constants/layout';
import { Icons } from '../../components/Icons';

type TransactionDetailScreenProps = {
  route: { params: { id: string } };
};

type Tx = {
  id: string;
  transaction_type?: string;
  amount?: number;
  currency?: string;
  status?: string;
  created_at?: string;
  completed_at?: string | null;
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
  if (s === 'completed') return { bg: '#ECFDF3', text: theme.colors.success, icon: Icons.Checkmark };
  if (s === 'pending') return { bg: '#FEF3C7', text: theme.colors.warning, icon: Icons.Flash };
  if (s === 'failed') return { bg: '#FEE2E2', text: theme.colors.error, icon: Icons.Close };
  return { bg: theme.colors.border, text: theme.colors.textSecondary, icon: Icons.List };
}

function formatDate(iso: string | undefined) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTime(iso: string | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function TransactionDetailScreen({ route }: TransactionDetailScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [tx, setTx] = useState<Tx | null>(null);
  const [loading, setLoading] = useState(true);
  const { id } = route.params;

  useEffect(() => {
    let cancelled = false;
    api.transactions
      .getById(id)
      .then((res) => {
        if (cancelled) return;
        const data = res.data?.data ?? res.data;
        setTx(data || null);
      })
      .catch(() => {
        if (!cancelled) setTx(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <SafeView style={styles.container} edges={['left', 'right']}>
        <View style={[styles.loadingContent, { paddingHorizontal: pad }]}>
          <Skeleton height={160} style={styles.skeleton} />
          <Skeleton height={120} style={styles.skeleton} />
          <Skeleton height={140} style={styles.skeleton} />
        </View>
      </SafeView>
    );
  }

  if (!tx) {
    return (
      <SafeView style={styles.container} edges={['left', 'right']}>
        <View style={[styles.emptyContent, { paddingHorizontal: pad }]}>
          <View style={styles.emptyIconWrap}>
            <Icons.List size={56} color={theme.colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>Transaction not found</Text>
          <Text style={styles.emptySub}>
            This transaction may have been removed or the link is invalid.
          </Text>
        </View>
      </SafeView>
    );
  }

  const typeLabel = getTxLabel(tx.transaction_type);
  const IconComponent = getTxIcon(tx.transaction_type);
  const credit = isCredit(tx.transaction_type);
  const statusStyle = getStatusStyle(tx.status);
  const StatusIcon = statusStyle.icon;
  const amount = Number(tx.amount ?? 0);
  const currency = (tx.currency || 'NGN').toUpperCase();
  const amountFormatted = `${credit ? '+' : '−'} ${currency} ${amount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
  const hasCompleted = tx.completed_at != null && tx.completed_at !== '';

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero: amount + type + status */}
        <View style={[styles.hero, credit ? styles.heroCredit : styles.heroDebit]}>
          <View style={styles.heroIconWrap}>
            <IconComponent size={36} color={credit ? theme.colors.success : theme.colors.error} />
          </View>
          <Text style={[styles.heroAmount, { color: credit ? theme.colors.success : theme.colors.error }]}>
            {amountFormatted}
          </Text>
          <Text style={styles.heroType}>{typeLabel}</Text>
          <View style={[styles.heroStatus, { backgroundColor: statusStyle.bg }]}>
            <StatusIcon size={14} color={statusStyle.text} />
            <Text style={[styles.heroStatusText, { color: statusStyle.text }]}>
              {(tx.status || '—').toLowerCase()}
            </Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.timeline}>
            <View style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, styles.timelineDotFirst]} />
                {hasCompleted && <View style={styles.timelineLine} />}
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineLabel}>Initiated</Text>
                <Text style={styles.timelineValue}>{formatDate(tx.created_at)}</Text>
                <Text style={styles.timelineTime}>{formatTime(tx.created_at)}</Text>
              </View>
            </View>
            {hasCompleted && (
              <View style={styles.timelineRow}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, styles.timelineDotLast]} />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Completed</Text>
                  <Text style={styles.timelineValue}>{formatDate(tx.completed_at!)}</Text>
                  <Text style={styles.timelineTime}>{formatTime(tx.completed_at!)}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* References */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>References</Text>
          <View style={styles.refCard}>
            <View style={styles.refRow}>
              <Text style={styles.refLabel}>Internal</Text>
              <Text style={styles.refValue} selectable numberOfLines={1}>
                {tx.internal_reference || '—'}
              </Text>
            </View>
            <View style={[styles.refRow, styles.refRowLast]}>
              <Text style={styles.refLabel}>External</Text>
              <Text style={styles.refValue} selectable numberOfLines={1}>
                {tx.external_reference || '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Meta */}
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Currency</Text>
          <Text style={styles.metaValue}>{currency}</Text>
        </View>
        <View style={[styles.metaRow, styles.metaRowLast]}>
          <Text style={styles.metaLabel}>Transaction ID</Text>
          <Text style={styles.metaValueMono} selectable numberOfLines={1}>
            {tx.id}
          </Text>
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
  scroll: { flex: 1 },
  scrollContent: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xxl,
  },
  loadingContent: { flex: 1, paddingTop: 0 },
  skeleton: { marginBottom: theme.spacing.lg, borderRadius: theme.borderRadius.lg },

  hero: {
    borderRadius: theme.borderRadius.xl,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  heroCredit: {
    backgroundColor: 'rgba(18, 183, 106, 0.12)',
  },
  heroDebit: {
    backgroundColor: 'rgba(244, 67, 56, 0.08)',
  },
  heroIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  heroAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 28,
    marginBottom: theme.spacing.xs,
  },
  heroType: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 15,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  heroStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
  },
  heroStatusText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    textTransform: 'capitalize',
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
  timeline: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  timelineRow: {
    flexDirection: 'row',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'flex-start',
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  timelineDotFirst: {},
  timelineDotLast: {
    backgroundColor: theme.colors.success,
  },
  timelineLine: {
    width: 2,
    height: 28,
    backgroundColor: theme.colors.border,
    marginTop: 4,
  },
  timelineContent: { flex: 1 },
  timelineLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 2,
  },
  timelineValue: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  timelineTime: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },

  refCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.lg,
  },
  refRow: {
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  refRowLast: {
    borderBottomWidth: 0,
  },
  refLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 4,
  },
  refValue: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.text,
    fontVariant: ['tabular-nums'],
  },

  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  metaRowLast: {
    paddingBottom: theme.spacing.lg,
  },
  metaLabel: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  metaValue: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.text,
  },
  metaValueMono: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  emptyIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 20,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 15,
    color: theme.colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
  },
});
