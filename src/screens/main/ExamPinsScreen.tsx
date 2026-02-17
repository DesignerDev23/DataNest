import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';

const EXAM_TYPES = ['WAEC', 'NECO', 'NABTEB', 'JAMB'];

export function ExamPinsScreen() {
  const [examType, setExamType] = useState('WAEC');
  const [quantity, setQuantity] = useState('1');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handlePurchase = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.vtu.exam({
        examType,
        quantity: parseInt(quantity, 10) || 1,
        phone: phone.trim(),
      });
      toast.show('Exam pin(s) sent!', 'success');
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
        <Button title="Buy pin(s)" onPress={handlePurchase} loading={loading} style={styles.buyBtn} />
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
