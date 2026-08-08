import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { Icons } from '../../components/Icons';
import { useWindowDimensions } from 'react-native';
import type { VirtualAccount } from '../../types/api';
import { APP_NAME } from '../../constants/config';
import { handleApiError } from '../../lib/apiErrors';

type FundWalletScreenProps = {
  navigation: { goBack: () => void; navigate: (name: string) => void };
};

export function FundWalletScreen({ navigation }: FundWalletScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [account, setAccount] = useState<VirtualAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  const loadAccount = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.banking.getVirtualAccount();
      const data = (res.data as { data?: VirtualAccount })?.data ?? (res.data as VirtualAccount);
      setAccount({
        accountNumber: String(data?.accountNumber ?? ''),
        bankName: String(data?.bankName ?? ''),
        accountName: String(data?.accountName ?? ''),
      });
    } catch (err: unknown) {
      const msg = handleApiError(err, navigation, toast);
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  React.useEffect(() => {
    loadAccount();
  }, []);

  const copyField = async (label: string, value: string) => {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    toast.show(`${label} copied`, 'success');
  };

  if (loading) {
    return (
      <SafeView style={styles.container} edges={['left', 'right']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: pad }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAccount(true)}
            colors={[theme.colors.primary]}
          />
        }
      >
        <ScreenHeader
          title="Fund wallet"
          subtitle="Transfer any amount from your bank. Wallet updates automatically."
        />

        <View style={styles.infoCard}>
          <Icons.Wallet size={32} color={theme.colors.primary} />
          <Text style={styles.infoText}>
            Send money to the account below. Your {APP_NAME} wallet is credited automatically once
            the transfer is confirmed — no manual steps needed.
          </Text>
        </View>

        {account?.accountNumber ? (
          <View style={styles.vaCard}>
            {[
              { label: 'Account number', value: account.accountNumber },
              { label: 'Bank name', value: account.bankName },
              { label: 'Account name', value: account.accountName },
            ].map(({ label, value }) => (
              <View key={label} style={styles.vaRow}>
                <View style={styles.vaRowBody}>
                  <Text style={styles.vaLabel}>{label}</Text>
                  <Text style={styles.vaValue} selectable>
                    {value || '—'}
                  </Text>
                </View>
                {value ? (
                  <TouchableOpacity
                    onPress={() => copyField(label, value)}
                    style={styles.copyBtn}
                    hitSlop={8}
                  >
                    <Icons.Copy size={20} color={theme.colors.primary} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Virtual account not ready yet. Complete identity verification or pull to refresh.
            </Text>
            <Button title="Refresh" variant="outline" onPress={() => loadAccount(true)} />
          </View>
        )}

        <Button
          title="Done"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.doneBtn}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { flexGrow: 1, padding: theme.spacing.lg, paddingTop: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  infoCard: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55,0.25)',
    gap: theme.spacing.sm,
  },
  infoText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.text,
    textAlign: 'center',
    lineHeight: 20,
  },
  vaCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  vaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  vaRowBody: { flex: 1 },
  vaLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  vaValue: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 17,
    color: theme.colors.text,
  },
  copyBtn: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: 'rgba(212, 175, 55,0.1)',
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  doneBtn: { marginTop: theme.spacing.sm },
});
