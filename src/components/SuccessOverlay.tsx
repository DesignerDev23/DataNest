import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { theme } from '../constants/theme';
import { Icons } from './Icons';

type SuccessOverlayProps = {
  visible: boolean;
  message?: string;
  onDone: () => void;
};

export function SuccessOverlay({
  visible,
  message = 'Success!',
  onDone,
}: SuccessOverlayProps) {
  useEffect(() => {
    if (visible) {
      const t = setTimeout(onDone, 2000);
      return () => clearTimeout(t);
    }
  }, [visible, onDone]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <View style={styles.checkWrap}>
            <Icons.Checkmark size={56} color={theme.colors.success} />
          </View>
          <Text style={styles.message}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
}

export default SuccessOverlay;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    alignItems: 'center',
    minWidth: 200,
    ...theme.shadows.lg,
  },
  checkWrap: { marginBottom: theme.spacing.sm },
  message: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
  },
});
