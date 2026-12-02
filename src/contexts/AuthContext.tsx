'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiClient, tokenStorage } from '@/services/api-client';
import type { AuthPayload, AuthUser } from '@/types';

export type ProfileUpdateInput =
  | string
  | {
      avatarUrl?: string | null;
      avatarDecoration?: string | null;
      removeAvatar?: boolean;
    };

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (emailOrUsername: string, password: string) => Promise<AuthUser>;
  register: (username: string, email: string, password: string) => Promise<void>;
  sendRegistrationOtp: (username: string, email: string) => Promise<void>;
  verifyRegistrationOtp: (username: string, email: string, password: string, otp: string) => Promise<void>;
  sendForgotPasswordOtp: (email: string) => Promise<void>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (payload: ProfileUpdateInput) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({} as AuthUser),
  register: async () => {},
  sendRegistrationOtp: async () => {},
  verifyRegistrationOtp: async () => {},
  sendForgotPasswordOtp: async () => {},
  resetPassword: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
});

const unwrapAuthUser = (payload: AuthPayload): AuthUser =>
  'user' in payload ? payload.user : payload;

const saveAuthTokens = (payload: AuthPayload) => {
  if ('user' in payload && payload.accessToken && payload.refreshToken) {
    tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    // Do not fire an unauthenticated /me request on a fresh visit. Its late 401
    // could otherwise arrive after login and clear the newly established session.
    if (!tokenStorage.getAccessToken()) {
      setLoading(false);
      return;
    }
    try {
      const response = await apiClient.get<AuthUser>('/auth/me');
      setUser(response.data);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial session hydration is intentionally triggered once on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCurrentUser();

    const handleUnauthorized = () => {
      tokenStorage.clear();
      setUser(null);
    };
    const handlePremiumUpdated = (event: Event) => {
      const updatedUser = (event as CustomEvent<AuthUser>).detail;
      if (updatedUser?.id) {
        setUser(updatedUser);
      } else {
        void fetchCurrentUser();
      }
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('user:premium-updated', handlePremiumUpdated);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('user:premium-updated', handlePremiumUpdated);
    };
  }, [fetchCurrentUser]);

  const login = async (emailOrUsername: string, password: string): Promise<AuthUser> => {
    const res = await apiClient.post<AuthPayload>('/auth/login', { emailOrUsername, password });
    saveAuthTokens(res.data);
    const userData = unwrapAuthUser(res.data);
    setUser(userData);
    return userData;
  };

  const register = async (username: string, email: string, password: string) => {
    const res = await apiClient.post<AuthPayload>('/auth/register', { username, email, password });
    saveAuthTokens(res.data);
    setUser(unwrapAuthUser(res.data));
  };

  const sendRegistrationOtp = async (username: string, email: string) => {
    await apiClient.post('/auth/send-registration-otp', { username, email });
  };

  const verifyRegistrationOtp = async (username: string, email: string, password: string, otp: string) => {
    const res = await apiClient.post<AuthPayload>('/auth/verify-registration-otp', { username, email, password, otp });
    saveAuthTokens(res.data);
    setUser(unwrapAuthUser(res.data));
  };

  const sendForgotPasswordOtp = async (email: string) => {
    await apiClient.post('/auth/forgot-password', { email });
  };

  const resetPassword = async (email: string, otp: string, newPassword: string) => {
    await apiClient.post('/auth/reset-password', { email, otp, newPassword });
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  const updateProfile = async (payload: ProfileUpdateInput) => {
    const body = typeof payload === 'string' ? { avatarUrl: payload } : payload;
    const res = await apiClient.put<AuthPayload>('/auth/profile', body);
    setUser(unwrapAuthUser(res.data));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        sendRegistrationOtp,
        verifyRegistrationOtp,
        sendForgotPasswordOtp,
        resetPassword,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
