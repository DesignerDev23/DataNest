import { useCallback, useRef, useState } from 'react';
import { TransactionPinModal } from '../components/TransactionPinModal';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../constants/config';
import { storage } from '../lib/storage';
import { userHasTransactionPin } from '../lib/transactionPin';

type NavigationLike = {
  navigate: (name: string) => void;
};

export { userHasTransactionPin } from '../lib/transactionPin';

export function usePurchasePin(navigation: NavigationLike) {
  const { user, refreshUser } = useAuth();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const resolver = useRef<((pin: string | null) => void) | null>(null);

  const hasTransactionPin = userHasTransactionPin(user as Record<string, unknown>);

  const requestPin = useCallback(async (): Promise<string | null> => {
    let pinIsSet = userHasTransactionPin(user as Record<string, unknown>);

    if (!pinIsSet) {
      const stored = await storage.getHasTransactionPin();
      pinIsSet = stored === true;
    }

    if (!pinIsSet) {
      pinIsSet = await refreshUser();
    }

    if (!pinIsSet) {
      navigation.navigate(ROUTES.TRANSACTION_PIN);
      return null;
    }

    return new Promise((resolve) => {
      resolver.current = resolve;
      setVisible(true);
    });
  }, [user, refreshUser, navigation]);

  const handleConfirm = useCallback((pin: string) => {
    setVisible(false);
    resolver.current?.(pin);
    resolver.current = null;
  }, []);

  const handleCancel = useCallback(() => {
    setVisible(false);
    resolver.current?.(null);
    resolver.current = null;
  }, []);

  const pinModal = (
    <TransactionPinModal
      visible={visible}
      loading={loading}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return {
    hasTransactionPin,
    requestPin,
    pinModal,
    setPinLoading: setLoading,
  };
}
