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

const EXAM_TYPES = ['WAEC', 'NECO', 'NABTEB', 'JAMB'];

type ExamPinsScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function ExamPinsScreen({ navigation }: ExamPinsScreenProps) {
  const [examType, setExamType] = useState('WAEC');
  const [quantity, setQuantity] = useState('1');
  const [phone, setPhone] = useState('');
  const [plans, setPlans] = useState<CatalogService[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<CatalogService | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { requestPin, pinModal, setPinLoading } = usePurchasePin(navigation);

  const loadPlans = useCallback(async (type: string) => {
    setLoadingPlans(true);
    setSelectedPlan(null);
    try {
      const list = await fetchServices({ serviceType: 'exam', provider: type.toLowerCase() });
      setPlans(list.length ? list : await fetchServices({ serviceType: 'exam' }));
    } catch (err: unknown) {
      setPlans([]);
      toast.show(handleApiError(err, navigation, toast), 'error');
    } finally {
      setLoadingPlans(false);
    }
  }, [navigation, toast]);

  useFocusEffect(
    useCallback(() => {
      loadPlans(examType);
    }, [examType, loadPlans])
  );

  const handlePurchase = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select an exam pin product', 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setLoading(true);
    setPinLoading(true);
    const plan = selectedPlan;
    const qty = parseInt(quantity, 10) || 1;
    const receiptBase = {
      serviceType: 'exam',
      serviceLabel: 'Exam pins',
      amount: plan.sellingPrice * qty,
      phone: phone.trim(),
      provider: examType,
      planName: plan.name,
      quantity: qty,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.exam({
        serviceId: plan.id,
        examType,
        quantity: qty,
        phone: phone.trim(),
        transactionPin,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setPhone('');
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: 'Your exam pin(s) have been sent successfully.',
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
        <Text style={styles.title}>Exam pins</Text>
        <Text style={styles.label}>Exam type</Text>
        <View style={styles.chipRow}>
          {EXAM_TYPES.map((e) => (
            <TouchableOpacity
              key={e}
              onPress={() => setExamType(e)}
              style={[styles.chip, examType === e && styles.chipActive]}
            >
              <Text style={[styles.chipText, examType === e && styles.chipTextActive]}>{e}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Product</Text>
        {loadingPlans ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginBottom: 16 }} />
        ) : (
          <View style={styles.plansList}>
            {plans
              .filter((p) => !p.provider || p.provider.toLowerCase().includes(examType.toLowerCase()))
              .map((plan) => {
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
          label="Quantity"
          placeholder="1"
          value={quantity}
          onChangeText={(t) => setQuantity(t.replace(/\D/g, '') || '1')}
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
            Unit price: ₦{selectedPlan.sellingPrice.toLocaleString()}
          </Text>
        ) : null}

        <Button title="Buy pin(s)" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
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
  label: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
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
