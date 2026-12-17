const MONTHS_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const MONTHS_FULL_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatIDR(amount, compact = false) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (compact) {
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${Math.round(abs / 1_000).toLocaleString('id-ID')}rb`;
    }
  }

  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatDateID(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')} ${MONTHS_SHORT_ID[m - 1] || ''} ${y}`;
}

export function formatMonthLabel(yyyyMm, full = false) {
  if (!yyyyMm || typeof yyyyMm !== 'string') return '-';
  const [y, m] = yyyyMm.split('-').map(Number);
  if (!y || !m) return yyyyMm;
  const list = full ? MONTHS_FULL_ID : MONTHS_SHORT_ID;
  return `${list[m - 1] || ''} ${y}`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUserInitials(name) {
  if (!name || typeof name !== 'string') return 'WH';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'WH';
  if (words.length === 1) {
    const w = words[0].toUpperCase();
    return w.length >= 2 ? w.slice(0, 2) : w;
  }
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

const ALLOWED_RECEIPT_TYPES = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WEBP',
};

const MAX_RECEIPT_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateReceiptFile(file) {
  if (!file) {
    return { valid: false, error: 'File tidak ditemukan.' };
  }

  const extLabel = ALLOWED_RECEIPT_TYPES[file.type];
  if (!extLabel) {
    return {
      valid: false,
      error: 'Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.',
    };
  }

  if (file.size <= 0 || file.size > MAX_RECEIPT_BYTES) {
    return {
      valid: false,
      error: 'Ukuran gambar maksimal 2 MB.',
    };
  }

  const sizeKb = Math.max(1, Math.round(file.size / 1024));
  const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

  return {
    valid: true,
    error: null,
    extLabel,
    sizeLabel,
  };
}

export function getDatePresets() {
  return [
    {
      id: 'dec-2026',
      label: '01 Des – 31 Des 2026',
      shortLabel: 'Des 2026',
      monthTitle: 'Desember',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    },
    {
      id: 'nov-2026',
      label: '01 Nov – 30 Nov 2026',
      shortLabel: 'Nov 2026',
      monthTitle: 'November',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
    },
    {
      id: 'q4-2026',
      label: 'Okt – Des 2026 (3 Bulan)',
      shortLabel: 'Okt–Des 2026',
      monthTitle: '3 Bulan',
      startDate: '2026-10-01',
      endDate: '2026-12-31',
    },
    {
      id: 'all',
      label: 'Semua Tanggal',
      shortLabel: 'Semua',
      monthTitle: 'Semua Waktu',
      startDate: '',
      endDate: '',
    },
  ];
}
