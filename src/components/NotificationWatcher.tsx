import React, { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks';
import { api } from '../api/endpoints';
import { storage } from '../lib/storage';
import { setupPushNotificationListeners } from '../lib/pushNotifications';

const SEEN_IDS_KEY = 'datanest_seen_notification_ids';
const POLL_MS = 30_000;

type NotificationPayload = {
  id: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

function extractNotifications(raw: unknown): NotificationPayload[] {
  const payload = raw as Record<string, unknown> | unknown[] | null;
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as Record<string, unknown>)?.notifications)
      ? ((payload as Record<string, unknown>).notifications as unknown[])
      : Array.isArray((payload as Record<string, unknown>)?.items)
        ? ((payload as Record<string, unknown>).items as unknown[])
        : [];

  return list.map((item) => {
    const n = item as Record<string, unknown>;
    return {
      id: String(n.id),
      title: String(n.title ?? 'Inyass Data'),
      body: String(n.body ?? n.message ?? ''),
      data: n.data as Record<string, unknown> | undefined,
    };
  });
}

async function getSeenIds(): Promise<Set<string>> {
  try {
    const raw = await storage.getSeenNotificationIds();
    const parsed = JSON.parse(raw || '[]') as string[];
    return new Set(parsed);
  } catch {
    return new Set();
  }
}

async function saveSeenIds(ids: Set<string>): Promise<void> {
  const trimmed = [...ids].slice(-50);
  await storage.setSeenNotificationIds(JSON.stringify(trimmed));
}

async function presentLocalAlert(notification: NotificationPayload): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: notification.title,
        body: notification.body,
        data: notification.data ?? {},
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // local alerts may fail in some Expo Go builds
  }
}

export function NotificationWatcher() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  toastRef.current = toast;

  const alertNotification = useCallback(async (notification: NotificationPayload) => {
    const message = notification.body || notification.title;
    toastRef.current.show(message, 'info');
    await presentLocalAlert(notification);
  }, []);

  const pollNotifications = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const res = await api.notifications.list({ unreadOnly: true, limit: 10, offset: 0 });
      const raw = (res.data as Record<string, unknown>)?.data ?? res.data;
      const items = extractNotifications(raw);

      if (!initializedRef.current) {
        items.forEach((n) => seenIdsRef.current.add(n.id));
        initializedRef.current = true;
        await saveSeenIds(seenIdsRef.current);
        return;
      }

      for (const item of items) {
        if (seenIdsRef.current.has(item.id)) continue;
        seenIdsRef.current.add(item.id);
        await alertNotification(item);
      }

      await saveSeenIds(seenIdsRef.current);
    } catch {
      // ignore polling errors
    }
  }, [alertNotification, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      initializedRef.current = false;
      seenIdsRef.current = new Set();
      return;
    }

    let cancelled = false;

    (async () => {
      seenIdsRef.current = await getSeenIds();
      if (!cancelled) await pollNotifications();
    })();

    const pollTimer = setInterval(pollNotifications, POLL_MS);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') pollNotifications();
    });

    const cleanupPush = setupPushNotificationListeners((notification) => {
      const content = notification.request.content;
      const id = notification.request.identifier;
      if (seenIdsRef.current.has(id)) return;
      seenIdsRef.current.add(id);
      saveSeenIds(seenIdsRef.current);
      const message = content.body || content.title || 'New notification';
      toastRef.current.show(message, 'info');
    });

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
      appStateSub.remove();
      cleanupPush();
    };
  }, [isAuthenticated, pollNotifications]);

  return null;
}
