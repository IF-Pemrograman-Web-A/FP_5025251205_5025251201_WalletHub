import React, { useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';

export function CategoriesView({
  categories,
  onOpenCreate,
  onOpenEdit,
  onOpenDelete,
  onSeedStarterCategories,
  isOffline,
}) {
  const [seeding, setSeeding] = useState(false);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedStarterCategories();
    } finally {
      setSeeding(false);
    }
  };

  const renderCategoryGrid = (list, emptyText) => {
    if (list.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          {emptyText}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((cat) => {
          const hex = cat.color || '#2563eb';
          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 flex items-center justify-between gap-3 hover:border-slate-300 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${hex}1A`, color: hex }}
                >
                  <CategoryIcon icon={cat.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{cat.name}</p>
                  <span
                    className={`inline-block text-[11px] font-semibold ${
                      cat.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => onOpenEdit(cat)}
                  aria-label={`Ubah kategori ${cat.name}`}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => onOpenDelete(cat)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Kategori Transaksi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelompokkan pemasukan dan pengeluaranmu dengan ikon serta warna label.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.length === 0 && !isOffline && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-bold"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {seeding ? 'Memuat...' : 'Muat Kategori Standar'}
            </button>
          )}
          <button
            type="button"
            disabled={isOffline}
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Kategori
          </button>
        </div>
      </div>

      <section aria-label="Kategori Pengeluaran" className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          Kategori Pengeluaran ({expenseCategories.length})
        </h2>
        {renderCategoryGrid(expenseCategories, 'Belum ada kategori pengeluaran.')}
      </section>

      <section aria-label="Kategori Pemasukan" className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          Kategori Pemasukan ({incomeCategories.length})
        </h2>
        {renderCategoryGrid(incomeCategories, 'Belum ada kategori pemasukan.')}
      </section>
    </div>
  );
}
