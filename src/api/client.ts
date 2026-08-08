import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../constants/config';
import { storage } from '../lib/storage';

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

const LOG_PREFIX = '[Inyass Data API]';

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (err: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (token ? p.resolve(token) : p.reject(error)));
  failedQueue = [];
};

// Log every request (after token is attached we only show "Bearer ***")
client.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const url = config.url ? `${config.baseURL || ''}${config.url}` : 'unknown';
    const hasAuth = !!(config.headers?.Authorization ?? (await storage.getToken()));
    const logPayload = {
      method: (config.method || 'GET').toUpperCase(),
      url,
      params: config.params,
      data: config.data,
      auth: hasAuth ? 'Bearer ***' : 'none',
    };
    console.log(`${LOG_PREFIX} → REQUEST`, JSON.stringify(logPayload, null, 2));
    return config;
  },
  (err) => Promise.reject(err)
);

// Attach token (async)
client.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await storage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => Promise.reject(err)
);

// Log every success response
client.interceptors.response.use(
  (res) => {
    const url = res.config.url ? `${res.config.baseURL || ''}${res.config.url}` : 'unknown';
    console.log(
      `${LOG_PREFIX} ← RESPONSE [${res.status}] ${res.config.method?.toUpperCase()} ${url}`,
      JSON.stringify(res.data, null, 2)
    );
    return res;
  },
  (err) => Promise.reject(err)
);

client.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    // Log failed response
    if (err.response) {
      const url = err.config?.url ? `${err.config?.baseURL || ''}${err.config?.url}` : 'unknown';
      console.log(
        `${LOG_PREFIX} ← ERROR [${err.response.status}] ${err.config?.method?.toUpperCase()} ${url}`,
        JSON.stringify(err.response.data, null, 2)
      );
    } else {
      console.log(`${LOG_PREFIX} ← ERROR (no response)`, err.message);
    }
    const original = err.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (err.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve: resolve as (t: string | null) => void, reject });
        }).then((token) => {
          if (token) original.headers.Authorization = `Bearer ${token}`;
          return client(original);
        });
      }

      original._retry = true;
      isRefreshing = true;
      const refreshToken = await storage.getRefreshToken();

      if (!refreshToken) {
        await storage.clearTokens();
        processQueue(err, null);
        isRefreshing = false;
        return Promise.reject(err);
      }

      return axios
        .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
        .then(async (res) => {
          const { accessToken } = res.data?.data || res.data || {};
          if (accessToken) {
            await storage.setToken(accessToken);
            original.headers.Authorization = `Bearer ${accessToken}`;
            processQueue(null, accessToken);
            return client(original);
          }
          throw new Error('No access token in refresh response');
        })
        .catch(async (refreshErr) => {
          processQueue(refreshErr, null);
          await storage.clearTokens();
          return Promise.reject(refreshErr);
        })
        .finally(() => {
          isRefreshing = false;
        });
    }

    return Promise.reject(err);
  }
);

export default client;
