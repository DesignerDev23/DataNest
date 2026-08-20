import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import { getApiErrorMessage } from '../../lib/apiErrors';

type DeleteAccountScreenProps = {
  navigation: { goBack: () => void };
};

export function DeleteAccountScreen({ navigation }: DeleteAccountScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const { logout } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const performDelete = async () => {
    setLoading(true);
    try {
      await api.auth.deleteAccount(password);
      toast.show('Your account has been deleted', 'success');
      setPassword('');
      await logout();
    } catch (err: unknown) {
      toast.show(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = () => {
    if (!password) {
      toast.show('Enter your password to confirm', 'error');
      return;
    }

    Alert.alert(
      'Delete account permanently?',
      'This will remove your account, wallet history, and all saved data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: performDelete },
      ]
    );
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title="Delete account"
          subtitle="Permanently remove your account and all associated data"
        />

        <View style={styles.warningCard}>
          <Text style={styles.warningTitle}>Before you continue</Text>
          <Text style={styles.warningText}>
            • Your wallet balance must be used or withdrawn{'\n'}
            • All transaction history will be lost{'\n'}
            • You will need to register again to use Inyass Data
          </Text>
        </View>

        <View style={styles.card}>
          <Input
            label="Confirm with your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter current password"
            autoComplete="password"
            editable={!loading}
          />
        </View>

        <Button
          title="Delete my account"
          onPress={confirmDelete}
          loading={loading}
          variant="outline"
          style={styles.deleteBtn}
          textStyle={styles.deleteBtnText}
        />

        <Button
          title="Cancel"
          variant="ghost"
          onPress={() => navigation.goBack()}
          disabled={loading}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xxl,
  },
  warningCard: {
    backgroundColor: 'rgba(255, 107, 107, 0.08)',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.25)',
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  warningTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.error,
    marginBottom: theme.spacing.sm,
  },
  warningText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  deleteBtn: {
    borderColor: theme.colors.error,
    marginBottom: theme.spacing.sm,
  },
  deleteBtnText: {
    color: theme.colors.error,
  },
});
