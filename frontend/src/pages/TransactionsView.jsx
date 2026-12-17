import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, RotateCcw, Search } from 'lucide-react';
import { fetchTransactions } from '../api/transactions';
import { TransactionRow } from '../components/TransactionRow';

export function TransactionsView({
  wallets,
  categories,
  pendingTransactions = [],
  refreshKey,
  onOpenAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onViewReceipt,
}) {
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 15, total: 0, total_pages: 1 });
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchTransactions({
        wallet_id: walletId,
        category_id: categoryId,
        type,
        start_date: startDate,
        end_date: endDate,
        search: search.trim(),
        page,
        limit: 15,
      });
      setItems(result.items);
      setMeta(result.meta);
    } catch {
      // Keep previous list if offline
    } finally {
      setLoading(false);
    }
  }, [walletId, categoryId, type, startDate, endDate, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const resetFilters = () => {
    setWalletId('');
    setCategoryId('');
    setType('');
    setStartDate('');
    setEndDate('');
    setSearch('');
    setPage(1);
  };

  const combinedItems = page === 1 ? [...pendingTransactions, ...items] : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Catatan Transaksi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Cari, filter per dompet &amp; rentang tanggal, serta kelola foto struk transaksimu.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddTransaction}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Tambah Transaksi
        </button>
      </div>

      {/* Filter Bar (Kriteria T3: Filter per dompet dan rentang tanggal + search) */}
      <section
        aria-label="Filter Transaksi"
        className="rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <label htmlFor="filter-search" className="block text-[11px] font-bold text-slate-500 mb-1">
              Cari Catatan / Kategori
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="filter-search"
                type="search"
                placeholder="Ketik kata kunci..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-wallet" className="block text-[11px] font-bold text-slate-500 mb-1">
              Dompet
            </label>
            <select
              id="filter-wallet"
              value={walletId}
              onChange={(e) => {
                setWalletId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-type" className="block text-[11px] font-bold text-slate-500 mb-1">
              Jenis &amp; Kategori
            </label>
            <select
              id="filter-type"
              value={categoryId ? `cat:${categoryId}` : type ? `type:${type}` : ''}
              onChange={(e) => {
                const val = e.target.value;
                if (val.startsWith('type:')) {
                  setType(val.slice(5));
                  setCategoryId('');
                } else if (val.startsWith('cat:')) {
                  setCategoryId(val.slice(4));
                  setType('');
                } else {
                  setType('');
                  setCategoryId('');
                }
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white"
            >
              <option value="">Semua Kategori</option>
              <option value="type:expense">Semua Pengeluaran</option>
              <option value="type:income">Semua Pemasukan</option>
              {categories.map((c) => (
                <option key={c.id} value={`cat:${c.id}`}>
                  {c.type === 'income' ? '▲' : '▼'} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-start" className="block text-[11px] font-bold text-slate-500 mb-1">
              Dari Tanggal
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-[11px] font-bold text-slate-500 mb-1">
              Sampai Tanggal
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <span>
            Menampilkan <strong>{combinedItems.length}</strong> dari{' '}
            <strong>{meta.total + pendingTransactions.length}</strong> catatan transaksi
          </span>
          {(walletId || categoryId || type || startDate || endDate || search) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-700"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Filter
            </button>
          )}
        </div>
      </section>

      {/* Transaction List */}
      <section aria-label="Daftar Transaksi" className="rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-6 shadow-2xs">
        {loading && combinedItems.length === 0 ? (
          <div className="py-12 text-center text-sm font-medium text-slate-500">
            Memuat transaksi...
          </div>
        ) : combinedItems.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-base font-bold text-slate-700">Tidak ada transaksi ditemukan</p>
            <p className="text-xs text-slate-500">
              Coba ubah filter pencarian atau tambahkan catatan transaksi baru.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {combinedItems.map((tx) => (
              <TransactionRow
                key={tx.client_id || tx.id}
                tx={tx}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
                onViewReceipt={onViewReceipt}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta.total_pages > 1 && (
          <div className="flex items-center justify-between pt-5 mt-5 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-500">
              Halaman {meta.page} dari {meta.total_pages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= meta.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
