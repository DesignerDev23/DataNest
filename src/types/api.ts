export type OnboardingSteps = {
  accountCreated?: boolean;
  walletCreated?: boolean;
  identityVerified?: boolean;
  kycVerified?: boolean;
  virtualAccountCreated?: boolean;
  walletFunded?: boolean;
};

export type VirtualAccount = {
  accountNumber: string;
  bankName: string;
  accountName: string;
};

export type OnboardingInfo = {
  completed?: boolean;
  isComplete?: boolean;
  nextStep?: string;
  virtualAccountCreated?: boolean;
  identityVerified?: boolean;
  kycVerified?: boolean;
  steps?: OnboardingSteps;
  kyc?: {
    status?: string;
    idType?: string;
    verifiedAt?: string;
  };
  virtualAccount?: VirtualAccount & {
    status?: string;
    bankCode?: string;
  };
};

export type AuthResponse = {
  user?: Record<string, unknown>;
  accessToken?: string;
  refreshToken?: string;
  token?: string;
  onboarding?: OnboardingInfo;
  isAdmin?: boolean;
  hasTransactionPin?: boolean;
};

export type RegisterPayload = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  referralCode?: string;
  dob?: string;
  nin?: string;
  bvn?: string;
  transactionPin?: string;
};

export type CatalogService = {
  id: string;
  name: string;
  sellingPrice: number;
  network?: string;
  dataSize?: string;
  validity?: string;
  provider?: string;
  planCode?: string;
  serviceType?: string;
};

export type ReferralProgram = {
  rewardAmount?: number;
  minPurchaseAmount?: number;
  enabled?: boolean;
};

export type AppNotification = {
  id: string;
  title?: string;
  body?: string;
  message?: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
  created_at?: string;
  data?: Record<string, unknown>;
};
