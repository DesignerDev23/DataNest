import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  TouchableOpacity,
  useWindowDimensions,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WHATSAPP_SUPPORT_DISPLAY, WHATSAPP_SUPPORT_URL } from '../constants/config';
import { theme } from '../constants/theme';

const BUTTON_SIZE = 56;

type FloatingWhatsAppButtonProps = {
  visible?: boolean;
};

export function FloatingWhatsAppButton({ visible = true }: FloatingWhatsAppButtonProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const dragStart = useRef({ x: 0, y: 0 });
  const moved = useRef(false);

  const [position, setPosition] = useState({
    x: width - BUTTON_SIZE - 16,
    y: height - BUTTON_SIZE - insets.bottom - 100,
  });

  const positionRef = useRef(position);
  positionRef.current = position;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
      onPanResponderGrant: () => {
        moved.current = false;
        dragStart.current = { ...positionRef.current };
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4) moved.current = true;
        setPosition({
          x: Math.min(Math.max(8, dragStart.current.x + g.dx), width - BUTTON_SIZE - 8),
          y: Math.min(
            Math.max(insets.top + 8, dragStart.current.y + g.dy),
            height - BUTTON_SIZE - insets.bottom - 8
          ),
        });
      },
      onPanResponderRelease: () => {
        if (!moved.current) {
          Linking.openURL(WHATSAPP_SUPPORT_URL).catch(() => {});
        }
      },
    })
  ).current;

  if (!visible) return null;

  return (
    <View
      {...panResponder.panHandlers}
      style={[styles.button, { left: position.x, top: position.y }]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => Linking.openURL(WHATSAPP_SUPPORT_URL).catch(() => {})}
        style={styles.inner}
      >
        <Ionicons name="logo-whatsapp" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

export function WhatsAppSupportRow({ onPress }: { onPress?: () => void }) {
  const open = () => {
    if (onPress) onPress();
    else Linking.openURL(WHATSAPP_SUPPORT_URL).catch(() => {});
  };

  return (
    <TouchableOpacity style={styles.row} onPress={open} activeOpacity={0.8}>
      <View style={styles.rowIcon}>
        <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>WhatsApp support</Text>
        <Text style={styles.rowSub}>{WHATSAPP_SUPPORT_DISPLAY}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    zIndex: 999,
    elevation: 12,
  },
  inner: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'rgba(37, 211, 102, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  rowBody: { flex: 1 },
  rowTitle: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 16,
    color: theme.colors.text,
  },
  rowSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
});
