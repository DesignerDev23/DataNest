import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { Icons } from '../../components/Icons';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';

type ForgotPasswordScreenProps = {
  navigation: { goBack: () => void };
};

export function ForgotPasswordScreen({ navigation }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const toast = useToast();

  const handleSubmit = async () => {
    if (!email.trim()) {
      toast.show('Enter your email', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.auth.forgotPassword(email.trim());
      setSent(true);
      toast.show('Check your email for reset link', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Something went wrong';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a reset link to ${email}`}>
        <View style={styles.sentWrap}>
          <View style={styles.sentIcon}>
            <Icons.Mail size={48} color={theme.colors.primary} />
          </View>
          <Button title="Back to login" onPress={() => navigation.goBack()} />
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email and we'll send a secure reset link"
      onBack={() => navigation.goBack()}
    >
      <Input
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Button title="Send reset link" onPress={handleSubmit} loading={loading} style={styles.btn} />
      <Button title="Back to login" variant="ghost" onPress={() => navigation.goBack()} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  btn: { marginTop: theme.spacing.sm },
  sentWrap: { alignItems: 'center', paddingVertical: theme.spacing.lg },
  sentIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
});
