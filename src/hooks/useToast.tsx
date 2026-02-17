import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { theme } from '../constants/theme';
import { Icons } from '../components/Icons';

type ToastType = 'success' | 'error' | 'info';

type ToastContextValue = {
  show: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<ToastType>('info');

  const show = useCallback((msg: string, t: ToastType = 'info') => {
    setMessage(msg);
    setType(t);
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      clearTimeout(timer);
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View
            style={[
              styles.toast,
              type === 'success' && styles.toastSuccess,
              type === 'error' && styles.toastError,
            ]}
          >
            <Text style={styles.text}>{message}</Text>
            <TouchableOpacity
              onPress={() => setVisible(false)}
              style={styles.dismiss}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icons.Close size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ToastContext.Provider>
  );
}

function useToastImpl() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export const useToast = useToastImpl;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  toast: {
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadows.lg,
  },
  toastSuccess: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success,
  },
  toastError: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.error,
  },
  text: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.text,
    flex: 1,
  },
  dismiss: { paddingLeft: 8 },
});
