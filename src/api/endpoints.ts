import client from './client';
import type { RegisterPayload } from '../types/api';

function uniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function idempotencyHeaders(key?: string) {
  return { headers: { 'Idempotency-Key': key || uniqueId() } };
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      client.post('/auth/login', { email, password }),
    register: (data: RegisterPayload) => client.post('/auth/register', data),
    forgotPassword: (email: string) => client.post('/auth/forgot-password', { email }),
    refresh: (refreshToken: string) => client.post('/auth/refresh', { refreshToken }),
    getOnboardingStatus: () => client.get('/auth/onboarding/status'),
    completeOnboarding: (body: {
      idNumber: string;
      idType: 'nin' | 'bvn';
      dob: string;
      firstName: string;
      lastName: string;
    }) => client.post('/auth/onboarding/complete', body),
    setTransactionPin: (body: { transactionPin: string }) =>
      client.put('/auth/transaction-pin', body),
    updateTransactionPin: (body: {
      currentTransactionPin: string;
      transactionPin: string;
    }) => client.put('/auth/transaction-pin', body),
    getMe: () => client.get('/auth/me'),
    deleteAccount: (password: string) =>
      client.delete('/auth/account', { data: { password } }),
  },
  banking: {
    getVirtualAccount: () => client.get('/banking/virtual-account'),
    submitKycIdentity: (body: {
      idNumber: string;
      idType: 'nin' | 'bvn';
      dob: string;
    }) => client.post('/banking/kyc/identity', body),
  },
  wallet: {
    getBalance: () => client.get('/wallet/balance'),
    getLedger: (params?: { page?: number; limit?: number; offset?: number }) =>
      client.get('/wallet/ledger', { params }),
  },
  services: {
    list: (params: { serviceType: string; network?: string; provider?: string }) =>
      client.get('/services', { params }),
  },
  vtu: {
    data: (
      body: {
        serviceId: string;
        network: string;
        phone: string;
        planId?: string;
        planName?: string;
        transactionPin: string;
      },
      idempotencyKey?: string
    ) =>
      client.post(
        '/vtu/data',
        {
          serviceId: body.serviceId,
          network: body.network.toLowerCase(),
          phoneNumber: body.phone,
          planId: body.planId ?? body.serviceId,
          planName: body.planName ?? '',
          transactionPin: body.transactionPin,
        },
        idempotencyHeaders(idempotencyKey)
      ),
    airtime: (
      body: {
        network: string;
        phone: string;
        amount: number;
        transactionPin: string;
      },
      idempotencyKey?: string
    ) =>
      client.post(
        '/vtu/airtime',
        {
          network: body.network.toLowerCase(),
          phoneNumber: body.phone,
          amount: body.amount,
          transactionPin: body.transactionPin,
        },
        idempotencyHeaders(idempotencyKey)
      ),
    electricity: (
      body: {
        serviceId?: string;
        provider: string;
        meterNumber: string;
        meterType?: string;
        amount: number;
        phone: string;
        transactionPin: string;
      },
      idempotencyKey?: string
    ) =>
      client.post(
        '/vtu/electricity',
        {
          serviceId: body.serviceId,
          provider: body.provider,
          meterNumber: body.meterNumber,
          meterType: body.meterType,
          amount: body.amount,
          phoneNumber: body.phone,
          transactionPin: body.transactionPin,
        },
        idempotencyHeaders(idempotencyKey)
      ),
    cable: (
      body: {
        serviceId: string;
        provider: string;
        planCode?: string;
        smartCardNumber: string;
        phone: string;
        transactionPin: string;
      },
      idempotencyKey?: string
    ) =>
      client.post(
        '/vtu/cable',
        {
          serviceId: body.serviceId,
          provider: body.provider,
          planCode: body.planCode,
          smartCardNumber: body.smartCardNumber,
          phoneNumber: body.phone,
          transactionPin: body.transactionPin,
        },
        idempotencyHeaders(idempotencyKey)
      ),
    exam: (
      body: {
        serviceId: string;
        examType: string;
        quantity?: number;
        phone: string;
        transactionPin: string;
      },
      idempotencyKey?: string
    ) =>
      client.post(
        '/vtu/exam',
        {
          serviceId: body.serviceId,
          examType: body.examType,
          quantity: body.quantity,
          phoneNumber: body.phone,
          transactionPin: body.transactionPin,
        },
        idempotencyHeaders(idempotencyKey)
      ),
    orders: (params?: { limit?: number; offset?: number }) =>
      client.get('/vtu/orders', { params }),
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
    list: (params?: { limit?: number; offset?: number }) =>
      client.get('/referrals/list', { params }),
  },
  notifications: {
    list: (params?: { limit?: number; offset?: number; unreadOnly?: boolean }) =>
      client.get('/notifications', { params }),
    markRead: (id: string) => client.patch(`/notifications/${id}/read`),
    markAllRead: () => client.patch('/notifications/read-all'),
    registerDevice: (body: {
      token: string;
      platform: 'ios' | 'android';
      deviceName?: string | null;
    }) => client.post('/notifications/devices', body),
    unregisterDevice: (token: string) =>
      client.delete('/notifications/devices', { data: { token } }),
  },
  profile: {
    get: () => client.get('/profile'),
    update: (data: Record<string, unknown>) => client.patch('/profile', data),
    changePassword: (currentPassword: string, newPassword: string) =>
      client.post('/profile/change-password', { currentPassword, newPassword }),
  },
};

export { uniqueId as generateIdempotencyKey };
