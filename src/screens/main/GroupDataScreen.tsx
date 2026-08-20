import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { usePurchasePin } from '../../hooks/usePurchasePin';
import { Icons } from '../../components/Icons';
import { NETWORKS, ROUTES } from '../../constants/config';
import type { Network } from '../../constants/config';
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

type GroupDataScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function GroupDataScreen({ navigation }: GroupDataScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [phones, setPhones] = useState<string[]>(['', '']);
  const [network, setNetwork] = useState<Network>('MTN');
  const [plans, setPlans] = useState<CatalogService[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<CatalogService | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { requestPin, pinModal, setPinLoading } = usePurchasePin(navigation);

  const loadPlans = useCallback(async (net: string) => {
    setLoadingPlans(true);
    setSelectedPlan(null);
    try {
      const list = await fetchServices({ serviceType: 'data', network: net.toLowerCase() });
      setPlans(list);
    } catch (err: unknown) {
      setPlans([]);
      toast.show(handleApiError(err, navigation, toast), 'error');
    } finally {
      setLoadingPlans(false);
    }
  }, [navigation, toast]);

  useEffect(() => {
    loadPlans(network);
  }, [network, loadPlans]);

  const addPhone = () => setPhones((p) => [...p, '']);
  const setPhoneAt = (index: number, value: string) => {
    setPhones((p) => {
      const next = [...p];
      next[index] = value;
      return next;
    });
  };
  const removePhone = (index: number) => {
    if (phones.length <= 1) return;
    setPhones((p) => p.filter((_, i) => i !== index));
  };

  const validPhones = phones.filter((p) => p.trim().length >= 10);
  const cheapestAmount = plans.length ? Math.min(...plans.map((p) => p.sellingPrice)) : 0;

  const handlePurchase = async () => {
    if (validPhones.length === 0) {
      toast.show('Add at least one valid phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select a data plan', 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setLoading(true);
    setPinLoading(true);
    const plan = selectedPlan;
    const totalAmount = plan.sellingPrice * validPhones.length;
    const receiptBase = {
      serviceType: 'data',
      serviceLabel: 'Group data purchase',
      amount: totalAmount,
      network,
      planName: plan.name,
      phone: validPhones.join(', '),
      quantity: validPhones.length,
      date: formatReceiptDate(),
    };

    try {
      let lastRes: unknown;
      for (const phone of validPhones) {
        lastRes = await api.vtu.data({
          serviceId: plan.id,
          network,
          phone: phone.trim(),
          planId: plan.id,
          planName: plan.name,
          transactionPin,
        });
      }
      const reference = extractTransactionReference(lastRes) ?? buildReferenceFallback();
      setPhones(['', '']);
      setSelectedPlan(null);
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: `Data sent to ${validPhones.length} number(s) successfully.`,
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
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Buy for friends"
          subtitle="Send the same data plan to multiple numbers"
        />

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Network</Text>
          <View style={styles.networkRow}>
            {NETWORKS.map((n) => (
              <TouchableOpacity
                key={n}
                onPress={() => setNetwork(n)}
                style={[styles.netChip, network === n && styles.netChipActive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.netChipText, network === n && styles.netChipTextActive]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Select plan</Text>
          {loadingPlans ? (
            <ActivityIndicator color={theme.colors.primary} style={{ padding: 16 }} />
          ) : (
            <View style={styles.plansList}>
              {plans.map((plan) => {
                const isSelected = selectedPlan?.id === plan.id;
                const isCheapestPlan = plan.sellingPrice === cheapestAmount;
                return (
                  <TouchableOpacity
                    key={plan.id}
                    onPress={() => setSelectedPlan(plan)}
                    activeOpacity={0.85}
                    style={[styles.planRow, isSelected && styles.planRowSelected]}
                  >
                    {isSelected ? <View style={styles.planRowAccent} /> : null}
                    <View style={styles.planRowIconWrap}>
                      <Icons.Cellular size={20} color={theme.colors.primary} />
                    </View>
                    <View style={styles.planRowBody}>
                      <View style={styles.planRowTitleRow}>
                        <Text style={styles.planRowName} numberOfLines={1}>
                          {plan.name}
                        </Text>
                        {isCheapestPlan && (
                          <View style={styles.planRowBest}>
                            <Icons.Flame size={10} color={theme.colors.white} />
                            <Text style={styles.planRowBestText}>Best</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <View style={styles.planRowRight}>
                      <Text style={styles.planRowAmount}>
                        ₦{Number(plan.sellingPrice).toLocaleString()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Recipient numbers</Text>
          {phones.map((p, i) => (
            <View key={i} style={styles.phoneRow}>
              <TextInput
                style={styles.phoneInput}
                placeholder="08012345678"
                placeholderTextColor={theme.colors.textMuted}
                value={p}
                onChangeText={(t) => setPhoneAt(i, t)}
                keyboardType="phone-pad"
              />
              <TouchableOpacity
                onPress={() => removePhone(i)}
                style={styles.removeBtn}
                disabled={phones.length <= 1}
              >
                <Icons.Close
                  size={22}
                  color={phones.length <= 1 ? theme.colors.border : theme.colors.error}
                />
              </TouchableOpacity>
            </View>
          ))}
          <Button title="+ Add number" variant="outline" size="sm" onPress={addPhone} style={styles.addBtn} />
        </View>

        <Button
          title={
            loading
              ? 'Processing...'
              : `Buy ${selectedPlan?.name || 'plan'} for ${validPhones.length} number(s)`
          }
          onPress={handlePurchase}
          loading={loading}
          disabled={validPhones.length === 0 || !selectedPlan}
          style={styles.buyBtn}
        />
        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeView>
    {pinModal}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingBottom: theme.spacing.xxl },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  sectionLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  networkRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  netChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  netChipActive: { borderColor: theme.colors.primary, backgroundColor: 'rgba(212, 175, 55,0.12)' },
  netChipText: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 14, color: theme.colors.text },
  netChipTextActive: { color: theme.colors.primary },
  plansList: { gap: theme.spacing.sm },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingLeft: theme.spacing.sm,
    position: 'relative',
    overflow: 'hidden',
  },
  planRowSelected: { borderColor: theme.colors.primary, backgroundColor: 'rgba(212, 175, 55,0.06)' },
  planRowAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: theme.colors.primary,
  },
  planRowIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(212, 175, 55,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  planRowBody: { flex: 1, minWidth: 0 },
  planRowTitleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  planRowName: { fontFamily: theme.typography.fontFamilySemiBold, fontSize: 15, color: theme.colors.text },
  planRowBest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
  },
  planRowBestText: { fontFamily: theme.typography.fontFamilyMedium, fontSize: 10, color: theme.colors.white },
  planRowRight: { alignItems: 'flex-end', marginLeft: theme.spacing.sm },
  planRowAmount: { fontFamily: theme.typography.fontFamilyBold, fontSize: 16, color: theme.colors.primary },
  phoneRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm },
  phoneInput: {
    flex: 1,
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
  },
  removeBtn: { marginLeft: theme.spacing.sm, padding: theme.spacing.sm },
  addBtn: { marginTop: theme.spacing.xs },
  buyBtn: { marginTop: theme.spacing.sm },
  bottomPad: { height: theme.spacing.lg },
});
