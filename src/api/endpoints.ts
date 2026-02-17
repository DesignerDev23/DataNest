import client from './client';

// React Native doesn't have crypto.getRandomValues; use a simple unique id for idempotency keys
function uniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      client.post('/auth/login', { email, password }),
    register: (data: { email: string; password: string; name?: string; phone?: string }) =>
      client.post('/auth/register', data),
    forgotPassword: (email: string) =>
      client.post('/auth/forgot-password', { email }),
    refresh: (refreshToken: string) =>
      client.post('/auth/refresh', { refreshToken }),
  },
  wallet: {
    getBalance: () => client.get('/wallet/balance'),
    getLedger: (params?: { page?: number; limit?: number }) =>
      client.get('/wallet/ledger', { params }),
    initializePaystack: (amount: number, email?: string) =>
      client.post('/payments/paystack/initialize', { amount, email }),
  },
  vtu: {
    data: (
      body: {
        network: string;
        phone: string;
        planId?: string;
        planName?: string;
        amount: number;
      },
      idempotencyKey?: string
    ) => {
      const payload = {
        network: body.network.toLowerCase(),
        phoneNumber: body.phone,
        planId: String(body.planId ?? ''),
        planName: body.planName ?? '',
        amount: body.amount,
      };
      return client.post('/vtu/data', payload, {
        headers: { 'Idempotency-Key': idempotencyKey || uniqueId() },
      });
    },
    airtime: (body: { network: string; phone: string; amount: number }, idempotencyKey?: string) =>
      client.post('/vtu/airtime', body, {
        headers: { 'Idempotency-Key': idempotencyKey || uniqueId() },
      }),
    electricity: (body: {
      provider: string;
      meterNumber: string;
      meterType?: string;
      amount?: number;
      phone?: string;
    }, idempotencyKey?: string) =>
      client.post('/vtu/electricity', body, {
        headers: { 'Idempotency-Key': idempotencyKey || uniqueId() },
      }),
    cable: (body: {
      provider: string;
      planCode?: string;
      smartCardNumber: string;
      phone?: string;
    }, idempotencyKey?: string) =>
      client.post('/vtu/cable', body, {
        headers: { 'Idempotency-Key': idempotencyKey || uniqueId() },
      }),
    exam: (body: {
      examType: string;
      quantity?: number;
      phone?: string;
    }, idempotencyKey?: string) =>
      client.post('/vtu/exam', body, {
        headers: { 'Idempotency-Key': idempotencyKey || uniqueId() },
      }),
  },
  transactions: {
    list: (params?: {
      type?: string;
      status?: string;
      page?: number;
      limit?: number;
      offset?: number;
      from_date?: string;
      to_date?: string;
      min_amount?: number;
      max_amount?: number;
    }) => client.get('/transactions', { params }),
    getById: (id: string) => client.get(`/transactions/${id}`),
  },
  referrals: {
    get: () => client.get('/referrals'),
  },
  profile: {
    get: () => client.get('/profile'),
    update: (data: Record<string, unknown>) => client.patch('/profile', data),
    changePassword: (currentPassword: string, newPassword: string) =>
      client.post('/profile/change-password', { currentPassword, newPassword }),
  },
};
