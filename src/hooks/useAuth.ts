import {useCallback, useEffect, useState} from 'react';

export type UserRole = 'AREA_MANAGER' | 'STORE_HEAD';

export interface AuthUserSession {
  user: string;
  role: UserRole;
  storeScope: string;
}

interface StaticCredentialRecord {
  username: string;
  salt: string;
  hash: string;
}

const STATIC_CRED_STORAGE_KEY = 'azko_area7_static_cred_v1';

async function pbkdf2Hex(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getStaticCredential(): StaticCredentialRecord | null {
  try {
    const raw = localStorage.getItem(STATIC_CRED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StaticCredentialRecord;
    if (parsed?.username && parsed?.salt && parsed?.hash) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function useAuth() {
  // Keep active session Bearer token strictly in React memory (never persisted in Web Storage)
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<AuthUserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [staticMode, setStaticMode] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/status');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as {
          ok: boolean;
          needsSetup: boolean;
          authenticated: boolean;
          user: string | null;
          role: UserRole | null;
          storeScope: string | null;
        };
        setStaticMode(false);
        setNeedsSetup(Boolean(data.needsSetup));
        if (data.authenticated && data.user && data.role) {
          setSession({
            user: data.user,
            role: data.role,
            storeScope: data.storeScope || 'ALL',
          });
        }
        setLoading(false);
        return;
      }
      throw new Error('Static host mode');
    } catch {
      setStaticMode(true);
      const cred = getStaticCredential();
      setNeedsSetup(!cred);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const setupAccount = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      setError(null);
      const cleanUser = username.trim();
      if (cleanUser.length < 3 || password.length < 4) {
        setError('Username minimal 3 karakter dan kata sandi minimal 4 karakter.');
        return false;
      }

      if (!staticMode) {
        try {
          const res = await fetch('/api/auth/setup', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({username: cleanUser, password}),
          });
          const data = (await res.json()) as {
            ok: boolean;
            token?: string;
            user?: string;
            role?: UserRole;
            storeScope?: string;
            error?: string;
          };
          if (!res.ok || !data.ok || !data.token) {
            setError(data.error || 'Aktivasi akun gagal.');
            return false;
          }
          setToken(data.token);
          setSession({
            user: data.user || cleanUser,
            role: data.role || 'AREA_MANAGER',
            storeScope: data.storeScope || 'ALL',
          });
          setNeedsSetup(false);
          return true;
        } catch {
          setError('Gagal menghubungi server aktivasi.');
          return false;
        }
      }

      // Static PWA host mode (no Express API): store only PBKDF2-salted hash locally
      try {
        const salt = generateSaltHex();
        const hash = await pbkdf2Hex(password, salt);
        localStorage.setItem(
          STATIC_CRED_STORAGE_KEY,
          JSON.stringify({username: cleanUser, salt, hash}),
        );
        setToken(`static-${generateSaltHex()}`);
        setSession({user: cleanUser, role: 'AREA_MANAGER', storeScope: 'ALL'});
        setNeedsSetup(false);
        return true;
      } catch {
        setError('Gagal mengaktifkan akun lokal.');
        return false;
      }
    },
    [staticMode],
  );

  const login = useCallback(
    async (
      username: string,
      password: string,
      role: UserRole,
      storeScope: string,
    ): Promise<boolean> => {
      setError(null);
      const cleanUser = username.trim();
      if (!cleanUser || !password) {
        setError('Username dan kata sandi wajib diisi.');
        return false;
      }

      if (!staticMode) {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              username: cleanUser,
              password,
              role,
              storeScope: role === 'STORE_HEAD' ? storeScope : 'ALL',
            }),
          });
          const data = (await res.json()) as {
            ok: boolean;
            token?: string;
            user?: string;
            role?: UserRole;
            storeScope?: string;
            error?: string;
          };
          if (!res.ok || !data.ok || !data.token) {
            setError(data.error || 'Username atau kata sandi salah.');
            return false;
          }
          setToken(data.token);
          setSession({
            user: data.user || cleanUser,
            role: data.role || role,
            storeScope: data.storeScope || 'ALL',
          });
          return true;
        } catch {
          setError('Gagal terhubung ke server autentikasi.');
          return false;
        }
      }

      const stored = getStaticCredential();
      if (!stored) {
        setNeedsSetup(true);
        setError('Akun belum diaktivasi di perangkat ini.');
        return false;
      }
      const derived = await pbkdf2Hex(password, stored.salt);
      if (cleanUser !== stored.username || derived !== stored.hash) {
        setError('Username atau kata sandi salah.');
        return false;
      }
      setToken(`static-${generateSaltHex()}`);
      setSession({
        user: cleanUser,
        role,
        storeScope: role === 'STORE_HEAD' ? storeScope : 'ALL',
      });
      return true;
    },
    [staticMode],
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    setToken(null);
    setSession(null);
    setError(null);
    if (!staticMode && activeToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {Authorization: `Bearer ${activeToken}`},
        });
      } catch {
        // ignore network errors on logout
      }
    }
  }, [staticMode, token]);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      if (token && !staticMode) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(input, {...init, headers});
      if (res.status === 401 && !staticMode) {
        setToken(null);
        setSession(null);
        setError('Sesi berakhir. Silakan masuk kembali.');
      }
      return res;
    },
    [staticMode, token],
  );

  return {
    authenticated: Boolean(session && token),
    session,
    token,
    loading,
    needsSetup,
    staticMode,
    error,
    clearError: () => setError(null),
    setupAccount,
    login,
    logout,
    authFetch,
  };
}
