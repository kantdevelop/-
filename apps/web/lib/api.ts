export const BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3000';

const TOKEN_KEY = 'viewonce_token';
const ACCOUNT_KEY = 'viewonce_account';

export type OrderView = {
  id: string;
  phoneNumber: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt: string | null;
  expiresAt: string | null;
  daysLeft: number;
  linked: boolean;
};

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function getToken(): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getAccount(): { id: string; email: string } | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(ACCOUNT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { id: string; email: string };
  } catch {
    return null;
  }
}

export function setAccount(account: { id: string; email: string } | null): void {
  if (typeof window === 'undefined') return;
  if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  else localStorage.removeItem(ACCOUNT_KEY);
}

export function logout(): void {
  setToken(null);
  setAccount(null);
}

export async function api<T>(
  path: string,
  { method = 'GET', body, auth = true }: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const token = getToken();
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(auth && token ? { authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && auth) {
    logout();
    if (typeof window !== 'undefined') window.location.href = '/login';
    throw new ApiError(401, 'unauthorized');
  }

  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? 'request_failed');
  return data as T;
}
