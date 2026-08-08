import type { PurchaseReceipt } from '../types/purchaseReceipt';
import { formatReceiptDate } from './purchaseResult';
import { getTransactionLabel } from './transactions';

export type ApiTransaction = {
  id: string;
  transaction_type?: string;
  amount?: number;
  currency?: string;
  status?: string;
  created_at?: string;
  completed_at?: string | null;
  internal_reference?: string;
  external_reference?: string;
  description?: string;
  failure_reason?: string;
  error_message?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
};

function pickField(tx: ApiTransaction, ...keys: string[]): string | undefined {
  const sources = [tx, tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}];
  for (const source of sources) {
    for (const key of keys) {
      const value = (source as Record<string, unknown>)[key];
      if (value != null && value !== '') return String(value);
    }
  }
  return undefined;
}

function getServiceLabel(transactionType: string | undefined): string {
  return getTransactionLabel(transactionType);
}

function mapReceiptStatus(status: string | undefined): PurchaseReceipt['status'] {
  const s = (status || '').toLowerCase();
  if (s === 'completed' || s === 'success') return 'success';
  if (s === 'failed') return 'failed';
  return 'pending';
}

/** Service purchases only — wallet funding and referrals do not get receipts. */
export function isServicePurchaseTransaction(transactionType: string | undefined): boolean {
  const t = (transactionType || '').toLowerCase();
  if (t.includes('wallet') || t.includes('funding') || t.includes('referral')) return false;
  return (
    t.includes('data') ||
    t.includes('airtime') ||
    t.includes('electric') ||
    t.includes('cable') ||
    t.includes('exam') ||
    t.includes('vtu') ||
    t.includes('service')
  );
}

export function transactionToReceipt(tx: ApiTransaction): PurchaseReceipt | null {
  if (!isServicePurchaseTransaction(tx.transaction_type)) return null;

  const status = mapReceiptStatus(tx.status);
  const dateSource = tx.completed_at || tx.created_at;
  const date = dateSource ? formatReceiptDate(new Date(dateSource)) : formatReceiptDate();

  return {
    status,
    serviceType: tx.transaction_type || 'transaction',
    serviceLabel: getServiceLabel(tx.transaction_type),
    amount: Number(tx.amount ?? 0),
    currency: (tx.currency || 'NGN').toUpperCase(),
    phone: pickField(tx, 'phone', 'phone_number', 'phoneNumber', 'recipient'),
    network: pickField(tx, 'network'),
    provider: pickField(tx, 'provider', 'disco', 'bouquet'),
    planName: pickField(tx, 'plan_name', 'planName', 'plan', 'bouquet_name'),
    meterNumber: pickField(tx, 'meter_number', 'meterNumber', 'meter'),
    smartCardNumber: pickField(tx, 'smart_card_number', 'smartCardNumber', 'smartcard', 'iuc'),
    reference:
      tx.internal_reference ||
      tx.external_reference ||
      pickField(tx, 'reference', 'transaction_reference'),
    date,
    errorMessage:
      status === 'failed'
        ? tx.failure_reason || tx.error_message || pickField(tx, 'message', 'error')
        : undefined,
    message: tx.description || undefined,
  };
}
