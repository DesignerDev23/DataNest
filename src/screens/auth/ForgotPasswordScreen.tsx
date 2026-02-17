import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeView } from '../../components/SafeView';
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
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Something went wrong';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <SafeView style={styles.container}>
        <View style={styles.sentWrap}>
          <View style={styles.sentIcon}>
            <Icons.Mail size={56} color={theme.colors.primary} />
          </View>
          <Text style={styles.sentTitle}>Check your email</Text>
          <Text style={styles.sentSub}>
            We sent a password reset link to {email}
          </Text>
          <Button title="Back to login" onPress={() => navigation.goBack()} style={styles.btn} />
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Forgot password?</Text>
            <Text style={styles.subtitle}>
              Enter your email and we'll send a reset link
            </Text>
          </View>
          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Button
            title="Send reset link"
            onPress={handleSubmit}
            loading={loading}
            style={styles.btn}
          />
          <Button
            title="Back to login"
            variant="ghost"
            onPress={() => navigation.goBack()}
            style={styles.btnGhost}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: theme.colors.background },
  keyboard: { flex: 1 },
  scroll: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xxl,
  },
  header: { marginBottom: theme.spacing.xl },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 28,
    color: theme.colors.text,
  },
  subtitle: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  btn: { marginTop: theme.spacing.md },
  btnGhost: { marginTop: theme.spacing.sm },
  sentWrap: {
    flex: 1,
    padding: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sentIcon: { marginBottom: theme.spacing.lg },
  sentTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  sentSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
});
