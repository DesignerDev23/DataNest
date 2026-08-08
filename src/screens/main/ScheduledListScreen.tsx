import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, useWindowDimensions } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { storage } from '../../lib/storage';
import { Icons } from '../../components/Icons';
import { ROUTES } from '../../constants/config';
import { useToast } from '../../hooks';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type ScheduledItem = {
  id: string;
  network: string;
  planName: string;
  planAmount: number;
  planId?: string;
  phone: string;
  day: string;
  time: string;
  lastRunAt?: string;
};

type ScheduledListScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function ScheduledListScreen({ navigation }: ScheduledListScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const toast = useToast();
  const [list, setList] = useState<ScheduledItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const raw = await storage.getScheduledPurchases();
    try {
      setList(JSON.parse(raw));
    } catch {
      setList([]);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const remove = useCallback(async (id: string) => {
    const next = list.filter((i) => i.id !== id);
    setList(next);
    await storage.setScheduledPurchases(JSON.stringify(next));
  }, [list]);

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={[styles.header, { paddingHorizontal: pad }]}>
            <ScreenHeader title="Scheduled purchases" subtitle="Recurring data buys — when they run, they appear in Transactions" />
            <TouchableOpacity
              style={styles.transactionsLink}
              onPress={() => navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS })}
              activeOpacity={0.8}
            >
              <Icons.List size={18} color={theme.colors.primary} />
              <Text style={styles.transactionsLinkText}>View Transactions</Text>
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={[styles.list, { paddingHorizontal: pad, paddingBottom: 40 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.plan}>
                {item.network} {item.planName} — ₦{item.planAmount?.toLocaleString()}
              </Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusBadgeText}>Scheduled</Text>
              </View>
            </View>
            <Text style={styles.phone}>{item.phone}</Text>
            <Text style={styles.meta}>
              Every {item.day} at {item.time}
            </Text>
            <Text style={styles.metaNote}>Runs automatically when the day and time are reached. Purchase will appear in Transactions.</Text>
            {item.lastRunAt ? (
              <Text style={styles.lastRun}>
                Last run: {new Date(item.lastRunAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
              </Text>
            ) : null}
            <View style={styles.cardActions}>
              <TouchableOpacity onPress={() => remove(item.id)} style={styles.removeBtn}>
                <Text style={styles.remove}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Icons.Calendar size={48} color={theme.colors.textMuted} />
            <Text style={styles.empty}>No scheduled purchases</Text>
            <Text style={styles.emptySub}>Add one from Buy Data → Schedule</Text>
          </View>
        }
      />
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingTop: 0, paddingBottom: theme.spacing.sm },
  transactionsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  transactionsLinkText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  list: {},
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  plan: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    flex: 1,
  },
  statusBadge: {
    backgroundColor: 'rgba(212, 175, 55,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
  },
  statusBadgeText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 12,
    color: theme.colors.primary,
  },
  remove: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.error,
  },
  phone: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  meta: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  metaNote: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 6,
    fontStyle: 'italic',
  },
  lastRun: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.primary,
    marginTop: 4,
  },
  cardActions: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  removeBtn: {
    paddingVertical: theme.spacing.sm,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  empty: {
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
  },
});
