import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { Icons } from '../../components/Icons';
import { NETWORKS } from '../../constants/config';
import type { Network } from '../../constants/config';

type DataPlan = {
  id?: string;
  code?: string;
  name?: string;
  amount?: number;
  validity?: string;
  data?: string;
  network?: string;
};

const MOCK_CHEAPEST: Record<string, { amount: number; name: string }> = {
  MTN: { amount: 1200, name: '1GB' },
  Airtel: { amount: 1150, name: '1GB' },
  Glo: { amount: 950, name: '1GB' },
  '9mobile': { amount: 1100, name: '1GB' },
};

function loadPlansForNetwork(net: string): DataPlan[] {
  const cheap = MOCK_CHEAPEST[net] || { amount: 1500, name: '1GB' };
  return [
    { id: '1', name: cheap.name, amount: cheap.amount, validity: '30 days', data: cheap.name },
    { id: '2', name: '2GB', amount: Math.round((cheap.amount || 1200) * 1.8), validity: '30 days', data: '2GB' },
    { id: '3', name: '5GB', amount: Math.round((cheap.amount || 1200) * 3.5), validity: '30 days', data: '5GB' },
    { id: '4', name: '10GB', amount: Math.round((cheap.amount || 1200) * 6), validity: '30 days', data: '10GB' },
  ];
}

export function GroupDataScreen() {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [phones, setPhones] = useState<string[]>(['', '']);
  const [network, setNetwork] = useState<Network>('MTN');
  const [plans, setPlans] = useState<DataPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const loadPlans = useCallback((net: string) => {
    setPlans(loadPlansForNetwork(net));
    setSelectedPlan(null);
  }, []);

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
  const cheapestAmount = MOCK_CHEAPEST[network]?.amount;

  const handlePurchase = async () => {
    if (validPhones.length === 0) {
      toast.show('Add at least one valid phone number', 'error');
      return;
    }
    if (!selectedPlan) {
      toast.show('Select a data plan', 'error');
      return;
    }
    setLoading(true);
    try {
      for (const phone of validPhones) {
        await api.vtu.data({
          network,
          phone: phone.trim(),
          planId: selectedPlan.id,
          planName: `${selectedPlan.name || selectedPlan.data || ''} Data`.trim() || 'Data',
          amount: selectedPlan.amount ?? 0,
        });
      }
      toast.show(`Data sent to ${validPhones.length} number(s)!`, 'success');
      setPhones(['', '']);
      setSelectedPlan(null);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Purchase failed';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Buy for friends"
          subtitle="Send the same data plan to multiple numbers"
        />

        {/* Network */}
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

        {/* Plan cards for selected network */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Select plan</Text>
          <Text style={styles.sectionSub}>Choose a plan for {network}</Text>
          <View style={styles.plansList}>
            {plans.map((plan) => {
              const isSelected =
                selectedPlan?.id === plan.id || selectedPlan?.name === plan.name;
              const isCheapestPlan = plan.amount === cheapestAmount;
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
        </View>

        {/* Recipient numbers */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Recipient numbers</Text>
          <Text style={styles.sectionSub}>Add one or more phone numbers to send the same plan</Text>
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
                <Icons.Close size={22} color={phones.length <= 1 ? theme.colors.border : theme.colors.error} />
              </TouchableOpacity>
            </View>
          ))}
          <Button
            title="+ Add number"
            variant="outline"
            size="sm"
            onPress={addPhone}
            style={styles.addBtn}
          />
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
    marginBottom: theme.spacing.xs,
  },
  sectionSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.sm,
  },
  networkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  netChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  netChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(18,183,106,0.12)',
  },
  netChipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
  },
  netChipTextActive: {
    color: theme.colors.primary,
  },
  plansList: {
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
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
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
  removeBtn: {
    marginLeft: theme.spacing.sm,
    padding: theme.spacing.sm,
  },
  addBtn: {
    marginTop: theme.spacing.xs,
  },
  buyBtn: {
    marginTop: theme.spacing.sm,
  },
  bottomPad: {
    height: theme.spacing.lg,
  },
});
