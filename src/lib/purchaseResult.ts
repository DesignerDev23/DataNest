import type { PurchaseReceipt } from '../types/purchaseReceipt';
import { ROUTES } from '../constants/config';

export function formatReceiptAmount(amount: number, currency = 'NGN'): string {
  const symbol = currency === 'NGN' ? '₦' : currency;
  return `${symbol}${amount.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatReceiptDate(date = new Date()): string {
  return date.toLocaleString('en-NG', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function extractTransactionReference(resData: unknown): string | undefined {
  if (!resData || typeof resData !== 'object') return undefined;
  const outer = resData as Record<string, unknown>;
  const data =
    outer.data && typeof outer.data === 'object'
      ? (outer.data as Record<string, unknown>)
      : outer;

  const ref =
    data.reference ??
    data.internal_reference ??
    data.internalReference ??
    data.transactionId ??
    data.transaction_id ??
    data.id;

  if (ref == null || ref === '') return undefined;
  return String(ref);
}

export function getPurchaseErrorMessage(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return msg || 'Transaction failed. Please try again.';
}

export function buildReferenceFallback(prefix = 'INY'): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function showPurchaseResult(
  navigation: { navigate: (route: string, params: { receipt: PurchaseReceipt }) => void },
  receipt: PurchaseReceipt
): void {
  navigation.navigate(ROUTES.PURCHASE_RESULT, { receipt });
}

export function receiptRows(receipt: PurchaseReceipt): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [
    { label: 'Service', value: receipt.serviceLabel },
    { label: 'Amount', value: formatReceiptAmount(receipt.amount, receipt.currency) },
  ];

  if (receipt.network) rows.push({ label: 'Network', value: receipt.network });
  if (receipt.provider) rows.push({ label: 'Provider', value: receipt.provider });
  if (receipt.phone) rows.push({ label: 'Phone', value: receipt.phone });
  if (receipt.meterNumber) rows.push({ label: 'Meter', value: receipt.meterNumber });
  if (receipt.smartCardNumber) rows.push({ label: 'Smart card', value: receipt.smartCardNumber });
  if (receipt.planName) rows.push({ label: 'Plan', value: receipt.planName });
  if (receipt.quantity && receipt.quantity > 1) {
    rows.push({ label: 'Quantity', value: String(receipt.quantity) });
  }
  if (receipt.reference) rows.push({ label: 'Reference', value: receipt.reference });
  rows.push({ label: 'Date', value: receipt.date });

  return rows;
}
