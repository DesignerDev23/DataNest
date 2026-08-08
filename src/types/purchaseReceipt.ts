export type PurchaseReceipt = {
  status: 'success' | 'failed' | 'pending';
  serviceType: string;
  serviceLabel: string;
  amount: number;
  currency?: string;
  phone?: string;
  network?: string;
  provider?: string;
  planName?: string;
  meterNumber?: string;
  smartCardNumber?: string;
  quantity?: number;
  reference?: string;
  date: string;
  message?: string;
  errorMessage?: string;
};

export type PurchaseResultParams = {
  receipt: PurchaseReceipt;
};
