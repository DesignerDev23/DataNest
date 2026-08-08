import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GoldGradient } from './GoldGradient';
import { BrandLogo } from './BrandLogo';
import { theme } from '../constants/theme';
import { APP_NAME } from '../constants/config';
import type { PurchaseReceipt } from '../types/purchaseReceipt';
import { formatReceiptAmount, receiptRows } from '../lib/purchaseResult';

/** Compact share size — small like mobile banking receipts, not full-screen width. */
export const RECEIPT_CAPTURE_WIDTH = 280;

type ReceiptCardProps = {
  receipt: PurchaseReceipt;
  forCapture?: boolean;
};

export function ReceiptCard({ receipt, forCapture = false }: ReceiptCardProps) {
  const isSuccess = receipt.status === 'success';
  const isPending = receipt.status === 'pending';
  const detailRows = receiptRows(receipt).filter((row) => row.label !== 'Amount');

  const statusLabel = isSuccess
    ? 'Payment Successful'
    : isPending
      ? 'Payment Pending'
      : 'Payment Failed';

  return (
    <View
      style={[styles.card, forCapture && styles.cardCapture]}
      collapsable={false}
    >
      <GoldGradient style={styles.headerBand} variant="horizontal">
        <BrandLogo size={22} />
        <View style={styles.headerText}>
          <Text style={styles.brandName}>{APP_NAME}</Text>
          <Text style={styles.brandTag}>Official receipt</Text>
        </View>
      </GoldGradient>

      <View style={styles.body}>
        <View
          style={[
            styles.statusPill,
            isSuccess ? styles.statusSuccess : isPending ? styles.statusPending : styles.statusFailed,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              isSuccess ? styles.statusTextSuccess : isPending ? styles.statusTextPending : styles.statusTextFailed,
            ]}
          >
            {statusLabel}
          </Text>
        </View>

        <Text style={styles.amount}>{formatReceiptAmount(receipt.amount, receipt.currency)}</Text>
        <Text style={styles.serviceLabel}>{receipt.serviceLabel}</Text>

        <View style={styles.divider} />

        {detailRows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue} numberOfLines={2}>
              {row.value}
            </Text>
          </View>
        ))}

        {!isSuccess && receipt.errorMessage ? (
          <Text style={styles.errorText} numberOfLines={3}>
            {receipt.errorMessage}
          </Text>
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={styles.footerAccent} />
        <Text style={styles.footerText}>Secured by {APP_NAME}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: RECEIPT_CAPTURE_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#0A0A0A',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    overflow: 'hidden',
    ...theme.shadows.md,
  },
  cardCapture: {
    width: RECEIPT_CAPTURE_WIDTH,
  },
  headerBand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerText: { flex: 1 },
  brandName: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 11,
    color: theme.colors.black,
  },
  brandTag: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 8,
    color: 'rgba(0,0,0,0.6)',
    marginTop: 1,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  statusPill: {
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    marginBottom: 8,
  },
  statusSuccess: {
    backgroundColor: 'rgba(74, 222, 128, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.3)',
  },
  statusPending: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  statusFailed: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  statusText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 8,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  statusTextSuccess: { color: theme.colors.success },
  statusTextPending: { color: theme.colors.primaryLight },
  statusTextFailed: { color: theme.colors.error },
  amount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 20,
    color: theme.colors.primaryLight,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  serviceLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 10,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.borderGold,
    opacity: 0.5,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 5,
  },
  rowLabel: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 9,
    color: theme.colors.textMuted,
    flex: 0.85,
  },
  rowValue: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 9,
    color: theme.colors.text,
    flex: 1.15,
    textAlign: 'right',
  },
  errorText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 9,
    color: theme.colors.error,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 13,
  },
  footer: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
  },
  footerAccent: {
    width: 32,
    height: 2,
    borderRadius: 1,
    backgroundColor: theme.colors.primary,
    marginBottom: 6,
    opacity: 0.85,
  },
  footerText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 8,
    color: theme.colors.textMuted,
    letterSpacing: 0.3,
  },
});
