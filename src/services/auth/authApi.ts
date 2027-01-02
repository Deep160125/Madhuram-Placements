const API_BASE = ((import.meta.env.VITE_BACKEND_API_URL as string) || '').replace(/\/$/, '');

const readCookie = (name: string): string => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
};

export interface AuthUserProfile {
  profileImage: string;
  address: string;
  city: string;
  state: string;
  country: string;
  currentLocation: string;
  totalExperienceYears: number | null;
  preferredIndustry: string;
  bio: string;
  linkedinUrl: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  roles: string[];
  capabilities: string[];
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  pendingEmail: string | null;
  pendingMobile: string | null;
  accountStatus: string;
  referralCode: string;
  lastLoginAt: string | null;
  createdAt: string;
  profile: AuthUserProfile | null;
}

export interface ApiResponse<T = Record<string, unknown>> {
  ok: boolean;
  code?: string;
  message?: string;
  status: number;
  data: T;
}

let inMemoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null): void => {
  inMemoryAccessToken = token;
};

export const getAccessToken = (): string | null => inMemoryAccessToken;

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    includeCsrf?: boolean;
    auth?: boolean;
  } = {}
): Promise<ApiResponse<T>> {
  const { method = 'GET', body, includeCsrf = false, auth = false } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth && inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  if (includeCsrf) {
    const csrf = readCookie('mj_csrf');
    if (csrf) headers['X-CSRF-Token'] = csrf;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as T & {
      ok?: boolean;
      code?: string;
      message?: string;
    };
    return {
      ok: res.ok && json.ok !== false,
      code: json.code,
      message: json.message,
      status: res.status,
      data: json,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message:
        'Unable to reach the authentication backend. Confirm the backend server is running and MongoDB is configured.',
      status: 0,
      data: {} as T,
    };
  }
}

export async function ensureCsrfCookie(): Promise<void> {
  await apiRequest('/api/auth/csrf', { method: 'GET' });
}

export async function downloadAuthorizedBlob(path: string, fallbackName: string): Promise<{ ok: boolean; message?: string }> {
  const headers: Record<string, string> = {};
  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    if (!res.ok) {
      return { ok: false, message: 'Unable to download resume (unauthorized or missing).' };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, message: 'Network error downloading resume.' };
  }
}

export async function fetchAuthorizedBlobUrl(
  path: string
): Promise<{ ok: boolean; url?: string; mimeType?: string; message?: string }> {
  const headers: Record<string, string> = {};
  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    if (!res.ok) {
      return { ok: false, message: 'Unable to load resume preview (unauthorized or missing).' };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    return { ok: true, url, mimeType: blob.type || res.headers.get('content-type') || '' };
  } catch {
    return { ok: false, message: 'Network error loading resume preview.' };
  }
}

export async function uploadAuthorizedFormData<T = Record<string, unknown>>(
  path: string,
  formData: FormData,
  method: 'POST' | 'PATCH' | 'PUT' = 'POST'
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: formData,
    });
    const json = (await res.json().catch(() => ({}))) as T & {
      ok?: boolean;
      code?: string;
      message?: string;
    };
    return {
      ok: res.ok && json.ok !== false,
      code: json.code,
      message: json.message,
      status: res.status,
      data: json,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the backend upload endpoint.',
      status: 0,
      data: {} as T,
    };
  }
}
