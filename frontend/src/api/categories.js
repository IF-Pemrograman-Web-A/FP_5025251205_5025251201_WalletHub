import { apiFetch } from './client';

export const STARTER_CATEGORIES = [
  { name: 'Gaji & Beasiswa', type: 'income', icon: 'briefcase', color: '#10b981' },
  { name: 'Honor & Freelance', type: 'income', icon: 'laptop', color: '#34d399' },
  { name: 'Makan & Minum', type: 'expense', icon: 'utensils', color: '#2563eb' },
  { name: 'Transportasi', type: 'expense', icon: 'car', color: '#06b6d4' },
  { name: 'Belanja Kebutuhan', type: 'expense', icon: 'shopping-bag', color: '#f59e0b' },
  { name: 'Tagihan & Internet', type: 'expense', icon: 'receipt', color: '#8b5cf6' },
];

export async function fetchCategories(type = '') {
  const query = type ? `?type=${encodeURIComponent(type)}` : '';
  const res = await apiFetch(`/api/categories${query}`);
  return res.data || [];
}

export async function createCategory(payload) {
  const res = await apiFetch('/api/categories', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function updateCategory(id, payload) {
  const res = await apiFetch(`/api/categories/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return res.data;
}

export async function deleteCategory(id) {
  return apiFetch(`/api/categories/${id}`, { method: 'DELETE' });
}
