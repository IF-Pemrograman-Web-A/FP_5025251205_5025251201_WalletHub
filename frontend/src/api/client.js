const DEFAULT_API_BASE = 'http://127.0.0.1:8000';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');

const TOKEN_KEY = 'wallethub_auth_token';
const USER_KEY = 'wallethub_auth_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
  }
}

export function resolveReceiptUrl(receiptUrlOrPath) {
  if (!receiptUrlOrPath) return null;
  if (/^https?:\/\//i.test(receiptUrlOrPath)) return receiptUrlOrPath;
  return `${API_BASE_URL}/${String(receiptUrlOrPath).replace(/^\/+/, '')}`;
}

export async function apiFetch(endpoint, options = {}) {
  const {
    method = 'GET',
    body = null,
    token = getStoredToken(),
    headers: customHeaders = {},
  } = options;

  const headers = { ...customHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let fetchBody = body;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== null && !isFormData && typeof body === 'object') {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}/${endpoint.replace(/^\/+/, '')}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: fetchBody,
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server API. Periksa koneksi internet Anda.', {
      status: 0,
      isNetworkError: true,
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    if (response.status === 503 && payload?.offline) {
      throw new ApiError(payload.message || 'Sedang offline.', {
        status: 503,
        isNetworkError: true,
      });
    }
    throw new ApiError(payload?.message || `Permintaan gagal (HTTP ${response.status})`, {
      status: response.status,
      errors: payload?.errors || null,
      isNetworkError: false,
    });
  }

  return payload;
}
