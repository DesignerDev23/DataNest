import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { fetchServices } from '../../lib/services';
import type { CatalogService } from '../../types/api';
import { handleApiError } from '../../lib/apiErrors';
import {
  showPurchaseResult,
  extractTransactionReference,
  formatReceiptDate,
  buildReferenceFallback,
  getPurchaseErrorMessage,
} from '../../lib/purchaseResult';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const PROVIDERS = ['EKEDC', 'IKEDC', 'KAEDCO', 'KEDCO', 'PHED', 'JED', 'AEDC'];

type ElectricityScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function ElectricityScreen({ navigation }: ElectricityScreenProps) {
  const [provider, setProvider] = useState('EKEDC');
  const [meterNumber, setMeterNumber] = useState('');
  const [meterType, setMeterType] = useState('prepaid');
  const [phone, setPhone] = useState('');
  const [plans, setPlans] = useState<CatalogService[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<CatalogService | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const loadPlans = useCallback(async (prov: string) => {
    setLoadingPlans(true);
    setSelectedPlan(null);
    try {
      const list = await fetchServices({
        serviceType: 'bill',
        provider: prov.toLowerCase(),
      });
      setPlans(list);
    } catch (err: unknown) {
      setPlans([]);
      toast.show(handleApiError(err, navigation, toast), 'error');
    } finally {
      setLoadingPlans(false);
    }
  }, [navigation, toast]);

  useFocusEffect(
    useCallback(() => {
      loadPlans(provider);
    }, [provider, loadPlans])
  );

  const handlePurchase = async () => {
    if (!meterNumber.trim()) {
      toast.show('Enter meter number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select an amount', 'error');
      return;
    }
    setLoading(true);
    const plan = selectedPlan;
    const receiptBase = {
      serviceType: 'electricity',
      serviceLabel: 'Electricity bill',
      amount: plan.sellingPrice,
      provider,
      meterNumber: meterNumber.trim(),
      phone: phone.trim() || undefined,
      planName: plan.name,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.electricity({
        serviceId: plan.id,
        provider,
        meterNumber: meterNumber.trim(),
        meterType,
        amount: plan.sellingPrice,
        phone: phone.trim() || undefined,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setMeterNumber('');
      setSelectedPlan(null);
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: 'Your electricity payment was processed successfully.',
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
    }
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Electricity bill</Text>
        <Text style={styles.label}>Provider</Text>
        <View style={styles.chipRow}>
          {PROVIDERS.slice(0, 4).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setProvider(p)}
              style={[styles.chip, provider === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, provider === p && styles.chipTextActive]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Amount</Text>
        {loadingPlans ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginBottom: 16 }} />
        ) : (
          <View style={styles.amountGrid}>
            {plans.map((plan) => {
              const active = selectedPlan?.id === plan.id;
              return (
                <TouchableOpacity
                  key={plan.id}
                  onPress={() => setSelectedPlan(plan)}
                  style={[styles.amountChip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    ₦{plan.sellingPrice.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Input
          label="Meter number"
          placeholder="Enter meter number"
          value={meterNumber}
          onChangeText={setMeterNumber}
          keyboardType="number-pad"
        />
        <View style={styles.meterTypeRow}>
          <TouchableOpacity
            onPress={() => setMeterType('prepaid')}
            style={[styles.chip, meterType === 'prepaid' && styles.chipActive]}
          >
            <Text style={[styles.chipText, meterType === 'prepaid' && styles.chipTextActive]}>
              Prepaid
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMeterType('postpaid')}
            style={[styles.chip, meterType === 'postpaid' && styles.chipActive]}
          >
            <Text style={[styles.chipText, meterType === 'postpaid' && styles.chipTextActive]}>
              Postpaid
            </Text>
          </TouchableOpacity>
        </View>
        <Input
          label="Phone (optional)"
          placeholder="08012345678"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        {selectedPlan ? (
          <Text style={styles.confirmPrice}>
            You pay: ₦{selectedPlan.sellingPrice.toLocaleString()}
          </Text>
        ) : null}

        <Button title="Pay" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
  meterTypeRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.lg },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
  amountChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: { borderColor: theme.colors.primary, backgroundColor: 'rgba(212, 175, 55, 0.12)' },
  chipText: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 14, color: theme.colors.text },
  chipTextActive: { color: theme.colors.primary },
  confirmPrice: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  buyBtn: { marginTop: theme.spacing.sm },
});
