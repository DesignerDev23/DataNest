import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Card } from '../../components/Card';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import { NETWORKS } from '../../constants/config';

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000];

export function AirtimeScreen() {
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handlePurchase = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    const num = Number(amount.replace(/,/g, ''));
    if (!num || num < 50) {
      toast.show('Enter at least ₦50', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.vtu.airtime({ network, phone: phone.trim(), amount: num });
      toast.show('Airtime sent!', 'success');
      setAmount('');
      setPhone('');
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
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Buy Airtime</Text>
        <View style={styles.networkRow}>
          {NETWORKS.map((n) => (
            <Button
              key={n}
              title={n}
              variant={network === n ? 'primary' : 'outline'}
              size="sm"
              onPress={() => setNetwork(n)}
              style={styles.netBtn}
            />
          ))}
        </View>
        <Input
          label="Phone number"
          placeholder="08012345678"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Input
          label="Amount (₦)"
          placeholder="100"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <View style={styles.quickRow}>
          {QUICK_AMOUNTS.map((a) => (
            <Button
              key={a}
              title={`₦${a}`}
              variant="ghost"
              size="sm"
              onPress={() => setAmount(String(a))}
              style={styles.quickBtn}
            />
          ))}
        </View>
        <Button title="Buy airtime" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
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
  networkRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
  netBtn: {},
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.lg },
  quickBtn: {},
  buyBtn: { marginTop: theme.spacing.sm },
});
