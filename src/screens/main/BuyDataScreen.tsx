import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import SuccessOverlay from '../../components/SuccessOverlay';
import { theme } from '../../constants/theme';
import { getScreenPadding, TAB_BAR_PADDING_BOTTOM } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { Icons } from '../../components/Icons';
import { NETWORKS, ROUTES } from '../../constants/config';
import type { Network } from '../../constants/config';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type BuyDataScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

type DataPlan = {
  id?: string;
  code?: string;
  name?: string;
  amount?: number;
  validity?: string;
  data?: string;
  network?: string;
};

// Mock cheapest per network for UI - in production would come from API
const MOCK_CHEAPEST: Record<string, { amount: number; name: string }> = {
  MTN: { amount: 1200, name: '1GB' },
  Airtel: { amount: 1150, name: '1GB' },
  Glo: { amount: 950, name: '1GB' },
  '9mobile': { amount: 1100, name: '1GB' },
};

export function BuyDataScreen({ navigation }: BuyDataScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [network, setNetwork] = useState<Network>('MTN');
  const [plans, setPlans] = useState<DataPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [phone, setPhone] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const toast = useToast();

  const loadPlans = useCallback(async (net: string) => {
    setLoadingPlans(true);
    try {
      // Backend may expose GET /vtu/data/plans?network=X - use mock until then
      const cheap = MOCK_CHEAPEST[net] || { amount: 1500, name: '1GB' };
      setPlans([
        { id: '1', name: cheap.name, amount: cheap.amount, validity: '30 days', data: cheap.name },
        { id: '2', name: '2GB', amount: (cheap.amount || 1200) * 1.8, validity: '30 days', data: '2GB' },
        { id: '3', name: '5GB', amount: (cheap.amount || 1200) * 3.5, validity: '30 days', data: '5GB' },
      ]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  React.useEffect(() => {
    loadPlans(network);
  }, [network, loadPlans]);

  const cheapestNetwork = Object.entries(MOCK_CHEAPEST).sort(
    (a, b) => a[1].amount - b[1].amount
  )[0]?.[0];

  const handlePurchase = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select a data plan', 'error');
      return;
    }
    setPurchasing(true);
    try {
      await api.vtu.data({
        network,
        phone: phone.trim(),
        planId: selectedPlan.id,
        planName: `${selectedPlan.name || selectedPlan.data || ''} Data`.trim() || 'Data',
        amount: selectedPlan.amount ?? 0,
      });
      toast.show('Data purchased successfully!', 'success');
      setSelectedPlan(null);
      setPhone('');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Purchase failed';
      toast.show(msg, 'error');
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <SafeView style={styles.container}>
      <SuccessOverlay
        visible={showSuccess}
        message="Data purchased!"
        onDone={() => {
          setShowSuccess(false);
          toast.show('Data purchased successfully!', 'success');
        }}
      />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingHorizontal: pad, paddingBottom: TAB_BAR_PADDING_BOTTOM }]} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Buy Data" subtitle="Best prices • All networks" />

        {/* Cheapest network today */}
        <View style={styles.cheapestWrap}>
          <View style={styles.cheapestLabelRow}>
          <Icons.Flame size={18} color={theme.colors.primary} />
          <Text style={styles.cheapestLabel}>Cheapest network today</Text>
        </View>
          <View style={[styles.networkChips, { paddingHorizontal: 0 }]}>
            {NETWORKS.map((net) => {
              const isCheapest = net === cheapestNetwork;
              return (
                <TouchableOpacity
                  key={net}
                  onPress={() => setNetwork(net)}
                  style={[
                    styles.networkChip,
                    network === net && styles.networkChipActive,
                    isCheapest && network === net && styles.networkChipBest,
                  ]}
                >
                  <Text
                    style={[
                      styles.networkChipText,
                      network === net && styles.networkChipTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {net}
                  </Text>
                  {isCheapest && (
                    <View style={styles.bestBadge}>
                      <Icons.Flame size={10} color={theme.colors.primaryDark} />
                      <Text style={styles.bestBadgeText}>Best</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Data plans */}
        <Text style={styles.sectionTitle}>Select plan</Text>
        {loadingPlans ? (
          <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
        ) : (
          <View style={styles.plansList}>
            {plans.map((plan) => {
              const isSelected = selectedPlan?.id === plan.id || selectedPlan?.name === plan.name;
              const isCheapestPlan =
                plan.amount === (MOCK_CHEAPEST[network]?.amount ?? 0);
              return (
                <TouchableOpacity
                  key={plan.id || plan.name}
                  onPress={() => setSelectedPlan(plan)}
                  activeOpacity={0.85}
                  style={[
                    styles.planRow,
                    isSelected && styles.planRowSelected,
                  ]}
                >
                  {isSelected ? <View style={styles.planRowAccent} /> : null}
                  <View style={styles.planRowIconWrap}>
                    <Icons.Cellular size={20} color={theme.colors.primary} />
                  </View>
                  <View style={styles.planRowBody}>
                    <View style={styles.planRowTitleRow}>
                      <Text style={styles.planRowName} numberOfLines={1}>
                        {plan.name || plan.data}
                      </Text>
                      {isCheapestPlan && (
                        <View style={styles.planRowBest}>
                          <Icons.Flame size={10} color={theme.colors.white} />
                          <Text style={styles.planRowBestText}>Best</Text>
                        </View>
                      )}
                    </View>
                    {plan.validity ? (
                      <Text style={styles.planRowValidity}>{plan.validity}</Text>
                    ) : null}
                  </View>
                  <View style={styles.planRowRight}>
                    <Text style={styles.planRowAmount}>
                      ₦{Number(plan.amount ?? 0).toLocaleString()}
                    </Text>
                    {isSelected ? (
                      <View style={styles.planRowCheck}>
                        <Icons.Checkmark size={16} color={theme.colors.white} />
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Input
          label="Phone number"
          placeholder="08012345678"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          containerStyle={styles.phoneInput}
        />

        <Button
          title="Schedule this purchase"
          variant="outline"
          size="sm"
          onPress={() => navigation.navigate(ROUTES.DATA_SCHEDULER, { network, plan: selectedPlan, phone })}
          style={styles.scheduleBtn}
        />
        <Button
          title="Buy for friends (multiple numbers)"
          variant="ghost"
          size="sm"
          onPress={() => navigation.navigate(ROUTES.GROUP_DATA)}
          style={styles.groupBtn}
        />

        <Button
          title={purchasing ? 'Processing...' : 'Buy now'}
          onPress={handlePurchase}
          loading={purchasing}
          disabled={!selectedPlan}
          style={styles.buyBtn}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0 },
  cheapestWrap: { marginBottom: theme.spacing.lg },
  cheapestLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing.sm,
  },
  cheapestLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  networkChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  networkChip: {
    flex: 1,
    minWidth: 72,
    maxWidth: 120,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  networkChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: '#E8F5E9',
  },
  networkChipBest: {
    borderColor: theme.colors.primary,
    backgroundColor: '#C8E6C9',
  },
  networkChipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
  },
  networkChipTextActive: { color: theme.colors.primaryDark },
  bestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  bestBadgeText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 9,
    color: theme.colors.primaryDark,
  },
  sectionTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  loader: { padding: theme.spacing.xl },
  plansList: {
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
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
  planRowSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(18,183,106,0.06)',
  },
  planRowAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: theme.borderRadius.lg,
    borderBottomLeftRadius: theme.borderRadius.lg,
  },
  planRowIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(18,183,106,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.xs,
    marginRight: theme.spacing.sm,
  },
  planRowBody: {
    flex: 1,
    minWidth: 0,
  },
  planRowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  planRowName: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  planRowBest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
  },
  planRowBestText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 10,
    color: theme.colors.white,
  },
  planRowValidity: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  planRowRight: {
    alignItems: 'flex-end',
    marginLeft: theme.spacing.sm,
  },
  planRowAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: theme.colors.primary,
  },
  planRowCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  phoneInput: { marginBottom: theme.spacing.sm },
  scheduleBtn: { marginBottom: theme.spacing.xs },
  groupBtn: { marginBottom: theme.spacing.md },
  buyBtn: {},
});
