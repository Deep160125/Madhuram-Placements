import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  ensureCsrfCookie,
  setAccessToken,
  type AuthUser,
} from '../services/auth/authApi.ts';

interface ReferralSummary {
  referralCode: string;
  attributedReferrals: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  referralSummary: ReferralSummary | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; message?: string; user?: AuthUser }>;
  register: (payload: {
    fullName: string;
    email: string;
    mobile: string;
    password: string;
    confirmPassword: string;
    termsAccepted: boolean;
    referralCode?: string;
    attributionSource?: 'referral_link' | 'referral_code_entry';
    accountIntent?: 'candidate' | 'referrer' | 'both';
  }) => Promise<{ ok: boolean; message?: string; emailVerificationMessage?: string; user?: AuthUser }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const ADMIN_ROLE_LIST = ['super_admin', 'recruitment_admin', 'hr_admin', 'reward_admin'];

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [referralSummary, setReferralSummary] = useState<ReferralSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const res = await apiRequest<{ user?: AuthUser; referralSummary?: ReferralSummary }>(
      '/api/users/me',
      { auth: true }
    );
    if (res.ok && res.data.user) {
      setUser(res.data.user);
      if (res.data.referralSummary) {
        setReferralSummary(res.data.referralSummary);
      }
    }
  }, []);

  // Attempt silent session restore using HttpOnly refresh cookie + CSRF token
  useEffect(() => {
    let active = true;
    (async () => {
      await ensureCsrfCookie();
      const refreshed = await apiRequest<{ accessToken?: string; user?: AuthUser }>(
        '/api/auth/refresh',
        { method: 'POST', includeCsrf: true }
      );
      if (!active) return;
      if (refreshed.ok && refreshed.data.accessToken && refreshed.data.user) {
        setAccessToken(refreshed.data.accessToken);
        setUser(refreshed.data.user);
        setLoading(false);
        // Hydrate referral summary in the background without blocking initial render
        refreshUser();
        return;
      } else {
        setAccessToken(null);
        setUser(null);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(async (identifier: string, password: string) => {
    await ensureCsrfCookie();
    const res = await apiRequest<{ accessToken?: string; user?: AuthUser }>(
      '/api/auth/login',
      { method: 'POST', body: { identifier, password } }
    );
    if (!res.ok || !res.data.accessToken || !res.data.user) {
      return { ok: false, message: res.message || 'Unable to log in.' };
    }
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return { ok: true, user: res.data.user };
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      mobile: string;
      password: string;
      confirmPassword: string;
      termsAccepted: boolean;
      referralCode?: string;
      accountIntent?: 'candidate' | 'referrer' | 'both';
    }) => {
      await ensureCsrfCookie();
      const res = await apiRequest<{
        accessToken?: string;
        user?: AuthUser;
        emailVerification?: { message?: string };
      }>('/api/auth/register', { method: 'POST', body: payload });
      if (!res.ok || !res.data.accessToken || !res.data.user) {
        return { ok: false, message: res.message || 'Unable to register.' };
      }
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      return {
        ok: true,
        user: res.data.user,
        emailVerificationMessage: res.data.emailVerification?.message,
      };
    },
    []
  );

  const logout = useCallback(async () => {
    await ensureCsrfCookie();
    await apiRequest('/api/auth/logout', { method: 'POST', includeCsrf: true });
    setAccessToken(null);
    setUser(null);
    setReferralSummary(null);
  }, []);

  const isAdmin = Boolean(user?.roles?.some((r) => ADMIN_ROLE_LIST.includes(r)));

  return (
    <AuthContext.Provider
      value={{
        user,
        referralSummary,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
