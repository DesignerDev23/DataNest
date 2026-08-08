import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { api } from '../api/endpoints';
import { storage } from './storage';
import { ROUTES } from '../constants/config';
import { navigationRef } from '../navigation/navigationRef';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch {
  // Expo Go reload can throw if the native module is mid-teardown
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Inyass Data',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#D4AF37',
      sound: 'default',
    });
  } catch {
    // channel setup is best-effort
  }
}

void ensureAndroidChannel();

function getExpoProjectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    (Constants as { easConfig?: { projectId?: string } }).easConfig?.projectId
  );
}

/** True when running in Expo Go — remote push banners are not supported (SDK 53+). */
export function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

let pushRegistrationPromise: Promise<string | null> | null = null;

export async function registerPushWithBackend(): Promise<string | null> {
  if (!Device.isDevice) return null;

  if (pushRegistrationPromise) {
    return pushRegistrationPromise;
  }

  pushRegistrationPromise = (async () => {
    try {
      await ensureAndroidChannel();

      const { status: existing } = await Notifications.getPermissionsAsync();
      let finalStatus = existing;
      if (existing !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') return null;

      const storedToken = await storage.getExpoPushToken();
      const projectId = getExpoProjectId();
      const tokenResult = projectId
        ? await Notifications.getExpoPushTokenAsync({ projectId })
        : await Notifications.getExpoPushTokenAsync();
      const token = tokenResult.data;

      if (storedToken === token) {
        return token;
      }

      await api.notifications.registerDevice({
        token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        deviceName: Device.modelName,
      });
      await storage.setExpoPushToken(token);
      return token;
    } catch {
      return null;
    } finally {
      pushRegistrationPromise = null;
    }
  })();

  return pushRegistrationPromise;
}

export async function unregisterPushFromBackend(): Promise<void> {
  const token = await storage.getExpoPushToken();
  if (!token) return;
  try {
    await api.notifications.unregisterDevice(token);
  } catch {
    // ignore — token may already be removed server-side
  }
  await storage.clearExpoPushToken();
}

export function navigateFromPushData(data: Record<string, unknown> | undefined): void {
  if (!data || !navigationRef.isReady()) return;

  const type = String(data.type ?? '').toLowerCase();
  switch (type) {
    case 'wallet':
      navigationRef.navigate(ROUTES.MAIN, {
        screen: 'MainTabs',
        params: { screen: ROUTES.WALLET },
      });
      break;
    case 'transaction': {
      const id = data.transactionId ?? data.id;
      if (id) {
        navigationRef.navigate(ROUTES.MAIN, {
          screen: ROUTES.TRANSACTION_DETAIL,
          params: { id: String(id) },
        });
      } else {
        navigationRef.navigate(ROUTES.MAIN, {
          screen: 'MainTabs',
          params: { screen: ROUTES.TRANSACTIONS },
        });
      }
      break;
    }
    case 'referral':
      navigationRef.navigate(ROUTES.MAIN, { screen: ROUTES.REFERRALS });
      break;
    default:
      navigationRef.navigate(ROUTES.MAIN, { screen: ROUTES.NOTIFICATIONS });
      break;
  }
}

export function setupPushNotificationListeners(
  onForegroundReceived?: (notification: Notifications.Notification) => void
): () => void {
  try {
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      onForegroundReceived?.(notification);
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      navigateFromPushData(data);
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  } catch {
    return () => {};
  }
}
