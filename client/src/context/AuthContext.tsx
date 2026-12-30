import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../services/api';
import type { User } from '../types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  user: User | null;
  authStatus: AuthStatus;
  showDemoContent: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');

  const refreshUser = useCallback(async () => {
    setAuthStatus('loading');
    try {
      const res = await authApi.me();
      setUser(res.data.user);
      setAuthStatus('authenticated');
    } catch {
      setUser(null);
      setAuthStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setUser(res.data.user);
    setAuthStatus('authenticated');
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await authApi.register({ name, email, password });
    setUser(res.data.user);
    setAuthStatus('authenticated');
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setAuthStatus('unauthenticated');
    }
  };

  const updateUser = (next: User | null) => {
    setUser(next);
    setAuthStatus(next ? 'authenticated' : 'unauthenticated');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authStatus,
        showDemoContent: authStatus === 'unauthenticated',
        isLoading: authStatus === 'loading',
        login,
        register,
        logout,
        refreshUser,
        setUser: updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
