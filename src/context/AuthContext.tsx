import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, registerSessionExpiredHandler, setAccessToken } from '../lib/api';
import type { APIResponse, LoginResponse, MeResponse } from '../types/api';

interface AuthContextValue {
  user: MeResponse | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<MeResponse>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<MeResponse | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async (): Promise<MeResponse | null> => {
    try {
      const meRes = await api.get<APIResponse<MeResponse>>('/auth/me');
      const profile = meRes.data.data ?? null;
      setUser(profile);
      return profile;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setAccessToken(null);
      setUser(null);
    });

    let active = true;
    async function bootstrapSession() {
      try {
        const refreshRes = await api.post<APIResponse<LoginResponse>>('/auth/refresh', {});
        const token = refreshRes.data.data?.access_token ?? null;
        if (!token) {
          if (active) setUser(null);
          return;
        }
        setAccessToken(token);
        const meRes = await api.get<APIResponse<MeResponse>>('/auth/me');
        if (active) {
          setUser(meRes.data.data ?? null);
        }
      } catch {
        setAccessToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<MeResponse> => {
    const res = await api.post<APIResponse<LoginResponse>>('/auth/login', {
      email,
      password,
    });
    const payload = res.data.data;
    if (!payload?.access_token) {
      throw new Error('Token akses tidak ditemukan dari respons server');
    }
    setAccessToken(payload.access_token);
    const meRes = await api.get<APIResponse<MeResponse>>('/auth/me');
    const profile = meRes.data.data!;
    setUser(profile);
    return profile;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
    } catch {
      // Abaikan kegagalan jaringan saat membersihkan sesi lokal
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider');
  }
  return ctx;
}
