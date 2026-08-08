import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { storage } from '../../lib/storage';
import { api } from '../../api/endpoints';
import { Icons } from '../../components/Icons';

type DataUsage = {
  totalGB: number;
  usedGB: number;
  updatedAt?: string;
};

type DataUsageEntry = {
  id: string;
  source: 'api' | 'manual';
  date: string;
  amount?: number;
  dataGB?: number;
  description?: string;
  transactionId?: string;
};

function generateId() {
  return `entry_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function isDataTransaction(type: string | undefined): boolean {
  return (type || '').toLowerCase().includes('data');
}

export function DataUsageTrackerScreen() {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [usage, setUsage] = useState<DataUsage | null>(null);
  const [totalGB, setTotalGB] = useState('');
  const [usedGB, setUsedGB] = useState('');
  const [entries, setEntries] = useState<DataUsageEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualGB, setManualGB] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualNote, setManualNote] = useState('');

  const loadFromStorage = useCallback(async () => {
    try {
      const rawUsage = await storage.getDataUsage();
      const rawEntries = await storage.getDataUsageEntries();
      const parsedUsage = rawUsage ? JSON.parse(rawUsage) : null;
      const parsedEntries = rawEntries ? JSON.parse(rawEntries) : [];
      if (parsedUsage && typeof parsedUsage.totalGB === 'number') {
        setUsage(parsedUsage);
        setTotalGB(String(parsedUsage.totalGB));
        setUsedGB(String(parsedUsage.usedGB ?? 0));
      } else {
        setTotalGB('');
        setUsedGB('');
      }
      setEntries(Array.isArray(parsedEntries) ? parsedEntries : []);
    } catch {
      setUsage(null);
      setEntries([]);
      setSyncedTxIds(new Set());
    }
  }, []);

  const syncFromTransactions = useCallback(async () => {
    try {
      const rawEntries = await storage.getDataUsageEntries();
      const prev = (JSON.parse(rawEntries || '[]') || []) as DataUsageEntry[];
      const res = await api.transactions.list({ limit: 100 });
      const data = res.data?.data ?? res.data ?? [];
      const list = Array.isArray(data) ? data : [];
      const dataTxs = list.filter((tx: { transaction_type?: string }) => isDataTransaction(tx.transaction_type));
      const byTxId = new Map(prev.filter((e) => e.transactionId).map((e) => [e.transactionId!, e]));
      const nextList: DataUsageEntry[] = [...prev];
      dataTxs.forEach((tx: { id: string; amount?: number; created_at?: string; description?: string }) => {
        if (byTxId.has(tx.id)) return;
        const entry: DataUsageEntry = {
          id: `tx_${tx.id}`,
          source: 'api',
          transactionId: tx.id,
          date: tx.created_at || new Date().toISOString(),
          amount: typeof tx.amount === 'number' ? Math.abs(tx.amount) : undefined,
          description: tx.description || 'Data purchase',
        };
        byTxId.set(tx.id, entry);
        nextList.push(entry);
      });
      const next = nextList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      await storage.setDataUsageEntries(JSON.stringify(next));
      setEntries(next);
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    await loadFromStorage();
    await syncFromTransactions();
    setLoading(false);
  }, [loadFromStorage, syncFromTransactions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFromStorage();
    await syncFromTransactions();
    setRefreshing(false);
  }, [loadFromStorage, syncFromTransactions]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveUsage = async () => {
    const total = parseFloat(totalGB) || 0;
    const used = parseFloat(usedGB) || 0;
    if (total <= 0) return;
    const data: DataUsage = {
      totalGB: total,
      usedGB: Math.min(used, total),
      updatedAt: new Date().toISOString(),
    };
    await storage.setDataUsage(JSON.stringify(data));
    setUsage(data);
  };

  const handleAddManual = async () => {
    const gb = parseFloat(manualGB) || 0;
    const amount = parseFloat(manualAmount) || 0;
    if (gb <= 0 && amount <= 0) return;
    const entry: DataUsageEntry = {
      id: generateId(),
      source: 'manual',
      date: new Date().toISOString(),
      dataGB: gb > 0 ? gb : undefined,
      amount: amount > 0 ? amount : undefined,
      description: manualNote.trim() || (gb > 0 ? `${gb} GB` : amount > 0 ? `₦${amount}` : 'Manual'),
    };
    const next = [entry, ...entries];
    setEntries(next);
    await storage.setDataUsageEntries(JSON.stringify(next));
    setManualGB('');
    setManualAmount('');
    setManualNote('');
    setShowManualForm(false);
  };

  const removeEntry = (id: string) => {
    Alert.alert('Remove entry', 'Remove this entry from history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const next = entries.filter((e) => e.id !== id);
          setEntries(next);
          await storage.setDataUsageEntries(JSON.stringify(next));
        },
      },
    ]);
  };

  const total = parseFloat(totalGB) || 0;
  const used = Math.min(parseFloat(usedGB) || 0, total);
  const percent = total > 0 ? (used / total) * 100 : 0;
  const fromWalletEntries = entries.filter((e) => e.source === 'api');
  const manualEntries = entries.filter((e) => e.source === 'manual');
  const totalSpentFromWallet = fromWalletEntries.reduce((s, e) => s + (e.amount ?? 0), 0);

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />}
      >
        <ScreenHeader
          title="Data usage tracker"
          subtitle="Auto from wallet + manual entries (saved on this device)"
        />

        {/* Current plan / usage hero */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.heroIconWrap}>
              <Icons.Cellular size={28} color={theme.colors.primary} />
            </View>
            <Text style={styles.heroLabel}>Current plan usage</Text>
          </View>
          {total > 0 ? (
            <>
              <View style={styles.progressBarWrap}>
                <View style={styles.progressBarBg}>
                  <View
                    style={[styles.progressBarFill, { width: `${Math.min(percent, 100)}%` }]}
                  />
                </View>
                <Text style={styles.heroPercent}>{percent.toFixed(0)}% used</Text>
              </View>
              <Text style={styles.heroStats}>
                {used.toFixed(1)} GB of {total.toFixed(1)} GB
              </Text>
            </>
          ) : (
            <Text style={styles.heroPlaceholder}>Set total and used GB below</Text>
          )}
        </View>

        {/* Update plan form */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Update plan</Text>
          <View style={styles.card}>
            <Input
              label="Total data (GB)"
              placeholder="e.g. 10"
              value={totalGB}
              onChangeText={setTotalGB}
              keyboardType="decimal-pad"
            />
            <Input
              label="Used (GB)"
              placeholder="e.g. 3.5"
              value={usedGB}
              onChangeText={setUsedGB}
              keyboardType="decimal-pad"
            />
            <Button title="Save usage" onPress={handleSaveUsage} style={styles.primaryBtn} />
          </View>
        </View>

        {/* From wallet (auto from transactions) */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Icons.Wallet size={18} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>From wallet</Text>
          </View>
          <Text style={styles.sectionSub}>Data purchases from your transactions (auto-synced)</Text>
          <View style={styles.summaryChip}>
            <Text style={styles.summaryChipLabel}>Total spent on data</Text>
            <Text style={styles.summaryChipValue}>₦{totalSpentFromWallet.toLocaleString('en-NG')}</Text>
          </View>
          <View style={styles.entryList}>
            {fromWalletEntries.length === 0 ? (
              <Text style={styles.emptyText}>No data purchases found. Buy data from the app to see them here.</Text>
            ) : (
              fromWalletEntries.slice(0, 10).map((e) => (
                <View key={e.id} style={styles.entryRow}>
                  <View style={styles.entryDot} />
                  <View style={styles.entryContent}>
                    <Text style={styles.entryDesc}>{e.description || 'Data purchase'}</Text>
                    <Text style={styles.entryDate}>
                      {new Date(e.date).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  {e.amount != null && (
                    <Text style={styles.entryAmount}>−₦{e.amount.toLocaleString('en-NG')}</Text>
                  )}
                </View>
              ))
            )}
          </View>
        </View>

        {/* Manual entries */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Manual entries</Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setShowManualForm((v) => !v)}
              activeOpacity={0.8}
            >
              <Icons.Create size={18} color={theme.colors.primary} />
              <Text style={styles.addBtnText}>{showManualForm ? 'Cancel' : 'Add'}</Text>
            </TouchableOpacity>
          </View>
          {showManualForm && (
            <View style={styles.card}>
              <Input
                label="Data (GB)"
                placeholder="e.g. 5"
                value={manualGB}
                onChangeText={setManualGB}
                keyboardType="decimal-pad"
              />
              <Input
                label="Amount (₦)"
                placeholder="Optional"
                value={manualAmount}
                onChangeText={setManualAmount}
                keyboardType="decimal-pad"
              />
              <Input
                label="Note"
                placeholder="e.g. MTN 5GB"
                value={manualNote}
                onChangeText={setManualNote}
              />
              <Button title="Add entry" onPress={handleAddManual} style={styles.primaryBtn} />
            </View>
          )}
          <View style={styles.entryList}>
            {manualEntries.length === 0 && !showManualForm ? (
              <Text style={styles.emptyText}>No manual entries yet.</Text>
            ) : (
              manualEntries.map((e) => (
                <TouchableOpacity
                  key={e.id}
                  style={styles.entryRow}
                  onLongPress={() => removeEntry(e.id)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.entryDot, styles.entryDotManual]} />
                  <View style={styles.entryContent}>
                    <Text style={styles.entryDesc}>
                      {e.description || [e.dataGB && `${e.dataGB} GB`, e.amount && `₦${e.amount}`].filter(Boolean).join(' · ') || 'Manual'}
                    </Text>
                    <Text style={styles.entryDate}>
                      {new Date(e.date).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                  {(e.amount != null || e.dataGB != null) && (
                    <Text style={styles.entryAmount}>
                      {e.dataGB != null ? `${e.dataGB} GB` : ''}
                      {e.dataGB != null && e.amount != null ? ' · ' : ''}
                      {e.amount != null ? `₦${e.amount.toLocaleString('en-NG')}` : ''}
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={styles.bottomPad} />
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
    paddingBottom: theme.spacing.xxl,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
    ...theme.shadows.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: 'rgba(212, 175, 55,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
  progressBarWrap: {
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  progressBarBg: {
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.border,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 6,
  },
  heroPercent: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  heroStats: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  heroPlaceholder: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  sectionSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.sm,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  primaryBtn: {
    marginTop: theme.spacing.sm,
  },
  summaryChip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 175, 55,0.08)',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55,0.2)',
  },
  summaryChipLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  summaryChipValue: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: theme.colors.primary,
  },
  entryList: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  entryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    marginRight: theme.spacing.sm,
  },
  entryDotManual: {
    backgroundColor: theme.colors.warning,
  },
  entryContent: {
    flex: 1,
    minWidth: 0,
  },
  entryDesc: {
    fontFamily: theme.typography.fontFamilyMedium,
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
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },
  emptyText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textMuted,
    padding: theme.spacing.lg,
    textAlign: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  addBtnText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  bottomPad: {
    height: theme.spacing.lg,
  },
});
