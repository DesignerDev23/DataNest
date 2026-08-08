import { AppState, AppStateStatus } from 'react-native';
import { storage } from './storage';
import { api } from '../api/endpoints';

export type ScheduledItem = {
  id: string;
  network: string;
  planName: string;
  planAmount: number;
  planId?: string;
  serviceId: string;
  phone: string;
  day: string;
  time: string;
  lastRunAt?: string;
  lastAttemptedAt?: string;
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const COOLDOWN_MS = 55 * 1000;            // don't run again within 55 sec (so interval can run ~every minute)
const CHECK_INTERVAL_MS = 60 * 1000;      // re-check every minute so we trigger at scheduled time
const ATTEMPT_BACKOFF_MS = 15 * 60 * 1000; // after a failure, don't retry same item for 15 minutes

let lastCheckAt = 0;

function getTodayWeekday(): string {
  return WEEKDAYS[new Date().getDay()];
}

function getCurrentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function wasRunToday(lastRunAt?: string): boolean {
  if (!lastRunAt) return false;
  const run = new Date(lastRunAt);
  const today = new Date();
  return run.getFullYear() === today.getFullYear() &&
    run.getMonth() === today.getMonth() &&
    run.getDate() === today.getDate();
}

function wasAttemptedRecently(lastAttemptedAt?: string): boolean {
  if (!lastAttemptedAt) return false;
  const elapsed = Date.now() - new Date(lastAttemptedAt).getTime();
  return elapsed < ATTEMPT_BACKOFF_MS;
}

function isDue(item: ScheduledItem): boolean {
  const today = getTodayWeekday();
  if (item.day !== today) return false;
  if (wasRunToday(item.lastRunAt)) return false;
  if (wasAttemptedRecently(item.lastAttemptedAt)) return false;
  const now = getCurrentTimeHHMM();
  return item.time <= now;
}

export async function runDueSchedules(onResult?: (ok: boolean, message: string) => void): Promise<void> {
  const now = Date.now();
  if (now - lastCheckAt < COOLDOWN_MS) {
    console.log('[ScheduleRunner] Skipped (cooldown)');
    return;
  }
  lastCheckAt = now;

  const today = getTodayWeekday();
  const currentTime = getCurrentTimeHHMM();
  console.log('[ScheduleRunner] Check started', { today, currentTime });

  let raw: string;
  try {
    raw = await storage.getScheduledPurchases();
  } catch (e) {
    console.log('[ScheduleRunner] Failed to load schedules:', e);
    return;
  }
  let list: ScheduledItem[];
  try {
    list = JSON.parse(raw || '[]');
  } catch {
    list = [];
  }
  if (!Array.isArray(list)) {
    console.log('[ScheduleRunner] No valid list');
    return;
  }

  console.log('[ScheduleRunner] Loaded', list.length, 'schedule(s)');

  const due = list.filter(isDue);
  if (due.length === 0) {
    list.forEach((item, i) => {
      const dayOk = item.day === today;
      const timeOk = item.time <= currentTime;
      const runToday = wasRunToday(item.lastRunAt);
      const attemptedRecently = wasAttemptedRecently(item.lastAttemptedAt);
      const reason = !dayOk ? 'wrong day' : !timeOk ? 'time not reached' : runToday ? 'already run today' : attemptedRecently ? 'attempted recently (retry in 15 min)' : '?';
      console.log('[ScheduleRunner] Item', i, item.id, { day: item.day, time: item.time, reason, due: dayOk && timeOk && !runToday && !attemptedRecently });
    });
    return;
  }

  console.log('[ScheduleRunner] Running', due.length, 'due schedule(s)');

  for (const item of due) {
    const attemptedAt = new Date().toISOString();
    const payload = {
      serviceId: item.serviceId || item.planId || '',
      network: item.network,
      phone: item.phone,
      planId: item.planId || item.serviceId,
      planName: `${item.planName || ''} Data`.trim() || 'Data',
    };
    if (!payload.serviceId) {
      console.log('[ScheduleRunner] Skipping item without serviceId:', item.id);
      continue;
    }
    try {
      await api.vtu.data(payload);
      const updated = list.map((s) =>
        s.id === item.id ? { ...s, lastRunAt: attemptedAt, lastAttemptedAt: attemptedAt } : s
      );
      await storage.setScheduledPurchases(JSON.stringify(updated));
      list = updated;
      onResult?.(true, `Scheduled purchase sent: ${item.planName} to ${item.phone}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Purchase failed';
      console.log('[ScheduleRunner] Purchase failed:', msg, { item: item.id, payload, err });
      const updated = list.map((s) =>
        s.id === item.id ? { ...s, lastAttemptedAt: attemptedAt } : s
      );
      await storage.setScheduledPurchases(JSON.stringify(updated));
      list = updated;
      onResult?.(false, msg);
    }
  }
}

let appStateSubscription: { remove: () => void } | null = null;
let checkIntervalId: ReturnType<typeof setInterval> | null = null;

export function startScheduleRunner(onResult?: (ok: boolean, message: string) => void): void {
  console.log('[ScheduleRunner] Started');
  const check = () => runDueSchedules(onResult);

  check();

  const handleAppStateChange = (next: AppStateStatus) => {
    if (next === 'active') {
      console.log('[ScheduleRunner] App active, checking...');
      check();
    }
  };

  appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

  checkIntervalId = setInterval(() => {
    check();
  }, CHECK_INTERVAL_MS);
}

export function stopScheduleRunner(): void {
  appStateSubscription?.remove();
  appStateSubscription = null;
  if (checkIntervalId != null) {
    clearInterval(checkIntervalId);
    checkIntervalId = null;
  }
}
