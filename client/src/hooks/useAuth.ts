import { useCallback, useEffect, useState } from 'react';

export interface AuthProvider {
  id: string;
  name: string;
}

export interface AuthUser {
  id: string;
  provider: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
}

interface AuthConfigResponse {
  authReady: boolean;
  databaseConfigured: boolean;
  providers: AuthProvider[];
}

const DISABLED_AUTH_MESSAGE = '서버에 소셜 로그인 환경변수가 아직 설정되지 않았습니다.';

function getAuthMessageFromUrl() {
  const url = new URL(window.location.href);
  const auth = url.searchParams.get('auth');
  const message = url.searchParams.get('message');

  if (!auth) {
    return null;
  }

  url.searchParams.delete('auth');
  url.searchParams.delete('message');
  window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);

  if (auth === 'error') {
    return message || '소셜 로그인에 실패했습니다.';
  }

  return null;
}

async function parseJson<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export function useAuth() {
  const [providers, setProviders] = useState<AuthProvider[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(getAuthMessageFromUrl());

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const [configRes, userRes] = await Promise.all([
        fetch('/api/auth/config', { credentials: 'include' }),
        fetch('/api/auth/me', { credentials: 'include' }),
      ]);

      const config = (await parseJson<AuthConfigResponse>(configRes)) || {
        authReady: false,
        databaseConfigured: false,
        providers: [],
      };

      setProviders(config.providers || []);
      setAuthReady(Boolean(config.authReady));

      if (userRes.ok) {
        const userPayload = await parseJson<{ user: AuthUser | null }>(userRes);
        setUser(userPayload?.user ?? null);
      } else {
        setUser(null);
      }

      if (config.authReady || config.providers.length) {
        setAuthError((prev) =>
          prev === DISABLED_AUTH_MESSAGE || prev === '인증 상태를 확인하지 못했습니다.'
            ? null
            : prev
        );
      } else {
        setAuthError((prev) => prev || DISABLED_AUTH_MESSAGE);
      }
    } catch {
      setProviders([]);
      setUser(null);
      setAuthReady(false);
      setAuthError('인증 상태를 확인하지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const startLogin = useCallback((providerId: string) => {
    window.location.assign(`/api/auth/${providerId}/start`);
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    setUser(null);
    await refresh();
  }, [refresh]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  return {
    providers,
    user,
    loading,
    authReady,
    authError,
    startLogin,
    logout,
    refresh,
    clearAuthError,
  };
}
