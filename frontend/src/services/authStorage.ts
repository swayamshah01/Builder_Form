import type { AuthResponse, AuthUser } from '../types/auth';

const TOKEN_KEY = 'formcraft_jwt_token_v1';
const USER_KEY = 'formcraft_jwt_user_v1';
const EXPIRES_KEY = 'formcraft_jwt_expires_v1';

export const AUTH_EXPIRED_EVENT = 'formcraft:auth-expired';

export class AuthError extends Error {
  constructor(message = 'Session expired. Please sign in again.') {
    super(message);
    this.name = 'AuthError';
  }
}

export function getStoredToken(): string | null {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    const expiresAt = sessionStorage.getItem(EXPIRES_KEY);
    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      clearAuthSession();
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    if (!getStoredToken()) return null;
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(auth: AuthResponse): void {
  sessionStorage.setItem(TOKEN_KEY, auth.token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  sessionStorage.setItem(EXPIRES_KEY, auth.expiresAt);
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(EXPIRES_KEY);
}

export function notifyAuthExpired(): void {
  clearAuthSession();
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}

async function postAuth(path: string, body: unknown): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the .NET backend. Start the backend server on port 5118 to sign in.');
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || `Authentication failed (${res.status}).`);
  }

  const auth = payload as AuthResponse;
  setAuthSession(auth);
  return auth;
}

export async function loginWithApi(email: string, password: string): Promise<AuthResponse> {
  return postAuth('/auth/login', { email, password });
}

export async function registerWithApi(name: string, email: string, password: string): Promise<AuthResponse> {
  return postAuth('/auth/register', { name, email, password });
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const token = getStoredToken();
  if (!token) {
    throw new AuthError('No active session.');
  }

  const res = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    notifyAuthExpired();
    throw new AuthError('Session expired. Please sign in again.');
  }

  if (!res.ok) {
    throw new Error(`Failed to verify session (${res.status}).`);
  }

  const user = (await res.json()) as AuthUser;
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}
