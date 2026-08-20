import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'datanest_access_token';
const REFRESH_TOKEN_KEY = 'datanest_refresh_token';
const ONBOARDING_DONE_KEY = 'datanest_onboarding_done';
const KYC_ONBOARDING_DONE_KEY = 'datanest_kyc_onboarding_done';
const EXPO_PUSH_TOKEN_KEY = 'datanest_expo_push_token';
const USER_KEY = 'datanest_user';
const HAS_TRANSACTION_PIN_KEY = 'datanest_has_transaction_pin';
const SCHEDULED_PURCHASES_KEY = 'datanest_scheduled_purchases';
const DATA_USAGE_KEY = 'datanest_data_usage';
const DATA_USAGE_ENTRIES_KEY = 'datanest_data_usage_entries';
const SEEN_NOTIFICATION_IDS_KEY = 'datanest_seen_notification_ids';

export const storage = {
  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  },
  async clearTokens(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
  async isOnboardingDone(): Promise<boolean> {
    const v = await SecureStore.getItemAsync(ONBOARDING_DONE_KEY);
    return v === 'true';
  },
  async setOnboardingDone(): Promise<void> {
    await SecureStore.setItemAsync(ONBOARDING_DONE_KEY, 'true');
  },
  async isKycOnboardingDone(): Promise<boolean> {
    const v = await SecureStore.getItemAsync(KYC_ONBOARDING_DONE_KEY);
    return v === 'true';
  },
  async setKycOnboardingDone(done: boolean): Promise<void> {
    if (done) {
      await SecureStore.setItemAsync(KYC_ONBOARDING_DONE_KEY, 'true');
    } else {
      await SecureStore.deleteItemAsync(KYC_ONBOARDING_DONE_KEY);
    }
  },
  async getExpoPushToken(): Promise<string | null> {
    return SecureStore.getItemAsync(EXPO_PUSH_TOKEN_KEY);
  },
  async setExpoPushToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(EXPO_PUSH_TOKEN_KEY, token);
  },
  async clearExpoPushToken(): Promise<void> {
    await SecureStore.deleteItemAsync(EXPO_PUSH_TOKEN_KEY);
  },
  async getUser(): Promise<string | null> {
    return SecureStore.getItemAsync(USER_KEY);
  },
  async setUser(userJson: string): Promise<void> {
    await SecureStore.setItemAsync(USER_KEY, userJson);
  },
  async getHasTransactionPin(): Promise<boolean | null> {
    const v = await SecureStore.getItemAsync(HAS_TRANSACTION_PIN_KEY);
    if (v === 'true') return true;
    if (v === 'false') return false;
    return null;
  },
  async setHasTransactionPin(hasPin: boolean): Promise<void> {
    await SecureStore.setItemAsync(HAS_TRANSACTION_PIN_KEY, hasPin ? 'true' : 'false');
  },
  async clearHasTransactionPin(): Promise<void> {
    await SecureStore.deleteItemAsync(HAS_TRANSACTION_PIN_KEY);
  },
  async clearUser(): Promise<void> {
    await SecureStore.deleteItemAsync(USER_KEY);
    await SecureStore.deleteItemAsync(HAS_TRANSACTION_PIN_KEY);
  },
  async getScheduledPurchases(): Promise<string> {
    return (await SecureStore.getItemAsync(SCHEDULED_PURCHASES_KEY)) || '[]';
  },
  async setScheduledPurchases(json: string): Promise<void> {
    await SecureStore.setItemAsync(SCHEDULED_PURCHASES_KEY, json);
  },
  async getDataUsage(): Promise<string> {
    return (await SecureStore.getItemAsync(DATA_USAGE_KEY)) || 'null';
  },
  async setDataUsage(json: string): Promise<void> {
    await SecureStore.setItemAsync(DATA_USAGE_KEY, json);
  },
  async getDataUsageEntries(): Promise<string> {
    return (await SecureStore.getItemAsync(DATA_USAGE_ENTRIES_KEY)) || '[]';
  },
  async setDataUsageEntries(json: string): Promise<void> {
    await SecureStore.setItemAsync(DATA_USAGE_ENTRIES_KEY, json);
  },
  async getSeenNotificationIds(): Promise<string | null> {
    return SecureStore.getItemAsync(SEEN_NOTIFICATION_IDS_KEY);
  },
  async setSeenNotificationIds(json: string): Promise<void> {
    await SecureStore.setItemAsync(SEEN_NOTIFICATION_IDS_KEY, json);
  },
};
