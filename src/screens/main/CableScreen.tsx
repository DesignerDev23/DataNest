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

const PROVIDERS = ['DSTV', 'GOTV', 'Startimes'];

type CableScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function CableScreen({ navigation }: CableScreenProps) {
  const [provider, setProvider] = useState('DSTV');
  const [smartCardNumber, setSmartCardNumber] = useState('');
  const [phone, setPhone] = useState('');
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
        serviceType: 'cable',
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
    const card = smartCardNumber.trim();
    const phoneTrimmed = phone.trim();

    if (!card) {
      toast.show('Enter smart card number', 'error');
      return;
    }
    if (!phoneTrimmed || phoneTrimmed.length < 10) {
      toast.show('Enter a valid phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select a subscription plan', 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setLoading(true);
    setPinLoading(true);
    const plan = selectedPlan;
    const receiptBase = {
      serviceType: 'cable',
      serviceLabel: 'Cable TV',
      amount: plan.sellingPrice,
      provider,
      smartCardNumber: card,
      phone: phoneTrimmed,
      planName: plan.name,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.cable({
        serviceId: plan.id,
        provider,
        smartCardNumber: card,
        planCode: plan.planCode,
        phone: phoneTrimmed,
        transactionPin,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setSmartCardNumber('');
      setSelectedPlan(null);
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: 'Your cable subscription was renewed successfully.',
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
        <Text style={styles.title}>Cable TV</Text>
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

        <Text style={styles.sectionLabel}>Select plan</Text>
        {loadingPlans ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginBottom: 16 }} />
        ) : (
          <View style={styles.plansList}>
            {plans.map((plan) => {
              const active = selectedPlan?.id === plan.id;
              return (
                <TouchableOpacity
                  key={plan.id}
                  onPress={() => setSelectedPlan(plan)}
                  style={[styles.planRow, active && styles.planRowActive]}
                >
                  <Text style={styles.planName}>{plan.name}</Text>
                  <Text style={styles.planPrice}>₦{plan.sellingPrice.toLocaleString()}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Input
          label="Smart card number"
          placeholder="Enter smart card / IUC number"
          value={smartCardNumber}
          onChangeText={setSmartCardNumber}
          keyboardType="number-pad"
        />
        <Input
          label="Phone number"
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

        <Button title="Subscribe" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
      </ScrollView>
    </SafeView>
    {pinModal}
    </>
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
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
  sectionLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  plansList: { gap: 8, marginBottom: theme.spacing.lg },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  planRowActive: { borderColor: theme.colors.primary, backgroundColor: 'rgba(212, 175, 55, 0.12)' },
  planName: { fontFamily: theme.typography.fontFamilySemiBold, fontSize: 14, color: theme.colors.text },
  planPrice: { fontFamily: theme.typography.fontFamilyBold, fontSize: 14, color: theme.colors.primary },
  confirmPrice: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  buyBtn: { marginTop: theme.spacing.sm },
});
