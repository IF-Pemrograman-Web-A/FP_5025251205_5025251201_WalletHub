import { apiFetch } from './client';

function buildQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchSummaryOverview(filters = {}) {
  const res = await apiFetch(`/api/summary${buildQuery(filters)}`);
  return res.data;
}

export async function fetchSummaryByCategory(filters = {}) {
  const res = await apiFetch(`/api/summary/by-category${buildQuery(filters)}`);
  return res.data || [];
}

export async function fetchSummaryByMonth(filters = {}) {
  const res = await apiFetch(`/api/summary/by-month${buildQuery(filters)}`);
  return res.data || [];
}
