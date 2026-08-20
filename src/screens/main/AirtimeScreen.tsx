import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import ScreenHeader from '../../components/ScreenHeader';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { NETWORKS } from '../../constants/config';
import { useToast } from '../../hooks';
import { usePurchasePin } from '../../hooks/usePurchasePin';
import {
  showPurchaseResult,
  extractTransactionReference,
  formatReceiptDate,
  buildReferenceFallback,
  getPurchaseErrorMessage,
} from '../../lib/purchaseResult';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000];
const MIN_AMOUNT = 50;
const MAX_AMOUNT = 50000;

type AirtimeScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function AirtimeScreen({ navigation }: AirtimeScreenProps) {
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { requestPin, pinModal, setPinLoading } = usePurchasePin(navigation);

  const handlePurchase = async () => {
    const phoneTrimmed = phone.trim();
    if (!phoneTrimmed || phoneTrimmed.length < 10) {
      toast.show('Enter a valid phone number', 'error');
      return;
    }

    const parsedAmount = Number(amount.replace(/,/g, ''));
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_AMOUNT) {
      toast.show(`Minimum airtime is ₦${MIN_AMOUNT}`, 'error');
      return;
    }
    if (parsedAmount > MAX_AMOUNT) {
      toast.show(`Maximum airtime is ₦${MAX_AMOUNT.toLocaleString()}`, 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setLoading(true);
    setPinLoading(true);
    const receiptBase = {
      serviceType: 'airtime',
      serviceLabel: 'Airtime purchase',
      amount: parsedAmount,
      phone: phoneTrimmed,
      network,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.airtime({
        network,
        phone: phoneTrimmed,
        amount: parsedAmount,
        transactionPin,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setAmount('');
      setPhone('');
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: 'Airtime has been sent to the recipient.',
      });
    } catch (err: unknown) {
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'failed',
        reference: buildReferenceFallback(),
        errorMessage: getPurchaseErrorMessage(err),
      });
    } finally {
      setLoading(false);
      setPinLoading(false);
    }
  };

  return (
    <>
      <SafeView style={styles.container} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ScreenHeader title="Buy airtime" subtitle="Enter number, network, and amount" />

          <Text style={styles.fieldLabel}>Network</Text>
          <View style={styles.networkRow}>
            {NETWORKS.map((n) => {
              const active = network === n;
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => setNetwork(n)}
                  style={[styles.networkChip, active && styles.networkChipActive]}
                >
                  <Text style={[styles.networkChipText, active && styles.networkChipTextActive]}>{n}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Phone number"
            placeholder="08012345678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Input
            label="Amount (₦)"
            placeholder="e.g. 500"
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/[^\d]/g, ''))}
            keyboardType="number-pad"
          />

          <Text style={styles.quickLabel}>Quick amounts</Text>
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((value) => {
              const active = amount === String(value);
              return (
                <TouchableOpacity
                  key={value}
                  onPress={() => setAmount(String(value))}
                  style={[styles.quickChip, active && styles.quickChipActive]}
                >
                  <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>
                    ₦{value.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {amount ? (
            <Text style={styles.summary}>
              Sending ₦{Number(amount).toLocaleString()} {network} airtime to {phone || '…'}
            </Text>
          ) : null}

          <Button title="Buy airtime" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
        </ScrollView>
      </SafeView>
      {pinModal}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
  fieldLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  networkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  networkChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  networkChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
  },
  networkChipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  networkChipTextActive: { color: theme.colors.primary },
  quickLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  quickChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  quickChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
  },
  quickChipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.text,
  },
  quickChipTextActive: { color: theme.colors.primary },
  summary: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  buyBtn: { marginTop: theme.spacing.sm },
});
