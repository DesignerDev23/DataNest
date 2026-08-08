import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useToast } from '../../hooks';
import type { AppNotification } from '../../types/api';
import { APP_NAME, ROUTES } from '../../constants/config';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type NotificationsScreenProps = {
  navigation: NativeStackNavigationProp<any>;
};

function normalizeNotifications(raw: unknown): AppNotification[] {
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
      title: (n.title as string) || 'Notification',
      body: (n.body as string) || (n.message as string) || '',
      message: n.message as string | undefined,
      type: n.type as string | undefined,
      read: Boolean(n.read ?? n.isRead),
      isRead: Boolean(n.isRead ?? n.read),
      createdAt: (n.createdAt as string) || (n.created_at as string),
      created_at: n.created_at as string | undefined,
      data: n.data as Record<string, unknown> | undefined,
    };
  });
}

export function NotificationsScreen({ navigation }: NotificationsScreenProps) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const toast = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.notifications.list({ limit: 20, offset: 0, unreadOnly: false });
      const raw = (res.data as Record<string, unknown>)?.data ?? res.data;
      setItems(normalizeNotifications(raw));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const markRead = async (item: AppNotification) => {
    if (item.read || item.isRead) return;
    try {
      await api.notifications.markRead(item.id);
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));
      toast.show('All notifications marked as read', 'success');
    } catch {
      toast.show('Could not mark all as read', 'error');
    }
  };

  const openNotification = async (item: AppNotification) => {
    await markRead(item);
    const type = String(item.type ?? item.data?.type ?? '').toLowerCase();
    if (type === 'wallet') {
      navigation.navigate(ROUTES.FUND_WALLET);
    } else if (type === 'transaction') {
      const id = item.data?.transactionId ?? item.data?.id;
      if (id) navigation.navigate(ROUTES.TRANSACTION_DETAIL, { id: String(id) });
      else navigation.navigate('MainTabs', { screen: ROUTES.TRANSACTIONS });
    } else if (type === 'referral') {
      navigation.navigate(ROUTES.REFERRALS);
    }
  };

  const unreadCount = items.filter((n) => !n.read && !n.isRead).length;

  if (loading) {
    return (
      <SafeView style={styles.container}>
        <View style={{ paddingHorizontal: pad }}>
          <ScreenHeader title="Notifications" subtitle={`Alerts from ${APP_NAME}`} />
        </View>
        <View style={{ paddingHorizontal: pad, gap: 8 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height={72} />
          ))}
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <View style={{ paddingHorizontal: pad }}>
        <ScreenHeader title="Notifications" subtitle={`Alerts from ${APP_NAME}`} />
        {unreadCount > 0 ? (
          <Button
            title="Mark all as read"
            variant="ghost"
            size="sm"
            onPress={markAllRead}
            style={styles.markAllBtn}
          />
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingHorizontal: pad }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        }
        renderItem={({ item }) => {
          const unread = !item.read && !item.isRead;
          const dateStr = item.createdAt || item.created_at;
          return (
            <TouchableOpacity
              style={[styles.row, unread && styles.rowUnread]}
              onPress={() => openNotification(item)}
              activeOpacity={0.85}
            >
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.rowBodyText} numberOfLines={2}>
                  {item.body || item.message}
                </Text>
                {dateStr ? (
                  <Text style={styles.rowDate}>
                    {new Date(dateStr).toLocaleString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                ) : null}
              </View>
              {unread ? <View style={styles.unreadDot} /> : null}
            </TouchableOpacity>
          );
        }}
      />
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  markAllBtn: { alignSelf: 'flex-start', marginBottom: theme.spacing.sm },
  list: { paddingBottom: theme.spacing.xxl, gap: theme.spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  rowUnread: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(212, 175, 55,0.04)',
  },
  rowBody: { flex: 1 },
  rowTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: 4,
  },
  rowBodyText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  rowDate: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 6,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    marginLeft: theme.spacing.sm,
  },
  empty: { padding: theme.spacing.xl, alignItems: 'center' },
  emptyText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
});
