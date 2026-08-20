import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import ScreenHeader from '../../components/ScreenHeader';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import { getApiErrorMessage } from '../../lib/apiErrors';
import { storage } from '../../lib/storage';
import { isPinAlreadySetError, userHasTransactionPin } from '../../lib/transactionPin';
import { useFocusEffect } from '@react-navigation/native';

type TransactionPinScreenProps = {
  navigation: { goBack: () => void };
};

export function TransactionPinScreen({ navigation }: TransactionPinScreenProps) {
  const { user, refreshUser, setUser } = useAuth();
  const toast = useToast();
  const hasPinFromUser = userHasTransactionPin(user as Record<string, unknown>);
  const [pinExistsOnServer, setPinExistsOnServer] = useState(false);
  const hasPin = hasPinFromUser || pinExistsOnServer;
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);

  const onlyDigits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

  useFocusEffect(
    useCallback(() => {
      refreshUser().then((pinIsSet) => {
        if (pinIsSet) setPinExistsOnServer(true);
      });
    }, [refreshUser])
  );

  const markPinAsSet = () => {
    setPinExistsOnServer(true);
    if (user) {
      setUser({ ...user, hasTransactionPin: true });
    } else {
      storage.setHasTransactionPin(true);
    }
  };

  const submit = async () => {
    if (newPin.length !== 4 || confirmPin.length !== 4) {
      toast.show('PIN must be exactly 4 digits', 'error');
      return;
    }
    if (newPin !== confirmPin) {
      toast.show('PINs do not match', 'error');
      return;
    }
    if (hasPin && currentPin.length !== 4) {
      toast.show('Enter your current PIN', 'error');
      return;
    }

    setLoading(true);
    try {
      if (hasPin) {
        await api.auth.updateTransactionPin({
          currentTransactionPin: currentPin,
          transactionPin: newPin,
        });
        toast.show('Transaction PIN updated', 'success');
      } else {
        await api.auth.setTransactionPin({ transactionPin: newPin });
        toast.show('Transaction PIN set successfully', 'success');
      }

      if (user) {
        setUser({ ...user, hasTransactionPin: true });
      } else {
        await storage.setHasTransactionPin(true);
      }
      await refreshUser();
      navigation.goBack();
    } catch (err: unknown) {
      const message = getApiErrorMessage(err);
      if (!hasPin && isPinAlreadySetError(message)) {
        markPinAsSet();
        toast.show('You already have a PIN — enter your current PIN to change it', 'error');
        return;
      }
      toast.show(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <ScreenHeader
          title={hasPin ? 'Change transaction PIN' : 'Set transaction PIN'}
          subtitle={
            hasPin
              ? 'Update your 4-digit purchase PIN'
              : 'Required before you can buy data, airtime, and other services'
          }
        />

        {hasPin ? (
          <Input
            label="Current PIN"
            placeholder="••••"
            value={currentPin}
            onChangeText={(t) => setCurrentPin(onlyDigits(t))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
          />
        ) : null}

        <Input
          label={hasPin ? 'New PIN' : '4-digit PIN'}
          placeholder="••••"
          value={newPin}
          onChangeText={(t) => setNewPin(onlyDigits(t))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
        />
        <Input
          label="Confirm PIN"
          placeholder="••••"
          value={confirmPin}
          onChangeText={(t) => setConfirmPin(onlyDigits(t))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
        />

        <Text style={styles.hint}>
          Your PIN is required for every VTU purchase. Keep it private and do not share it with anyone.
        </Text>

        <Button
          title={hasPin ? 'Update PIN' : 'Save PIN'}
          onPress={submit}
          loading={loading}
          style={styles.submitBtn}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl },
  hint: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
    marginBottom: theme.spacing.lg,
  },
  submitBtn: { marginTop: theme.spacing.sm },
});
