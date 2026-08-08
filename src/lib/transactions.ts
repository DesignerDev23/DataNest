export type TxLike = {
  transaction_type?: string;
  type?: string;
  entry_type?: string;
  amount?: number;
  direction?: string;
  transaction_direction?: string;
  description?: string;
  [key: string]: unknown;
};

function typeKey(tx: TxLike): string {
  return String(
    tx.transaction_type ?? tx.type ?? tx.entry_type ?? tx.description ?? ''
  ).toLowerCase();
}

function directionKey(tx: TxLike): string {
  return String(tx.direction ?? tx.transaction_direction ?? '').toLowerCase();
}

/** Money coming into the user's wallet (credit). */
export function isTransactionCredit(tx: TxLike): boolean {
  const direction = directionKey(tx);
  if (direction === 'credit' || direction === 'in' || direction === 'incoming') return true;
  if (direction === 'debit' || direction === 'out' || direction === 'outgoing') return false;

  const t = typeKey(tx);

  if (t.includes('admin') && t.includes('credit')) return true;
  if (t.includes('admin') && t.includes('debit')) return false;
  if (t.includes('wallet') && t.includes('credit')) return true;
  if (t.includes('wallet') && t.includes('debit')) return false;
  if (t.endsWith('_credit') || t.includes('manual_credit')) return true;
  if (t.endsWith('_debit') || t.includes('manual_debit')) return false;

  if (
    t.includes('fund') ||
    t.includes('referral') ||
    t.includes('reward') ||
    t.includes('bonus') ||
    t.includes('cashback') ||
    t.includes('topup') ||
    t.includes('top_up') ||
    t.includes('deposit')
  ) {
    return true;
  }

  if (
    t.includes('data') ||
    t.includes('airtime') ||
    t.includes('electric') ||
    t.includes('cable') ||
    t.includes('exam') ||
    t.includes('vtu') ||
    t.includes('purchase') ||
    t.includes('payment') ||
    t.includes('withdraw') ||
    t.includes('transfer_out')
  ) {
    return false;
  }

  return Number(tx.amount ?? 0) >= 0;
}

export function getTransactionLabel(transactionType: string | undefined): string {
  const t = (transactionType || '').toLowerCase();
  if (t.includes('admin') && t.includes('credit')) return 'Admin wallet credit';
  if (t.includes('admin') && t.includes('debit')) return 'Admin wallet debit';
  if (t.includes('wallet') && t.includes('credit')) return 'Wallet credit';
  if (t.includes('wallet') && t.includes('debit')) return 'Wallet debit';
  if (t.includes('wallet') || t.includes('funding')) return 'Wallet funding';
  if (t.includes('data')) return 'Data purchase';
  if (t.includes('airtime')) return 'Airtime';
  if (t.includes('electric')) return 'Electricity';
  if (t.includes('cable')) return 'Cable';
  if (t.includes('exam')) return 'Exam pin';
  if (t.includes('referral')) return 'Referral reward';
  return (transactionType || 'Transaction').replace(/_/g, ' ');
}

export function getTransactionAmountParts(tx: TxLike): {
  isCredit: boolean;
  prefix: '+' | '−';
  amount: number;
} {
  const isCredit = isTransactionCredit(tx);
  return {
    isCredit,
    prefix: isCredit ? '+' : '−',
    amount: Math.abs(Number(tx.amount ?? 0)),
  };
}

export function getLedgerEntryLabel(entry: TxLike): string {
  const desc = entry.description || entry.type || entry.transaction_type;
  if (desc) return getTransactionLabel(String(desc));
  return isTransactionCredit(entry) ? 'Credit' : 'Debit';
}
