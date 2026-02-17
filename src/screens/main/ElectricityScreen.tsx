import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';

const PROVIDERS = ['EKEDC', 'IKEDC', 'KAEDCO', 'KEDCO', 'PHED', 'JED', 'AEDC'];

export function ElectricityScreen() {
  const [provider, setProvider] = useState('EKEDC');
  const [meterNumber, setMeterNumber] = useState('');
  const [meterType, setMeterType] = useState('prepaid');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handlePurchase = async () => {
    if (!meterNumber.trim()) {
      toast.show('Enter meter number', 'error');
      return;
    }
    const num = Number(amount.replace(/,/g, ''));
    if (!num || num < 100) {
      toast.show('Enter at least ₦100', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.vtu.electricity({
        provider,
        meterNumber: meterNumber.trim(),
        meterType,
        amount: num,
        phone: phone.trim() || undefined,
      });
      toast.show('Electricity payment successful!', 'success');
      setMeterNumber('');
      setAmount('');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Payment failed';
      toast.show(msg, 'error');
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
          label="Amount (₦)"
          placeholder="1000"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <Input
          label="Phone (optional)"
          placeholder="08012345678"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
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
    fontSize: 22,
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
