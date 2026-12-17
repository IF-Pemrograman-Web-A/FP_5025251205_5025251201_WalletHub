import { apiFetch } from './client';

export async function fetchWallets() {
  const res = await apiFetch('/api/wallets');
  return res.data || [];
}

export async function createWallet(payload) {
  const res = await apiFetch('/api/wallets', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function updateWallet(id, payload) {
  const res = await apiFetch(`/api/wallets/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return res.data;
}

export async function deleteWallet(id) {
  return apiFetch(`/api/wallets/${id}`, { method: 'DELETE' });
}
