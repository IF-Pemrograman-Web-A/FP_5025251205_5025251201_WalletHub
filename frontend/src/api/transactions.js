import { apiFetch } from './client';

export async function fetchTransactions(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      params.set(key, String(val));
    }
  });
  const qs = params.toString();
  const res = await apiFetch(`/api/transactions${qs ? `?${qs}` : ''}`);
  return {
    items: res.data || [],
    meta: res.meta || { page: 1, limit: 20, total: 0, total_pages: 0 },
  };
}

/**
 * Create a transaction using FormData (supports optional receipt image upload)
 * matching Sketsa T3: TransactionForm.jsx -> api/transactions.js -> POST /api/transactions
 */
export async function createTransaction(payload) {
  const formData = new FormData();
  formData.append('wallet_id', String(payload.wallet_id));
  formData.append('category_id', String(payload.category_id));
  formData.append('type', payload.type);
  formData.append('amount', String(payload.amount));
  formData.append('transaction_date', payload.transaction_date);
  if (payload.note !== undefined && payload.note !== null) {
    formData.append('note', payload.note);
  }
  if (payload.client_id) {
    formData.append('client_id', payload.client_id);
  }
  if (payload.receipt instanceof File) {
    formData.append('receipt', payload.receipt);
  }

  const res = await apiFetch('/api/transactions', {
    method: 'POST',
    body: formData,
  });
  return res.data;
}

export async function updateTransaction(id, payload) {
  if (payload.receipt instanceof File) {
    const formData = new FormData();
    formData.append('_method', 'PUT');
    formData.append('wallet_id', String(payload.wallet_id));
    formData.append('category_id', String(payload.category_id));
    formData.append('type', payload.type);
    formData.append('amount', String(payload.amount));
    formData.append('transaction_date', payload.transaction_date);
    formData.append('note', payload.note ?? '');
    formData.append('receipt', payload.receipt);

    const res = await apiFetch(`/api/transactions/${id}`, {
      method: 'POST',
      body: formData,
    });
    return res.data;
  }

  const res = await apiFetch(`/api/transactions/${id}`, {
    method: 'PUT',
    body: {
      wallet_id: Number(payload.wallet_id),
      category_id: Number(payload.category_id),
      type: payload.type,
      amount: Number(payload.amount),
      transaction_date: payload.transaction_date,
      note: payload.note ?? '',
    },
  });
  return res.data;
}

export async function deleteTransaction(id) {
  return apiFetch(`/api/transactions/${id}`, { method: 'DELETE' });
}

export async function uploadTransactionReceipt(id, file) {
  const formData = new FormData();
  formData.append('receipt', file);
  const res = await apiFetch(`/api/transactions/${id}/receipt`, {
    method: 'POST',
    body: formData,
  });
  return res.data;
}

export async function deleteTransactionReceipt(id) {
  const res = await apiFetch(`/api/transactions/${id}/receipt`, {
    method: 'DELETE',
  });
  return res.data;
}

export async function syncOfflineTransactions(transactions) {
  const res = await apiFetch('/api/sync/transactions', {
    method: 'POST',
    body: { transactions },
  });
  return res.data;
}
