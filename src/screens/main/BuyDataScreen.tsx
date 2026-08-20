import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { GoldGradient } from '../../components/GoldGradient';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { usePurchasePin } from '../../hooks/usePurchasePin';
import { Icons } from '../../components/Icons';
import { NETWORKS, ROUTES } from '../../constants/config';
import type { Network } from '../../constants/config';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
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

type BuyDataScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

export function BuyDataScreen({ navigation }: BuyDataScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [network, setNetwork] = useState<Network>('MTN');
  const [plans, setPlans] = useState<CatalogService[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [phone, setPhone] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<CatalogService | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const toast = useToast();
  const { requestPin, pinModal, setPinLoading } = usePurchasePin(navigation);

  const loadPlans = useCallback(
    async (net: string) => {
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
    },
    [navigation, toast]
  );

  useFocusEffect(
    useCallback(() => {
      loadPlans(network);
    }, [network, loadPlans])
  );

  const cheapestAmount = plans.length ? Math.min(...plans.map((p) => p.sellingPrice)) : 0;

  const handlePurchase = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select a data plan', 'error');
      return;
    }

    const transactionPin = await requestPin();
    if (!transactionPin) return;

    setPurchasing(true);
    setPinLoading(true);
    const plan = selectedPlan;
    const receiptBase = {
      serviceType: 'data',
      serviceLabel: 'Data purchase',
      amount: plan.sellingPrice,
      phone: phone.trim(),
      network,
      planName: plan.name,
      date: formatReceiptDate(),
    };

    try {
      const res = await api.vtu.data({
        serviceId: plan.id,
        network,
        phone: phone.trim(),
        planId: plan.id,
        planName: plan.name,
        transactionPin,
      });
      const reference = extractTransactionReference(res.data) ?? buildReferenceFallback();
      setSelectedPlan(null);
      setPhone('');
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'success',
        reference,
        message: 'Your data bundle has been delivered successfully.',
      });
    } catch (err: unknown) {
      showPurchaseResult(navigation, {
        ...receiptBase,
        status: 'failed',
        reference: buildReferenceFallback(),
        errorMessage: getPurchaseErrorMessage(err),
      });
    } finally {
      setPurchasing(false);
      setPinLoading(false);
    }
  };

  return (
    <>
    <SafeView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Buy Data" subtitle="Live catalog prices • All networks" />

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icons.Flame size={18} color={theme.colors.primary} />
            <Text style={styles.cardTitle}>Network</Text>
          </View>
          <View style={styles.networkChips}>
            {NETWORKS.map((net) => {
              const isActive = network === net;
              const isCheapest =
                plans.some((p) => p.network?.toLowerCase() === net.toLowerCase()) &&
                plans.find((p) => p.sellingPrice === cheapestAmount)?.network?.toLowerCase() === net.toLowerCase();
              return (
                <TouchableOpacity
                  key={net}
                  onPress={() => setNetwork(net)}
                  style={[styles.networkChip, isActive && styles.networkChipActive]}
                >
                  <Text style={[styles.networkChipText, isActive && styles.networkChipTextActive]}>{net}</Text>
                  {isCheapest && isActive ? (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestBadgeText}>Best</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Select plan</Text>
          {loadingPlans ? (
            <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
          ) : plans.length === 0 ? (
            <Text style={styles.emptyPlans}>
              No {network} plans available yet. Pull down to refresh or contact support on WhatsApp if admin recently added plans.
            </Text>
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
                    {isSelected ? <View style={styles.planAccent} /> : null}
                    <View style={styles.planIconWrap}>
                      <Icons.Cellular size={20} color={theme.colors.primary} />
                    </View>
                    <View style={styles.planBody}>
                      <View style={styles.planTitleRow}>
                        <Text style={styles.planName} numberOfLines={1}>{plan.name}</Text>
                        {isCheapestPlan ? (
                          <View style={styles.planBest}>
                            <Icons.Flame size={10} color={theme.colors.black} />
                            <Text style={styles.planBestText}>Best</Text>
                          </View>
                        ) : null}
                      </View>
                      {plan.validity ? <Text style={styles.planValidity}>{plan.validity}</Text> : null}
                    </View>
                    <View style={styles.planRight}>
                      <Text style={styles.planPrice}>₦{plan.sellingPrice.toLocaleString()}</Text>
                      {isSelected ? (
                        <View style={styles.planCheck}>
                          <Icons.Checkmark size={14} color={theme.colors.black} />
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Input
            label="Phone number"
            placeholder="08012345678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            containerStyle={styles.phoneInput}
          />

          {selectedPlan ? (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Order summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryPlan}>{selectedPlan.name}</Text>
                <Text style={styles.summaryPrice}>₦{selectedPlan.sellingPrice.toLocaleString()}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.secondaryActions}>
            <Button
              title="Schedule purchase"
              variant="outline"
              size="sm"
              onPress={() => navigation.navigate(ROUTES.DATA_SCHEDULER, { network, plan: selectedPlan, phone })}
              disabled={!selectedPlan}
              style={styles.secondaryBtn}
            />
            <Button
              title="Buy for friends"
              variant="ghost"
              size="sm"
              onPress={() => navigation.navigate(ROUTES.GROUP_DATA)}
            />
          </View>

          <TouchableOpacity
            onPress={handlePurchase}
            disabled={!selectedPlan || purchasing}
            activeOpacity={0.9}
            style={[styles.buyWrap, (!selectedPlan || purchasing) && styles.buyDisabled]}
          >
            <GoldGradient style={styles.buyBar}>
              <Text style={styles.buyText}>{purchasing ? 'Processing…' : 'Buy now'}</Text>
              {!purchasing ? <Icons.ArrowForward size={18} color={theme.colors.black} /> : null}
            </GoldGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeView>
    {pinModal}
  </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0 },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: theme.spacing.sm },
  cardTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.primary,
  },
  networkChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  networkChip: {
    flex: 1,
    minWidth: 72,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.backgroundElevated,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center',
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
  networkChipTextActive: { color: theme.colors.primaryLight },
  bestBadge: {
    marginTop: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: theme.borderRadius.sm,
  },
  bestBadgeText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 9,
    color: theme.colors.black,
  },
  loader: { paddingVertical: theme.spacing.lg },
  emptyPlans: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
    paddingVertical: theme.spacing.md,
  },
  plansList: { gap: theme.spacing.sm },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundElevated,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    paddingLeft: theme.spacing.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  planRowSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  planAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: theme.colors.primary,
  },
  planIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  planBody: { flex: 1, minWidth: 0 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  planName: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  planBest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
  },
  planBestText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 9,
    color: theme.colors.black,
  },
  planValidity: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  planRight: { alignItems: 'flex-end', marginLeft: theme.spacing.sm },
  planPrice: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 15,
    color: theme.colors.primaryLight,
  },
  planCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  phoneInput: { marginBottom: 0 },
  summaryBox: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: 'rgba(212, 175, 55, 0.06)',
  },
  summaryLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 11,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryPlan: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.text,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  summaryPrice: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 17,
    color: theme.colors.primaryLight,
  },
  secondaryActions: { marginTop: theme.spacing.md, gap: theme.spacing.xs },
  secondaryBtn: { marginBottom: 0 },
  buyWrap: {
    marginTop: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    ...theme.shadows.gold,
  },
  buyDisabled: { opacity: 0.45 },
  buyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.md,
  },
  buyText: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: theme.colors.black,
  },
});
