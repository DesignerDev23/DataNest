import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '../lib/storage';
import { api } from '../api/endpoints';
import { registerPushWithBackend, unregisterPushFromBackend } from '../lib/pushNotifications';
import { isKycGateComplete, parseOnboardingPayload } from '../lib/onboarding';
import type { AuthResponse, OnboardingInfo, RegisterPayload } from '../types/api';

type User = {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  [key: string]: unknown;
};

function normalizeUser(u: Record<string, unknown>): User {
  const first = (u.first_name as string) || (u.firstName as string) || '';
  const last = (u.last_name as string) || (u.lastName as string) || '';
  const name =
    (u.name as string) ||
    (u.full_name as string) ||
    (u.fullName as string) ||
    (first || last ? `${first} ${last}`.trim() : '') ||
    '';
  return { ...u, name: name || undefined } as User;
}

function parseAuthResponse(resData: unknown): {
  token: string;
  refreshToken?: string;
  user: Record<string, unknown>;
  onboarding?: OnboardingInfo;
  isAdmin: boolean;
} {
  const outer = resData as Record<string, unknown>;
  const data = (
    outer?.accessToken || outer?.token
      ? outer
      : outer?.data && typeof outer.data === 'object'
        ? (outer.data as Record<string, unknown>)
        : outer
  ) as AuthResponse;
  const token = data?.accessToken || data?.token;
  if (!token) throw new Error('No token received');
  const user =
    typeof data?.user === 'object' && data.user ? data.user : { id: '', email: '' };
  return {
    token,
    refreshToken: data?.refreshToken,
    user,
    onboarding: data?.onboarding,
    isAdmin: Boolean(data?.isAdmin),
  };
}

type AuthState = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
  isAdmin: boolean;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<OnboardingInfo | undefined>;
  register: (data: RegisterPayload) => Promise<OnboardingInfo | undefined>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
  refreshOnboardingStatus: () => Promise<boolean>;
  completeKycOnboarding: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
    onboardingCompleted: true,
    isAdmin: false,
  });

  const applySession = useCallback(
    async (
      token: string,
      refreshToken: string | undefined,
      userRaw: Record<string, unknown>,
      onboarding?: OnboardingInfo,
      isAdmin = false
    ) => {
      await storage.setToken(token);
      if (refreshToken) await storage.setRefreshToken(refreshToken);
      const userObj = normalizeUser(userRaw);
      await storage.setUser(JSON.stringify(userObj));
      const completed = isKycGateComplete(onboarding);
      await storage.setKycOnboardingDone(completed);
      setState({
        user: userObj,
        token,
        isLoading: false,
        isAuthenticated: true,
        onboardingCompleted: completed,
        isAdmin,
      });
      try {
        await registerPushWithBackend();
      } catch {
        // push registration is best-effort
      }
      return completed;
    },
    []
  );

  const refreshOnboardingStatus = useCallback(async (): Promise<boolean> => {
    try {
      const res = await api.auth.getOnboardingStatus();
      const data = parseOnboardingPayload(res.data);
      const completed = isKycGateComplete(data);
      await storage.setKycOnboardingDone(completed);
      setState((s) => ({ ...s, onboardingCompleted: completed }));
      return completed;
    } catch {
      const stored = await storage.isKycOnboardingDone();
      setState((s) => ({ ...s, onboardingCompleted: stored }));
      return stored;
    }
  }, []);

  const loadStoredAuth = useCallback(async () => {
    try {
      const [token, userJson] = await Promise.all([storage.getToken(), storage.getUser()]);
      if (token && userJson) {
        try {
          const parsed = JSON.parse(userJson) as Record<string, unknown>;
          const user = normalizeUser(parsed);
          const storedKycDone = await storage.isKycOnboardingDone();
          setState({
            user,
            token,
            isLoading: true,
            isAuthenticated: true,
            onboardingCompleted: storedKycDone,
            isAdmin: false,
          });
          try {
            await refreshOnboardingStatus();
          } catch {
            // keep stored flag
          }
          setState((s) => ({ ...s, isLoading: false }));
          try {
            await registerPushWithBackend();
          } catch {
            // ignore
          }
          return;
        } catch {
          // invalid user json
        }
      }
    } catch {
      // ignore
    }
    setState({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      onboardingCompleted: true,
      isAdmin: false,
    });
  }, [refreshOnboardingStatus]);

  useEffect(() => {
    loadStoredAuth();
  }, [loadStoredAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login(email, password);
    const resData = (res.data as { data?: AuthResponse })?.data ?? res.data;
    const { token, refreshToken, user, onboarding, isAdmin } = parseAuthResponse(resData);
    await applySession(token, refreshToken, user, onboarding, isAdmin);
    setState((s) => ({ ...s, isLoading: true }));
    await refreshOnboardingStatus();
    setState((s) => ({ ...s, isLoading: false }));
    return onboarding;
  }, [applySession, refreshOnboardingStatus]);

  const register = useCallback(
    async (data: RegisterPayload) => {
      const res = await api.auth.register(data);
      const resData = (res.data as { data?: AuthResponse })?.data ?? res.data;
      const { token, refreshToken, user, onboarding, isAdmin } = parseAuthResponse(resData);
      await applySession(
        token,
        refreshToken,
        typeof user === 'object'
          ? { ...user, email: (user.email as string) ?? data.email }
          : { id: '', email: data.email },
        onboarding,
        isAdmin
      );
      await refreshOnboardingStatus();
      return onboarding;
    },
    [applySession, refreshOnboardingStatus]
  );

  const logout = useCallback(async () => {
    try {
      await unregisterPushFromBackend();
    } catch {
      // ignore
    }
    await storage.clearTokens();
    await storage.clearUser();
    await storage.setKycOnboardingDone(false);
    setState({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      onboardingCompleted: true,
      isAdmin: false,
    });
  }, []);

  const setUser = useCallback((user: User | null) => {
    const normalized = user ? normalizeUser(user as Record<string, unknown>) : null;
    setState((s) => ({ ...s, user: normalized }));
    if (normalized) storage.setUser(JSON.stringify(normalized));
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.profile.get();
      const raw = (res.data as { data?: Record<string, unknown> })?.data ?? res.data;
      if (raw && typeof raw === 'object') {
        const user = normalizeUser(raw as Record<string, unknown>);
        setState((s) => ({ ...s, user }));
        await storage.setUser(JSON.stringify(user));
      }
    } catch {
      // ignore
    }
  }, []);

  const completeKycOnboarding = useCallback(() => {
    storage.setKycOnboardingDone(true);
    setState((s) => ({ ...s, onboardingCompleted: true }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    register,
    logout,
    setUser,
    refreshUser,
    refreshOnboardingStatus,
    completeKycOnboarding,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
