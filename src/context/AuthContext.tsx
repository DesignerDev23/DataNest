import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '../lib/storage';
import { api } from '../api/endpoints';

type User = {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  [key: string]: unknown;
};

function normalizeUser(u: Record<string, unknown>): User {
  const first = (u.first_name as string) || '';
  const last = (u.last_name as string) || '';
  const name =
    (u.name as string) ||
    (u.full_name as string) ||
    (u.fullName as string) ||
    (first || last ? `${first} ${last}`.trim() : '') ||
    '';
  return { ...u, name: name || undefined } as User;
}

type AuthState = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const loadStoredAuth = useCallback(async () => {
    try {
      const [token, userJson] = await Promise.all([
        storage.getToken(),
        storage.getUser(),
      ]);
      if (token && userJson) {
        try {
          const parsed = JSON.parse(userJson) as Record<string, unknown>;
          const user = normalizeUser(parsed);
          setState({
            user,
            token,
            isLoading: false,
            isAuthenticated: true,
          });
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
    });
  }, []);

  useEffect(() => {
    loadStoredAuth();
  }, [loadStoredAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login(email, password);
    const data = res.data?.data || res.data;
    const token = data?.accessToken || data?.token;
    const user = data?.user || data;
    if (!token) throw new Error('No token received');
    await storage.setToken(token);
    if (data?.refreshToken) await storage.setRefreshToken(data.refreshToken);
    const raw = typeof user === 'object' ? user : { id: '', email, name: '' };
    const userObj = normalizeUser(raw as Record<string, unknown>);
    await storage.setUser(JSON.stringify(userObj));
    setState({
      user: userObj,
      token,
      isLoading: false,
      isAuthenticated: true,
    });
  }, []);

  const register = useCallback(
    async (data: { email: string; password: string; name?: string; phone?: string }) => {
      const res = await api.auth.register(data);
      const resData = res.data?.data || res.data;
      const token = resData?.accessToken || resData?.token;
      const user = resData?.user || resData;
      if (!token) throw new Error('No token received');
      await storage.setToken(token);
      if (resData?.refreshToken) await storage.setRefreshToken(resData.refreshToken);
      const raw = typeof user === 'object' ? { ...user, email: (user as any)?.email ?? data.email, name: (user as any)?.name ?? data.name } : { id: '', email: data.email, name: data.name };
      const userObj = normalizeUser(raw as Record<string, unknown>);
      await storage.setUser(JSON.stringify(userObj));
      setState({
        user: userObj,
        token,
        isLoading: false,
        isAuthenticated: true,
      });
    },
    []
  );

  const logout = useCallback(async () => {
    await storage.clearTokens();
    await storage.clearUser();
    setState({ user: null, token: null, isLoading: false, isAuthenticated: false });
  }, []);

  const setUser = useCallback((user: User | null) => {
    const normalized = user ? normalizeUser(user as Record<string, unknown>) : null;
    setState((s) => ({ ...s, user: normalized }));
    if (normalized) storage.setUser(JSON.stringify(normalized));
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.profile.get();
      const raw = res.data?.data || res.data;
      if (raw && typeof raw === 'object') {
        const user = normalizeUser(raw as Record<string, unknown>);
        setState((s) => ({ ...s, user }));
        await storage.setUser(JSON.stringify(user));
      }
    } catch {
      // ignore
    }
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    register,
    logout,
    setUser,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
