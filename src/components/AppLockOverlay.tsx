import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from './BrandLogo';
import { Input } from './Input';
import { Button } from './Button';
import { theme } from '../constants/theme';
import { APP_NAME } from '../constants/config';
import { useAppLock } from '../context/AppLockContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks';
import { Icons } from './Icons';

export function AppLockOverlay() {
  const { isLocked, verifyAndUnlock } = useAppLock();
  const { user, logout } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLocked) setPassword('');
  }, [isLocked]);

  const handleUnlock = async () => {
    if (!password) {
      toast.show('Enter your password to continue', 'error');
      return;
    }

    setLoading(true);
    try {
      await verifyAndUnlock(password);
      setPassword('');
    } catch (err: unknown) {
      toast.show(err instanceof Error ? err.message : 'Incorrect password', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await logout();
    } finally {
      setLoading(false);
    }
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'there';

  return (
    <Modal visible={isLocked} animationType="fade" transparent={false} onRequestClose={() => {}}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.content}>
            <View style={styles.hero}>
              <BrandLogo size={72} showGlow />
              <Text style={styles.appName}>{APP_NAME}</Text>
              <View style={styles.lockBadge}>
                <Icons.LockClosed size={18} color={theme.colors.primary} />
                <Text style={styles.lockBadgeText}>App locked</Text>
              </View>
              <Text style={styles.greeting}>Welcome back, {displayName}</Text>
              <Text style={styles.subtitle}>
                Enter your account password to continue. This keeps your wallet and purchases safe
                if someone else picks up your phone.
              </Text>
            </View>

            <View style={styles.form}>
              <Input
                label="Password"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
                autoFocus
                editable={!loading}
                onSubmitEditing={handleUnlock}
                returnKeyType="go"
              />

              <Button
                title="Unlock"
                onPress={handleUnlock}
                loading={loading}
                style={styles.unlockBtn}
              />

              <TouchableOpacity onPress={handleSignOut} disabled={loading} style={styles.signOutWrap}>
                <Text style={styles.signOutText}>Sign out instead</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  appName: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
  },
  lockBadgeText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.primary,
  },
  greeting: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
    marginTop: theme.spacing.lg,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: theme.spacing.sm,
    maxWidth: 320,
  },
  form: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  unlockBtn: {
    marginTop: theme.spacing.sm,
  },
  signOutWrap: {
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  signOutText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
});
