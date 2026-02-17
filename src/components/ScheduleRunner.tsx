import React, { useEffect, useRef } from 'react';
import { startScheduleRunner, stopScheduleRunner } from '../lib/scheduleRunner';
import { useToast } from '../hooks';

export function ScheduleRunner() {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    console.log('[ScheduleRunner] Component mounted, starting runner');
    startScheduleRunner((ok, message) => {
      toastRef.current.show(message, ok ? 'success' : 'error');
    });
    return () => {
      console.log('[ScheduleRunner] Component unmounting, stopping runner');
      stopScheduleRunner();
    };
  }, []);

  return null;
}
