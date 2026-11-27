import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import i18n from '../i18n';
import type { APIResponse, ErrorPayload, LoginResponse } from '../types/api';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function registerSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }
  refreshPromise = axios
    .post<APIResponse<LoginResponse>>(
      `${baseURL}/auth/refresh`,
      {},
      { withCredentials: true }
    )
    .then((res) => {
      const nextToken = res.data?.data?.access_token ?? null;
      accessToken = nextToken;
      return nextToken;
    })
    .catch(() => {
      accessToken = null;
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<APIResponse<unknown>>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/refresh');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }
      if (onSessionExpired) {
        onSessionExpired();
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(err: unknown): ErrorPayload {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<APIResponse<unknown>>;
    const apiErr = axiosErr.response?.data?.error;
    if (apiErr) {
      const i18nKey = `errors.${apiErr.code}`;
      const translated = i18n.exists(i18nKey)
        ? i18n.t(i18nKey)
        : apiErr.message;
      return {
        ...apiErr,
        message: translated,
      };
    }
    if (axiosErr.code === 'ERR_NETWORK') {
      return {
        code: 'NETWORK_ERROR',
        message: i18n.t('errors.NETWORK_ERROR'),
      };
    }
  }
  return {
    code: 'UNKNOWN_ERROR',
    message:
      err instanceof Error ? err.message : i18n.t('errors.UNKNOWN_ERROR'),
  };
}

export async function fetchProtectedBlobUrl(path: string): Promise<{ url: string; mimeType: string }> {
  const response = await api.get<Blob>(path, { responseType: 'blob' });
  const rawHeader = response.headers['content-type'];
  const mimeType =
    typeof rawHeader === 'string'
      ? rawHeader
      : response.data.type || 'application/octet-stream';
  const blobUrl = URL.createObjectURL(response.data);
  return { url: blobUrl, mimeType };
}
