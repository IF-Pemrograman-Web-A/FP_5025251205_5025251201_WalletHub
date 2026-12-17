import { apiFetch } from './client';

export async function loginUser({ email, password }) {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    token: null,
  });
  return res.data;
}

export async function registerUser({ name, email, password }) {
  const res = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
    token: null,
  });
  return res.data;
}

export async function fetchCurrentUser() {
  const res = await apiFetch('/api/auth/me');
  return res.data;
}

export async function logoutUser() {
  const res = await apiFetch('/api/auth/logout', { method: 'POST' });
  return res.data;
}
