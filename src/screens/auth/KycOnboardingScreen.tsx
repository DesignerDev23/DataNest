import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import ScreenHeader from '../../components/ScreenHeader';
import { isKycGateComplete, parseOnboardingPayload } from '../../lib/onboarding';
import type { OnboardingInfo } from '../../types/api';

type IdType = 'nin' | 'bvn';

type KycOnboardingScreenProps = {
  onComplete: () => void;
};

export function KycOnboardingScreen({ onComplete }: KycOnboardingScreenProps) {
  const { user, refreshOnboardingStatus, completeKycOnboarding } = useAuth();
  const toast = useToast();

  const [status, setStatus] = useState<OnboardingInfo | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [polling, setPolling] = useState(false);

  const [idType, setIdType] = useState<IdType>('nin');
  const [idNumber, setIdNumber] = useState('');
  const [dob, setDob] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  useEffect(() => {
    const parts = (user?.name || '').trim().split(/\s+/);
    if (parts[0] && !firstName) setFirstName(parts[0]);
    if (parts.length > 1 && !lastName) setLastName(parts.slice(1).join(' '));
  }, [user?.name, firstName, lastName]);

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.auth.getOnboardingStatus();
      const data = parseOnboardingPayload(res.data);
      setStatus(data);
      if (isKycGateComplete(data)) {
        completeKycOnboarding();
        onComplete();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setLoadingStatus(false);
    }
  }, [completeKycOnboarding, onComplete]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const pollUntilReady = useCallback(async () => {
    setPolling(true);
    const maxAttempts = 20;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const done = await refreshOnboardingStatus();
      const res = await api.auth.getOnboardingStatus();
      const data = parseOnboardingPayload(res.data);
      setStatus(data);
      if (done || isKycGateComplete(data)) {
        completeKycOnboarding();
        toast.show('Account verified! Your virtual account is ready.', 'success');
        onComplete();
        setPolling(false);
        return;
      }
    }
    setPolling(false);
    toast.show('Verification in progress. You can continue — we will finish setup shortly.', 'success');
    completeKycOnboarding();
    onComplete();
  }, [completeKycOnboarding, onComplete, refreshOnboardingStatus, toast]);

  const handleSubmit = async () => {
    if (!idNumber.trim() || idNumber.trim().length < 10) {
      toast.show(`Enter a valid ${idType.toUpperCase()}`, 'error');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) {
      toast.show('Date of birth must be YYYY-MM-DD', 'error');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      toast.show('Enter your first and last name', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.auth.completeOnboarding({
        idNumber: idNumber.trim(),
        idType,
        dob: dob.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      toast.show('Identity submitted. Setting up your account…', 'success');
      await pollUntilReady();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Verification failed';
      toast.show(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus) {
    return (
      <SafeView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Checking account status…</Text>
        </View>
      </SafeView>
    );
  }

  if (isKycGateComplete(status)) {
    return null;
  }

  return (
    <SafeView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title="Verify your identity"
            subtitle="Required to create your funding account and comply with regulations"
          />

          <Text style={styles.note}>
            Provide your NIN or BVN and date of birth. We will create your dedicated bank account
            for wallet funding automatically.
          </Text>

          <Text style={styles.fieldLabel}>ID type</Text>
          <View style={styles.idTypeRow}>
            {(['nin', 'bvn'] as IdType[]).map((type) => (
              <TouchableOpacity
                key={type}
                onPress={() => setIdType(type)}
                style={[styles.idChip, idType === type && styles.idChipActive]}
              >
                <Text style={[styles.idChipText, idType === type && styles.idChipTextActive]}>
                  {type.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label={idType === 'nin' ? 'NIN' : 'BVN'}
            placeholder={idType === 'nin' ? '11-digit NIN' : '11-digit BVN'}
            value={idNumber}
            onChangeText={(t) => setIdNumber(t.replace(/\D/g, '').slice(0, 11))}
            keyboardType="number-pad"
          />
          <Input
            label="Date of birth"
            placeholder="1990-01-15"
            value={dob}
            onChangeText={setDob}
            autoCapitalize="none"
          />
          <Input
            label="First name"
            placeholder="John"
            value={firstName}
            onChangeText={setFirstName}
            autoComplete="given-name"
          />
          <Input
            label="Last name"
            placeholder="Doe"
            value={lastName}
            onChangeText={setLastName}
            autoComplete="family-name"
          />

          <Button
            title={polling ? 'Setting up account…' : submitting ? 'Submitting…' : 'Complete verification'}
            onPress={handleSubmit}
            loading={submitting || polling}
            style={styles.submitBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  flex: { flex: 1 },
  scroll: { padding: theme.spacing.lg, paddingTop: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md },
  loadingText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  note: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  fieldLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  idTypeRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  idChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
  },
  idChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55,0.08)',
  },
  idChipText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  idChipTextActive: { color: theme.colors.primary },
  submitBtn: { marginTop: theme.spacing.lg },
});
