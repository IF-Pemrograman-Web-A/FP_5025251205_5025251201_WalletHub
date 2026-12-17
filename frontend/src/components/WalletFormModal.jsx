import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { WalletTypeIcon } from './CategoryIcon';

const WALLET_TYPES = [
  { value: 'cash', label: 'Tunai (Cash)' },
  { value: 'bank', label: 'Rekening Bank' },
  { value: 'e-wallet', label: 'E-Wallet / QRIS' },
];

export function WalletFormModal({ isOpen, onClose, onSubmit, initialData = null }) {
  const isEdit = Boolean(initialData?.id);
  const [name, setName] = useState('');
  const [type, setType] = useState('cash');
  const [balance, setBalance] = useState('0');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setName(initialData.name || '');
      setType(initialData.type || 'cash');
      setBalance(String(initialData.balance ?? 0));
    } else {
      setName('');
      setType('cash');
      setBalance('0');
    }
    setError('');
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama dompet wajib diisi.');
      return;
    }
    const numBalance = Number(balance);
    if (Number.isNaN(numBalance)) {
      setError('Saldo harus berupa angka yang valid.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        id: initialData?.id,
        name: name.trim(),
        type,
        balance: numBalance,
        currency: 'IDR',
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan dompet.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {error}
          </p>
        )}

        <div>
          <label htmlFor="wallet-name" className="block text-xs font-semibold text-slate-600 mb-1">
            Nama Dompet
          </label>
          <input
            id="wallet-name"
            type="text"
            required
            placeholder="Contoh: BCA Tabungan, GoPay, Dompet Harian"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Jenis Dompet</span>
          <div className="grid grid-cols-3 gap-2">
            {WALLET_TYPES.map((opt) => {
              const active = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <WalletTypeIcon type={opt.value} className="w-5 h-5" />
                  <span className="text-center leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="wallet-balance"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            {isEdit ? 'Saldo Saat Ini (IDR)' : 'Saldo Awal (IDR)'}
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
              Rp
            </span>
            <input
              id="wallet-balance"
              type="number"
              step="any"
              required
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Dompet'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
