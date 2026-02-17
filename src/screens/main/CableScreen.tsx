import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';

const PROVIDERS = ['DSTV', 'GOTV', 'Startimes'];

export function CableScreen() {
  const [provider, setProvider] = useState('DSTV');
  const [smartCardNumber, setSmartCardNumber] = useState('');
  const [planCode, setPlanCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handlePurchase = async () => {
    if (!smartCardNumber.trim()) {
      toast.show('Enter smart card number', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.vtu.cable({
        provider,
        smartCardNumber: smartCardNumber.trim(),
        planCode: planCode.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      toast.show('Cable subscription successful!', 'success');
      setSmartCardNumber('');
      setPlanCode('');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Subscription failed';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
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
        <Input
          label="Smart card number"
          placeholder="Enter smart card / IUC number"
          value={smartCardNumber}
          onChangeText={setSmartCardNumber}
          keyboardType="number-pad"
        />
        <Input
          label="Plan code (optional)"
          placeholder="e.g. DSTV-PADI"
          value={planCode}
          onChangeText={setPlanCode}
        />
        <Input
          label="Phone (optional)"
          placeholder="08012345678"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Button title="Subscribe" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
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
  chipActive: { borderColor: theme.colors.primary, backgroundColor: '#E8F5E9' },
  chipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
  },
  chipTextActive: { color: theme.colors.primary },
  buyBtn: { marginTop: theme.spacing.sm },
});
