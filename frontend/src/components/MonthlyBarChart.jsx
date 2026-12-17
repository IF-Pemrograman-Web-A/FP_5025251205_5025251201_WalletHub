import React from 'react';
import { formatIDR, formatMonthLabel } from '../utils/format';

export function MonthlyBarChart({ items = [] }) {
  if (!items.length) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-slate-500">
          Belum ada data bulanan untuk ditampilkan di grafik.
        </p>
      </div>
    );
  }

  const maxValue = Math.max(
    1,
    ...items.flatMap((m) => [Number(m.total_income || 0), Number(m.total_expense || 0)])
  );

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Pemasukan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" aria-hidden="true" />
          Pengeluaran
        </span>
      </div>

      <div
        className="grid gap-4 items-end pt-4 pb-2 px-2 min-h-[210px] border-b border-slate-200"
        style={{
          gridTemplateColumns: `repeat(${Math.min(items.length, 6)}, minmax(0, 1fr))`,
        }}
        role="img"
        aria-label="Grafik perbandingan pemasukan dan pengeluaran per bulan"
      >
        {items.slice(-6).map((row) => {
          const incomePct = Math.round((Number(row.total_income || 0) / maxValue) * 100);
          const expensePct = Math.round((Number(row.total_expense || 0) / maxValue) * 100);

          return (
            <div key={row.month} className="flex flex-col items-center gap-2">
              <div className="w-full h-36 flex items-end justify-center gap-1.5 sm:gap-2">
                <div
                  title={`Pemasukan ${formatMonthLabel(row.month)}: ${formatIDR(row.total_income)}`}
                  className="w-4 sm:w-6 bg-emerald-500 hover:bg-emerald-600 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(6, incomePct)}%` }}
                />
                <div
                  title={`Pengeluaran ${formatMonthLabel(row.month)}: ${formatIDR(row.total_expense)}`}
                  className="w-4 sm:w-6 bg-red-500 hover:bg-red-600 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(6, expensePct)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-700">
                {formatMonthLabel(row.month)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        {items.slice(-4).map((row) => (
          <div
            key={row.month}
            className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100"
          >
            <span className="font-bold text-slate-800">{formatMonthLabel(row.month, true)}</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-700 font-semibold">
                +{formatIDR(row.total_income, true)}
              </span>
              <span className="text-red-600 font-semibold">
                -{formatIDR(row.total_expense, true)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
