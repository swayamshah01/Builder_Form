import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  AuthError,
  clearAuthSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  loginWithApi,
  registerWithApi,
} from '../services/authStorage';
import type { AuthUser } from '../types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  initializing: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [initializing, setInitializing] = useState<boolean>(() => Boolean(getStoredToken()));

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setInitializing(false);
      return;
    }

    let cancelled = false;
    fetchCurrentUser()
      .then((verifiedUser) => {
        if (cancelled) return;
        setUser(verifiedUser);
        setToken(existingToken);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof AuthError) {
          setUser(null);
          setToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const auth = await loginWithApi(email, password);
    setUser(auth.user);
    setToken(auth.token);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const auth = await registerWithApi(name, email, password);
    setUser(auth.user);
    setToken(auth.token);
  }, []);

  const logout = useCallback(() => {
    clearAuthSession();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
