import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { ReceiptCard } from '../../components/ReceiptCard';
import { GoldGradient } from '../../components/GoldGradient';
import { theme } from '../../constants/theme';
import { Icons } from '../../components/Icons';
import { ROUTES } from '../../constants/config';
import { shareReceiptAsPng } from '../../lib/shareReceipt';
import { useToast } from '../../hooks';
import type { PurchaseReceipt } from '../../types/purchaseReceipt';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type PurchaseResultScreenProps = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<Record<string, { receipt: PurchaseReceipt }>, typeof ROUTES.PURCHASE_RESULT>;
};

export function PurchaseResultScreen({ navigation, route }: PurchaseResultScreenProps) {
  const receipt = route.params.receipt;
  const isSuccess = receipt.status === 'success';
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const receiptRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  React.useEffect(() => {
    if (isSuccess) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  }, [isSuccess]);

  const handleShare = async () => {
    setSharing(true);
    try {
      const shared = await shareReceiptAsPng(receiptRef, receipt);
      if (!shared) {
        toast.show('Sharing is not available on this device', 'error');
      }
    } catch {
      toast.show('Could not share receipt. Try again.', 'error');
    } finally {
      setSharing(false);
    }
  };

  const handleDone = () => {
    navigation.goBack();
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          {isSuccess ? (
            <GoldGradient style={styles.iconRing} variant="diagonal">
              <Icons.Checkmark size={52} color={theme.colors.black} />
            </GoldGradient>
          ) : (
            <View style={[styles.iconRing, styles.iconRingFailed]}>
              <Icons.Close size={44} color={theme.colors.error} />
            </View>
          )}
          <Text style={styles.heroTitle}>{isSuccess ? 'Payment successful' : 'Payment failed'}</Text>
          <Text style={styles.heroSub}>
            {isSuccess
              ? 'Your transaction was completed successfully.'
              : receipt.errorMessage || 'Something went wrong with this transaction.'}
          </Text>
        </View>

        <View ref={receiptRef} collapsable={false} style={styles.receiptWrap}>
          <ReceiptCard receipt={receipt} forCapture />
        </View>

        <View style={styles.actions}>
          {isSuccess ? (
            <Button
              title={sharing ? 'Preparing…' : 'Share receipt'}
              onPress={handleShare}
              loading={sharing}
              icon={sharing ? undefined : <Icons.Share size={18} color={theme.colors.black} />}
              style={styles.actionBtn}
            />
          ) : null}
          <Button
            title={isSuccess ? 'Done' : 'Try again'}
            variant={isSuccess ? 'outline' : 'primary'}
            onPress={handleDone}
            style={styles.actionBtn}
          />
          {isSuccess ? (
            <TouchableOpacity onPress={handleDone} style={styles.skipLink}>
              <Text style={styles.skipText}>Back to service</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>

      {sharing ? (
        <View style={styles.sharingOverlay}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.sharingText}>Generating receipt image…</Text>
        </View>
      ) : null}
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadows.gold,
  },
  iconRingFailed: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 107, 107, 0.35)',
  },
  heroTitle: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 22,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  heroSub: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  receiptWrap: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  actions: {
    gap: theme.spacing.sm,
  },
  actionBtn: {
    width: '100%',
  },
  skipLink: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  skipText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  sharingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  sharingText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
  },
});
