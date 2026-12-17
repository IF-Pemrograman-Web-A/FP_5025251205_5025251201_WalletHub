import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
} from './CategoryIcon';

export function CategoryFormModal({ isOpen, onClose, onSubmit, initialData = null }) {
  const isEdit = Boolean(initialData?.id);
  const [name, setName] = useState('');
  const [type, setType] = useState('expense');
  const [icon, setIcon] = useState('utensils');
  const [color, setColor] = useState('#2563eb');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setName(initialData.name || '');
      setType(initialData.type || 'expense');
      setIcon(initialData.icon || 'utensils');
      setColor(initialData.color || '#2563eb');
    } else {
      setName('');
      setType('expense');
      setIcon('utensils');
      setColor('#2563eb');
    }
    setError('');
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama kategori wajib diisi.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        id: initialData?.id,
        name: name.trim(),
        type,
        icon,
        color,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan kategori.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Ubah Kategori' : 'Tambah Kategori Baru'}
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

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              type === 'expense'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              type === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pemasukan
          </button>
        </div>

        <div>
          <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-600 mb-1">
            Nama Kategori
          </label>
          <input
            id="cat-name"
            type="text"
            required
            placeholder="Contoh: Makan & Minum, Transportasi, Gaji"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Pilih Ikon</span>
          <div className="grid grid-cols-5 gap-2">
            {CATEGORY_ICON_OPTIONS.map((opt) => {
              const active = icon === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-label={`Ikon ${opt.label}`}
                  title={opt.label}
                  onClick={() => setIcon(opt.value)}
                  className={`p-2.5 rounded-xl border flex items-center justify-center transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CategoryIcon icon={opt.value} className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Warna Label</span>
          <div className="flex flex-wrap items-center gap-2.5">
            {CATEGORY_COLOR_OPTIONS.map((hex) => {
              const active = color === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Pilih warna ${hex}`}
                  onClick={() => setColor(hex)}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    active ? 'scale-110 ring-2 ring-offset-2 ring-slate-900' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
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
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Kategori'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
