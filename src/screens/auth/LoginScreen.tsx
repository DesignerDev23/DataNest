import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import { ROUTES } from '../../constants/config';

type LoginScreenProps = {
  navigation: { navigate: (name: string) => void };
};

export function LoginScreen({ navigation }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const toast = useToast();

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      toast.show('Please enter email and password', 'error');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      toast.show('Welcome back!', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Login failed';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access the cheapest data & airtime"
      footer={
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate(ROUTES.REGISTER)}>
            <Text style={styles.link}>Create one</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <Input
        label="Email address"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input
        label="Password"
        placeholder="••••••••"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
      />
      <TouchableOpacity
        onPress={() => navigation.navigate(ROUTES.FORGOT_PASSWORD)}
        style={styles.forgotWrap}
      >
        <Text style={styles.forgot}>Forgot password?</Text>
      </TouchableOpacity>
      <Button title="Sign in" onPress={handleLogin} loading={loading} style={styles.actionBtn} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  actionBtn: { marginTop: theme.spacing.sm },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: theme.spacing.md, marginTop: -4 },
  forgot: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.primary,
  },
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
