import React from 'react';
import { formatIDR } from '../utils/format';

const FALLBACK_COLORS = ['#2563eb', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981', '#ef4444'];

export function DonutChart({ items = [], centerLabel = 'Total Keluar' }) {
  const total = items.reduce((acc, item) => acc + Number(item.total_amount || 0), 0);

  if (!items.length || total <= 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-slate-500">
          Belum ada data transaksi pada periode ini untuk ditampilkan di grafik.
        </p>
      </div>
    );
  }

  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;
  let cumulativeRatio = 0;

  const segments = items.map((item, idx) => {
    const amount = Number(item.total_amount || 0);
    const ratio = total > 0 ? amount / total : 0;
    const dashLength = ratio * circumference;
    const dashOffset = -cumulativeRatio * circumference;
    cumulativeRatio += ratio;

    return {
      ...item,
      color: item.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      percentage: Math.round(ratio * 100),
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset,
    };
  });

  return (
    <div className="flex flex-col md:flex-row items-center gap-6 pt-2">
      <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
        <svg
          viewBox="0 0 180 180"
          className="w-44 h-44 -rotate-90"
          role="img"
          aria-label={`Grafik donat ${centerLabel}: total ${formatIDR(total)}`}
        >
          <title>{`${centerLabel}: ${formatIDR(total)}`}</title>
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.category_id}
              cx="90"
              cy="90"
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              className="transition-all duration-500"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
          <span className="text-[11px] font-medium text-slate-500">{centerLabel}</span>
          <span className="text-base font-extrabold text-slate-900 leading-tight mt-0.5">
            {formatIDR(total, true)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {segments.map((seg) => (
          <div key={seg.category_id} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {seg.category_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {seg.percentage}% · {seg.transaction_count} transaksi
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-slate-900 shrink-0">
                {formatIDR(seg.total_amount)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, seg.percentage)}%`,
                  backgroundColor: seg.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
