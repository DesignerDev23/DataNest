export const APP_NAME = 'Inyass Data';
export const APP_TAGLINE = 'Cheapest data & airtime hub';

/** WhatsApp support — 0712 015 0079 */
export const WHATSAPP_SUPPORT_NUMBER = '2347120150079';
export const WHATSAPP_SUPPORT_DISPLAY = '0712 015 0079';
export const WHATSAPP_SUPPORT_URL = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}`;

export const ASSETS = {
  icon: require('../../assets/Inyass Icon.png'),
  watermark: require('../../assets/reflica.jpeg'),
} as const;

export const API_BASE_URL = 'https://inyass-data.onrender.com/api/v1';

export const ROUTES = {
  SPLASH: 'Splash',
  ONBOARDING: 'Onboarding',
  KYC_ONBOARDING: 'KycOnboarding',
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  MAIN: 'Main',
  NOTIFICATIONS: 'Notifications',
  HOME: 'Home',
  SERVICES: 'Services',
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
  ESIM: 'Esim',
  FLIGHT_TICKET: 'FlightTicket',
  GIFT_CARD: 'GiftCard',
  COMING_SOON: 'ComingSoon',
  PURCHASE_RESULT: 'PurchaseResult',
  TRANSACTION_DETAIL: 'TransactionDetail',
  REFERRALS: 'Referrals',
  EDIT_PROFILE: 'EditProfile',
  CHANGE_PASSWORD: 'ChangePassword',
  DELETE_ACCOUNT: 'DeleteAccount',
  TRANSACTION_PIN: 'TransactionPin',
  DATA_SCHEDULER: 'DataScheduler',
  SCHEDULED_LIST: 'ScheduledList',
  DATA_USAGE_TRACKER: 'DataUsageTracker',
  GROUP_DATA: 'GroupData',
} as const;

export const NETWORKS = ['MTN', 'Airtel', 'Glo', '9mobile'] as const;
export type Network = (typeof NETWORKS)[number];
