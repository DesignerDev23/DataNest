export const API_BASE_URL = 'https://nurain-data.onrender.com/api/v1';

export const ROUTES = {
  SPLASH: 'Splash',
  ONBOARDING: 'Onboarding',
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  MAIN: 'Main',
  HOME: 'Home',
  BUY_DATA: 'BuyData',
  WALLET: 'Wallet',
  TRANSACTIONS: 'Transactions',
  PROFILE: 'Profile',
  FUND_WALLET: 'FundWallet',
  WALLET_HISTORY: 'WalletHistory',
  DATA_PLANS: 'DataPlans',
  AIRTIME: 'Airtime',
  ELECTRICITY: 'Electricity',
  CABLE: 'Cable',
  EXAM_PINS: 'ExamPins',
  TRANSACTION_DETAIL: 'TransactionDetail',
  REFERRALS: 'Referrals',
  EDIT_PROFILE: 'EditProfile',
  CHANGE_PASSWORD: 'ChangePassword',
  DATA_SCHEDULER: 'DataScheduler',
  SCHEDULED_LIST: 'ScheduledList',
  DATA_USAGE_TRACKER: 'DataUsageTracker',
  GROUP_DATA: 'GroupData',
} as const;

export const NETWORKS = ['MTN', 'Airtel', 'Glo', '9mobile'] as const;
export type Network = (typeof NETWORKS)[number];
