import React, { useEffect, useState } from 'react';
import { fetchSummaryByCategory } from '../api/summary';
import { DonutChart } from '../components/DonutChart';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { formatIDR, formatMonthLabel } from '../utils/format';

export function ReportsView({
  summary,
  wallets,
  expenseByCategory,
  monthlySummary,
  selectedWalletId,
  onSelectWalletId,
  datePresets,
  selectedPresetId,
  onSelectPresetId,
}) {
  const [incomeByCategory, setIncomeByCategory] = useState([]);
  const currentPreset = datePresets.find((p) => p.id === selectedPresetId) || datePresets[0];

  useEffect(() => {
    let active = true;
    fetchSummaryByCategory({
      type: 'income',
      wallet_id: selectedWalletId,
      start_date: currentPreset.startDate,
      end_date: currentPreset.endDate,
    })
      .then((rows) => {
        if (active) setIncomeByCategory(rows);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [selectedWalletId, currentPreset]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Laporan &amp; Grafik
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Analisis distribusi pengeluaran, sumber pemasukan, dan tren arus kas bulanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2">
            <label htmlFor="rep-wallet" className="text-xs font-medium text-slate-500 mr-1.5">
              Dompet:
            </label>
            <select
              id="rep-wallet"
              value={selectedWalletId}
              onChange={(e) => onSelectWalletId(e.target.value)}
              className="text-xs sm:text-sm font-bold text-blue-700 bg-transparent focus:outline-none"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2">
            <label htmlFor="rep-period" className="sr-only">
              Periode Laporan
            </label>
            <select
              id="rep-period"
              value={selectedPresetId}
              onChange={(e) => onSelectPresetId(e.target.value)}
              className="text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none"
            >
              {datePresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Net Cashflow Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <span className="text-xs font-semibold text-slate-500">Total Pemasukan</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {formatIDR(summary.total_income)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <span className="text-xs font-semibold text-slate-500">Total Pengeluaran</span>
          <p className="text-2xl font-extrabold text-red-600 mt-1">
            {formatIDR(summary.total_expense)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <span className="text-xs font-semibold text-slate-500">Selisih Arus Kas (Net)</span>
          <p
            className={`text-2xl font-extrabold mt-1 ${
              Number(summary.net_cashflow || 0) >= 0 ? 'text-blue-600' : 'text-red-600'
            }`}
          >
            {Number(summary.net_cashflow || 0) >= 0 ? '+ ' : ''}
            {formatIDR(summary.net_cashflow)}
          </p>
        </div>
      </div>

      {/* 2 Donut Charts: Expense by Category & Income by Category */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-2xs">
          <h2 className="text-lg font-extrabold text-slate-900">Distribusi Pengeluaran</h2>
          <p className="text-xs text-slate-500 mb-4">
            Berdasarkan kategori pada periode {currentPreset.label}
          </p>
          <DonutChart items={expenseByCategory} centerLabel="Total Keluar" />
        </section>

        <section className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-2xs">
          <h2 className="text-lg font-extrabold text-slate-900">Sumber Pemasukan</h2>
          <p className="text-xs text-slate-500 mb-4">
            Berdasarkan kategori pada periode {currentPreset.label}
          </p>
          <DonutChart items={incomeByCategory} centerLabel="Total Masuk" />
        </section>
      </div>

      {/* Monthly Trend Chart & Table */}
      <section className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-6">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Tren Arus Kas Bulanan</h2>
          <p className="text-xs text-slate-500">
            Perbandingan total pemasukan, pengeluaran, dan selisih bersih tiap bulan
          </p>
        </div>

        <MonthlyBarChart items={monthlySummary} />

        {monthlySummary.length > 0 && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Bulan</th>
                  <th className="py-2.5 px-4">Transaksi</th>
                  <th className="py-2.5 px-4">Pemasukan</th>
                  <th className="py-2.5 px-4">Pengeluaran</th>
                  <th className="py-2.5 pl-4 text-right">Arus Kas Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlySummary.map((m) => (
                  <tr key={m.month} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {formatMonthLabel(m.month, true)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{m.transaction_count} catatan</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600">
                      {formatIDR(m.total_income)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-red-600">
                      {formatIDR(m.total_expense)}
                    </td>
                    <td
                      className={`py-3 pl-4 text-right font-extrabold ${
                        m.net_cashflow >= 0 ? 'text-blue-700' : 'text-red-600'
                      }`}
                    >
                      {m.net_cashflow >= 0 ? '+ ' : ''}
                      {formatIDR(m.net_cashflow)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
