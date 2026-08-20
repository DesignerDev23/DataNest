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
import ScreenHeader from '../../components/ScreenHeader';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { usePurchasePin } from '../../hooks/usePurchasePin';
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
const MIN_AMOUNT = 500;
const MAX_AMOUNT = 500000;

type ElectricityScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function ElectricityScreen({ navigation }: ElectricityScreenProps) {
  const [provider, setProvider] = useState('EKEDC');
  const [meterNumber, setMeterNumber] = useState('');
  const [meterType, setMeterType] = useState('prepaid');
  const [phone, setPhone] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [plans, setPlans] = useState<CatalogService[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<CatalogService | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { requestPin, pinModal, setPinLoading } = usePurchasePin(navigation);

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

  const resolveAmount = (): number | null => {
    if (selectedPlan) return selectedPlan.sellingPrice;
    const parsed = Number(customAmount.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return parsed;
  };

  const handlePurchase = async () => {
    const meter = meterNumber.trim();
    const phoneTrimmed = phone.trim();

    if (!meter) {
      toast.show('Enter meter number', 'error');
      return;
    }
    if (!phoneTrimmed || phoneTrimmed.length < 10) {
      toast.show('Enter a valid phone number', 'error');
      return;
    }

    const amount = resolveAmount();
    if (amount === null) {
      toast.show('Select an amount or enter a custom amount', 'error');
      return;
    }
    if (amount < MIN_AMOUNT) {
      toast.show(`Minimum amount is ₦${MIN_AMOUNT.toLocaleString()}`, 'error');
      return;
    }
    if (amount > MAX_AMOUNT) {
      toast.show(`Maximum amount is ₦${MAX_AMOUNT.toLocaleString()}`, 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setLoading(true);
    setPinLoading(true);
    const receiptBase = {
      serviceType: 'electricity',
      serviceLabel: 'Electricity bill',
      amount,
      provider,
      meterNumber: meter,
      phone: phoneTrimmed,
      planName: selectedPlan?.name ?? `₦${amount.toLocaleString()}`,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.electricity({
        serviceId: selectedPlan?.id,
        provider,
        meterNumber: meter,
        meterType,
        amount,
        phone: phoneTrimmed,
        transactionPin,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setMeterNumber('');
      setPhone('');
      setCustomAmount('');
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
      setPinLoading(false);
    }
  };

  const onSelectPlan = (plan: CatalogService) => {
    setSelectedPlan(plan);
    setCustomAmount('');
  };

  const onCustomAmountChange = (value: string) => {
    setCustomAmount(value.replace(/[^\d]/g, ''));
    setSelectedPlan(null);
  };

  const displayAmount = resolveAmount();

  return (
    <>
      <SafeView style={styles.container} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ScreenHeader title="Electricity bill" subtitle="Pay prepaid or postpaid power bills" />

          <Text style={styles.label}>Provider</Text>
          <View style={styles.chipRow}>
            {PROVIDERS.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setProvider(p)}
                style={[styles.chip, provider === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, provider === p && styles.chipTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Meter number"
            placeholder="Enter meter number"
            value={meterNumber}
            onChangeText={setMeterNumber}
            keyboardType="number-pad"
          />

          <Text style={styles.label}>Meter type</Text>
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
            label="Phone number"
            placeholder="08012345678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Amount</Text>
          {loadingPlans ? (
            <ActivityIndicator color={theme.colors.primary} style={{ marginBottom: 16 }} />
          ) : plans.length > 0 ? (
            <View style={styles.amountGrid}>
              {plans.map((plan) => {
                const active = selectedPlan?.id === plan.id;
                return (
                  <TouchableOpacity
                    key={plan.id}
                    onPress={() => onSelectPlan(plan)}
                    style={[styles.amountChip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      ₦{plan.sellingPrice.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Text style={styles.emptyPlans}>No preset amounts — enter a custom amount below.</Text>
          )}

          <Input
            label={plans.length > 0 ? 'Or enter custom amount (₦)' : 'Enter amount (₦)'}
            placeholder={`Min ₦${MIN_AMOUNT.toLocaleString()}`}
            value={customAmount}
            onChangeText={onCustomAmountChange}
            keyboardType="number-pad"
          />

          {displayAmount ? (
            <Text style={styles.confirmPrice}>
              You pay: ₦{displayAmount.toLocaleString()}
            </Text>
          ) : null}

          <Button title="Pay" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
        </ScrollView>
      </SafeView>
      {pinModal}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
  label: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
  meterTypeRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.lg },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.md },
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
  emptyPlans: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.md,
  },
  confirmPrice: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  buyBtn: { marginTop: theme.spacing.sm },
});
