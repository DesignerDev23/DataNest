import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { api } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';
import { WebView } from 'react-native-webview';
import { useWindowDimensions } from 'react-native';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';

type FundWalletScreenProps = {
  navigation: { goBack: () => void };
};

export function FundWalletScreen({ navigation }: FundWalletScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const { user } = useAuth();
  const toast = useToast();

  const quickAmounts = [1000, 2000, 5000, 10000, 20000];

  const handleFund = async () => {
    const num = Number(amount.replace(/,/g, ''));
    if (!num || num < 100) {
      toast.show('Enter at least ₦100', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.wallet.initializePaystack(num, user?.email as string);
      const data = res.data?.data ?? res.data;
      const url = data?.authorizationUrl ?? data?.authorization_url ?? data?.url;
      if (url) {
        setPaymentUrl(url);
      } else {
        toast.show('No payment link received', 'error');
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to initialize payment';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseWebView = () => {
    setPaymentUrl(null);
    toast.show('Refresh your balance to see the update', 'success');
    navigation.goBack();
  };

  const handleWebViewNavState = (navState: { url?: string }) => {
    const url = (navState?.url || '').toLowerCase();
    if (url.includes('success') || url.includes('callback') || url.includes('close')) {
      handleCloseWebView();
    }
  };

  if (paymentUrl) {
    return (
      <SafeView style={styles.container} edges={['top']}>
        <View style={[styles.webviewHeader, { paddingHorizontal: pad }]}>
          <Text style={styles.webviewTitle}>Complete payment</Text>
          <TouchableOpacity onPress={handleCloseWebView} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
        <WebView
          source={{ uri: paymentUrl }}
          style={styles.webview}
          onNavigationStateChange={handleWebViewNavState}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          )}
        />
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <View style={[styles.content, { paddingHorizontal: pad }]}>
        <ScreenHeader title="Fund wallet" subtitle="Pay with Paystack (card, bank, USSD)" />
        <Input
          label="Amount (₦)"
          placeholder="1000"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <View style={styles.quickWrap}>
          <Text style={styles.quickLabel}>Quick amount</Text>
          <View style={styles.quickRow}>
            {quickAmounts.map((a) => (
              <Button
                key={a}
                title={`₦${(a / 1000).toFixed(0)}k`}
                variant="outline"
                size="sm"
                onPress={() => setAmount(String(a))}
                style={styles.quickBtn}
              />
            ))}
          </View>
        </View>
        <Button
          title="Continue to Paystack"
          onPress={handleFund}
          loading={loading}
          style={styles.fundBtn}
        />
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { flex: 1, padding: theme.spacing.lg, paddingTop: 0 },
  quickWrap: { marginVertical: theme.spacing.md },
  quickLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickBtn: { marginRight: 0 },
  fundBtn: { marginTop: theme.spacing.lg },
  webviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  webviewTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
  closeBtn: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  closeBtnText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.primary,
  },
  webview: { flex: 1 },
  loadingWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
});
