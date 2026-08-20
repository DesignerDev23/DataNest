import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { PasswordStrengthIndicator, isPasswordValid } from '../../components/PasswordStrengthIndicator';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import { ROUTES } from '../../constants/config';
import { isKycGateComplete } from '../../lib/onboarding';
import { getApiErrorMessage } from '../../lib/apiErrors';
import type { RegisterPayload } from '../../types/api';

type RegisterScreenProps = {
  navigation: { navigate: (name: string) => void };
  route?: { params?: { referralCode?: string } };
};

type IdType = 'nin' | 'bvn';

const TOTAL_STEPS = 3;

export function RegisterScreen({ navigation, route }: RegisterScreenProps) {
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [transactionPin, setTransactionPin] = useState('');
  const [referralCode, setReferralCode] = useState(route?.params?.referralCode ?? '');
  const [idType, setIdType] = useState<IdType>('nin');
  const [idNumber, setIdNumber] = useState('');
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const toast = useToast();

  const goNextFromProfile = () => {
    if (!firstName.trim() || !lastName.trim()) {
      toast.show('Enter your first and last name', 'error');
      return;
    }
    setStep(2);
  };

  const goNextFromAccount = () => {
    if (!email.trim() || !password) {
      toast.show('Email and password are required', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.show('Enter a valid email address', 'error');
      return;
    }
    if (password.length < 8) {
      toast.show('Password must be at least 8 characters', 'error');
      return;
    }
    if (!isPasswordValid(password)) {
      toast.show('Password must include upper, lower case and a number', 'error');
      return;
    }
    if (transactionPin && transactionPin.length !== 4) {
      toast.show('Transaction PIN must be exactly 4 digits', 'error');
      return;
    }
    setStep(3);
  };

  const submitRegistration = async (skipIdentity = false) => {
    if (!skipIdentity && idNumber.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) {
      toast.show('Date of birth must be YYYY-MM-DD when providing NIN/BVN', 'error');
      return;
    }

    const payload: RegisterPayload = {
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim() || undefined,
      referralCode: referralCode.trim() || undefined,
    };

    if (!skipIdentity && idNumber.trim()) {
      payload.dob = dob.trim();
      if (idType === 'nin') {
        if (idNumber.trim().length !== 11) {
          toast.show('NIN must be 11 digits', 'error');
          return;
        }
        payload.nin = idNumber.trim();
      } else {
        if (idNumber.trim().length !== 11) {
          toast.show('BVN must be 11 digits', 'error');
          return;
        }
        payload.bvn = idNumber.trim();
      }
    }

    if (transactionPin.length === 4) {
      payload.transactionPin = transactionPin;
    }

    setLoading(true);
    try {
      const onboarding = await register(payload);
      toast.show(
        isKycGateComplete(onboarding) ? 'Account created!' : 'Account created — verify identity next',
        'success'
      );
    } catch (err: unknown) {
      toast.show(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = ['Your profile', 'Account details', 'Verify identity'];
  const stepSubtitles = [
    'Tell us a little about yourself',
    'Set up your login credentials',
    'Optional — skip and verify later in the app',
  ];

  return (
    <AuthLayout
      title={stepTitles[step - 1]}
      subtitle={stepSubtitles[step - 1]}
      step={step}
      totalSteps={TOTAL_STEPS}
      onBack={step > 1 ? () => setStep(step - 1) : undefined}
      footer={
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate(ROUTES.LOGIN)}>
            <Text style={styles.link}>Sign in</Text>
          </TouchableOpacity>
        </View>
      }
    >
      {step === 1 && (
        <>
          <Input label="First name" placeholder="John" value={firstName} onChangeText={setFirstName} autoComplete="given-name" />
          <Input label="Last name" placeholder="Doe" value={lastName} onChangeText={setLastName} autoComplete="family-name" />
          <Input label="Phone (optional)" placeholder="08012345678" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Button title="Continue" onPress={goNextFromProfile} style={styles.actionBtn} />
        </>
      )}

      {step === 2 && (
        <>
          <Input label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Input label="Password" placeholder="Min. 8 characters" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password-new" />
          <PasswordStrengthIndicator password={password} />
          <Input
            label="Transaction PIN (optional)"
            placeholder="4-digit PIN for purchases"
            value={transactionPin}
            onChangeText={(t) => setTransactionPin(t.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
          />
          <Input label="Referral code (optional)" placeholder="Friend's code" value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" />
          <Button title="Continue" onPress={goNextFromAccount} style={styles.actionBtn} />
        </>
      )}

      {step === 3 && (
        <>
          <Text style={styles.identityHint}>
            Adding NIN or BVN now unlocks your funding account faster.
          </Text>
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
            label={`${idType.toUpperCase()} (optional)`}
            placeholder={idType === 'nin' ? '11-digit NIN' : '11-digit BVN'}
            value={idNumber}
            onChangeText={(t) => setIdNumber(t.replace(/\D/g, '').slice(0, 11))}
            keyboardType="number-pad"
          />
          <Input label="Date of birth" placeholder="1990-01-15" value={dob} onChangeText={setDob} autoCapitalize="none" />
          <Button title="Create account" onPress={() => submitRegistration(false)} loading={loading} style={styles.actionBtn} />
          <Button title="Skip for now" variant="ghost" onPress={() => submitRegistration(true)} loading={loading} />
        </>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  actionBtn: { marginTop: theme.spacing.sm },
  identityHint: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  idTypeRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  idChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundElevated,
  },
  idChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
  },
  idChipText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  idChipTextActive: { color: theme.colors.primary },
  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  link: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primaryLight,
  },
});
