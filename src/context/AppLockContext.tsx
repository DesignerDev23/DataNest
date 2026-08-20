import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuth } from './AuthContext';
import { api } from '../api/endpoints';
import { storage } from '../lib/storage';
import { getApiErrorMessage } from '../lib/apiErrors';
import { notifyFreshSession, setAppLockFreshSessionHandler } from '../lib/appLockBridge';
import type { AuthResponse } from '../types/api';

type AppLockContextValue = {
  isLocked: boolean;
  verifyAndUnlock: (password: string) => Promise<void>;
};

const AppLockContext = createContext<AppLockContextValue | null>(null);

function parseLoginTokens(resData: unknown): { token: string; refreshToken?: string } {
  const outer = resData as Record<string, unknown>;
  const data = (
    outer?.accessToken || outer?.token
      ? outer
      : outer?.data && typeof outer.data === 'object'
        ? (outer.data as Record<string, unknown>)
        : outer
  ) as AuthResponse;
  const token = data?.accessToken || data?.token;
  if (!token) throw new Error('Invalid credentials');
  return { token, refreshToken: data?.refreshToken };
}

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [isLocked, setIsLocked] = useState(false);
  const freshSessionRef = useRef(false);
  const restoredSessionPending = useRef(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const markFreshSession = useCallback(() => {
    freshSessionRef.current = true;
    restoredSessionPending.current = false;
    setIsLocked(false);
  }, []);

  useEffect(() => {
    setAppLockFreshSessionHandler(markFreshSession);
    return () => setAppLockFreshSessionHandler(null);
  }, [markFreshSession]);

  useEffect(() => {
    if (isLoading && isAuthenticated) {
      restoredSessionPending.current = true;
    }
  }, [isLoading, isAuthenticated]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      if (freshSessionRef.current) {
        freshSessionRef.current = false;
        restoredSessionPending.current = false;
        setIsLocked(false);
        return;
      }
      if (restoredSessionPending.current) {
        restoredSessionPending.current = false;
        setIsLocked(true);
      }
    }
  }, [isLoading, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLocked(false);
      freshSessionRef.current = false;
      restoredSessionPending.current = false;
      return;
    }

    const sub = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      appStateRef.current = next;

      if (next === 'background' || next === 'inactive') {
        setIsLocked(true);
        return;
      }

      if (next === 'active' && (prev === 'background' || prev === 'inactive')) {
        setIsLocked(true);
      }
    });

    return () => sub.remove();
  }, [isAuthenticated]);

  const verifyAndUnlock = useCallback(
    async (password: string) => {
      const email = user?.email;
      if (!email) throw new Error('Session expired. Please sign in again.');

      try {
        const res = await api.auth.login(email, password);
        const resData = (res.data as { data?: AuthResponse })?.data ?? res.data;
        const { token, refreshToken } = parseLoginTokens(resData);
        await storage.setToken(token);
        if (refreshToken) await storage.setRefreshToken(refreshToken);
        setIsLocked(false);
      } catch (err: unknown) {
        throw new Error(getApiErrorMessage(err));
      }
    },
    [user?.email]
  );

  return (
    <AppLockContext.Provider value={{ isLocked, verifyAndUnlock }}>
      {children}
    </AppLockContext.Provider>
  );
}

export function useAppLock() {
  const ctx = useContext(AppLockContext);
  if (!ctx) throw new Error('useAppLock must be used within AppLockProvider');
  return ctx;
}
