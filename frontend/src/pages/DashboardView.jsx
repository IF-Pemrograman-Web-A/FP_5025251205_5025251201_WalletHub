import React, { useState } from 'react';
import { ArrowRight, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { WalletTypeIcon, getWalletBadgeStyle } from '../components/CategoryIcon';
import { DonutChart } from '../components/DonutChart';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { TransactionRow } from '../components/TransactionRow';
import { formatIDR } from '../utils/format';

export function DashboardView({
  summary,
  wallets,
  recentTransactions,
  categorySummary,
  monthlySummary,
  selectedWalletId,
  onSelectWalletId,
  datePresets,
  selectedPresetId,
  onSelectPresetId,
  onOpenAddTransaction,
  onOpenAddWallet,
  onEditTransaction,
  onDeleteTransaction,
  onViewReceipt,
  onNavigate,
  loading,
}) {
  const [chartMode, setChartMode] = useState('category');
  const currentPreset = datePresets.find((p) => p.id === selectedPresetId) || datePresets[0];

  return (
    <div className="space-y-6">
      {/* Top Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dashboard Keuangan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan saldo multi-dompet, arus kas, dan catatan struk pribadimu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
            <label htmlFor="dash-wallet-filter" className="text-xs font-medium text-slate-500 mr-1.5">
              Dompet:
            </label>
            <select
              id="dash-wallet-filter"
              value={selectedWalletId}
              onChange={(e) => onSelectWalletId(e.target.value)}
              className="text-xs sm:text-sm font-bold text-blue-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
            <label htmlFor="dash-period-filter" className="sr-only">
              Filter Periode Tanggal
            </label>
            <select
              id="dash-period-filter"
              value={selectedPresetId}
              onChange={(e) => onSelectPresetId(e.target.value)}
              className="text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {datePresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {/* 3 Summary Cards (Responsive Hero on Mobile + 3 Columns on Desktop) */}
      <section aria-label="Kartu Angka Ringkasan" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Total Saldo Gabungan */}
        <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-blue-700 text-white p-6 shadow-lg shadow-blue-600/20 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-blue-100">
              {selectedWalletId ? 'Saldo Dompet Terpilih' : 'Total Saldo Gabungan'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">
              {summary.wallet_count ?? wallets.length} Dompet
            </span>
          </div>

          <p className="text-3xl sm:text-4xl font-extrabold tracking-tight my-3">
            {loading ? '...' : formatIDR(summary.total_balance)}
          </p>

          {/* Nested Income/Expense summary on Mobile (matches mobile mockup) */}
          <div className="grid grid-cols-2 gap-2.5 md:hidden mt-1">
            <div className="rounded-2xl bg-white/12 px-3 py-2">
              <span className="text-[11px] text-blue-100 block">▲ Pemasukan</span>
              <span className="text-sm font-extrabold text-emerald-300">
                {formatIDR(summary.total_income, true)}
              </span>
            </div>
            <div className="rounded-2xl bg-white/12 px-3 py-2">
              <span className="text-[11px] text-blue-100 block">▼ Pengeluaran</span>
              <span className="text-sm font-extrabold text-rose-200">
                {formatIDR(summary.total_expense, true)}
              </span>
            </div>
          </div>

          <p className="hidden md:block text-xs text-blue-100/90">
            Terakhir diperbarui · Baru saja
          </p>
        </div>

        {/* Card 2: Total Pemasukan */}
        <div className="hidden md:flex rounded-3xl bg-white border border-slate-200/80 p-6 shadow-2xs flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-500">
              Total Pemasukan ({currentPreset.monthTitle})
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              Masuk
            </span>
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 tracking-tight my-3">
            {loading ? '...' : formatIDR(summary.total_income)}
          </p>
          <p className="text-xs text-slate-500">
            {summary.income_count ?? 0} transaksi pemasukan tercatat
          </p>
        </div>

        {/* Card 3: Total Pengeluaran */}
        <div className="hidden md:flex rounded-3xl bg-white border border-slate-200/80 p-6 shadow-2xs flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-500">
              Total Pengeluaran ({currentPreset.monthTitle})
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold">
              <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
              Keluar
            </span>
          </div>
          <p className="text-3xl font-extrabold text-red-600 tracking-tight my-3">
            {loading ? '...' : formatIDR(summary.total_expense)}
          </p>
          <p className="text-xs text-slate-500">
            {summary.expense_count ?? 0} transaksi pengeluaran tercatat
          </p>
        </div>
      </section>

      {/* Dompet Saya Horizontal Section */}
      <section aria-label="Dompet Saya" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">Dompet Saya</h2>
          <button
            type="button"
            onClick={() => onNavigate('wallets')}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700"
          >
            Kelola Dompet
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {wallets.slice(0, 3).map((wallet) => {
            const style = getWalletBadgeStyle(wallet.type);
            const isSelected = String(selectedWalletId) === String(wallet.id);
            return (
              <button
                key={wallet.id}
                type="button"
                onClick={() =>
                  onSelectWalletId(isSelected ? '' : String(wallet.id))
                }
                className={`text-left rounded-2xl bg-white border p-4 flex items-center gap-3.5 transition-all hover:shadow-sm ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20'
                    : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}
                >
                  <WalletTypeIcon type={wallet.type} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    {style.label}
                  </span>
                  <span className="block text-sm font-bold text-slate-900 truncate">
                    {wallet.name}
                  </span>
                  <span className="block text-base font-extrabold text-slate-900 mt-0.5">
                    {formatIDR(wallet.balance)}
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenAddWallet}
            className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/50 hover:bg-blue-50/40 p-4 flex items-center justify-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-700 min-h-[84px] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Dompet
          </button>
        </div>
      </section>

      {/* Bottom 2-Column Grid: Chart + Latest Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Grafik Ringkasan */}
        <section
          aria-label="Grafik Ringkasan"
          className="xl:col-span-6 rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {chartMode === 'category'
                    ? 'Grafik Ringkasan Pengeluaran'
                    : 'Grafik Arus Kas Bulanan'}
                </h2>
                <p className="text-xs text-slate-500">
                  {chartMode === 'category'
                    ? `Distribusi berdasarkan kategori (${currentPreset.shortLabel})`
                    : 'Perbandingan pemasukan & pengeluaran per bulan'}
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setChartMode('category')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartMode === 'category'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Per Kategori
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('month')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartMode === 'month'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Per Bulan
                </button>
              </div>
            </div>

            {chartMode === 'category' ? (
              <DonutChart items={categorySummary} centerLabel="Total Keluar" />
            ) : (
              <MonthlyBarChart items={monthlySummary} />
            )}
          </div>
        </section>

        {/* Right: Catatan Transaksi Terbaru */}
        <section
          aria-label="Catatan Transaksi Terbaru"
          className="xl:col-span-6 rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-2xs"
        >
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Catatan Transaksi Terbaru
              </h2>
              <p className="text-xs text-slate-500">
                Dilengkapi kategori, dompet, dan lampiran foto struk
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 shrink-0"
            >
              Lihat Semua
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-semibold text-slate-600">
                Belum ada transaksi pada filter ini.
              </p>
              <button
                type="button"
                onClick={onOpenAddTransaction}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Catat Transaksi Pertama
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.slice(0, 5).map((tx) => (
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
        </section>
      </div>
    </div>
  );
}
