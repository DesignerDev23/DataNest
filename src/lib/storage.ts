import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'datanest_access_token';
const REFRESH_TOKEN_KEY = 'datanest_refresh_token';
const ONBOARDING_DONE_KEY = 'datanest_onboarding_done';
const USER_KEY = 'datanest_user';
const SCHEDULED_PURCHASES_KEY = 'datanest_scheduled_purchases';
const DATA_USAGE_KEY = 'datanest_data_usage';
const DATA_USAGE_ENTRIES_KEY = 'datanest_data_usage_entries';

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
  async getUser(): Promise<string | null> {
    return SecureStore.getItemAsync(USER_KEY);
  },
  async setUser(userJson: string): Promise<void> {
    await SecureStore.setItemAsync(USER_KEY, userJson);
  },
  async clearUser(): Promise<void> {
    await SecureStore.deleteItemAsync(USER_KEY);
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
};
