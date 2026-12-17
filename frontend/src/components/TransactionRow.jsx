import React from 'react';
import { Paperclip, Pencil, Trash2, Clock } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { formatDateID, formatIDR } from '../utils/format';

export function TransactionRow({
  tx,
  onEdit,
  onDelete,
  onViewReceipt,
  compact = false,
}) {
  const isIncome = tx.type === 'income';
  const isPending = Boolean(tx.is_offline_pending);
  const badgeColor = tx.category_color || (isIncome ? '#10b981' : '#2563eb');

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white px-3.5 sm:px-4 py-3 transition-all">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: `${badgeColor}18`,
            color: badgeColor,
          }}
        >
          <CategoryIcon icon={tx.category_icon} className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">
            {tx.note || tx.category_name}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-slate-500">
            <span>{formatDateID(tx.transaction_date)}</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 font-semibold text-[11px]">
              {tx.wallet_name}
            </span>

            {tx.receipt_image && (
              <button
                type="button"
                onClick={() => onViewReceipt?.(tx)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold text-[11px] transition-colors"
              >
                <Paperclip className="w-3 h-3" aria-hidden="true" />
                Foto Struk
              </button>
            )}

            {isPending && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[11px]">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Antrean Offline
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span
          className={`text-sm font-extrabold whitespace-nowrap ${
            isIncome ? 'text-emerald-600' : 'text-red-600'
          }`}
        >
          {isIncome ? '+ ' : '- '}
          {formatIDR(tx.amount, compact)}
        </span>

        {!isPending && (
          <div className="flex items-center gap-1">
            {!tx.receipt_image && onViewReceipt && (
              <button
                type="button"
                onClick={() => onViewReceipt(tx)}
                aria-label={`Unggah struk untuk ${tx.note || tx.category_name}`}
                title="Unggah Foto Struk"
                className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit?.(tx)}
              aria-label={`Ubah transaksi ${tx.note || tx.category_name}`}
              title="Ubah Transaksi"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(tx)}
              aria-label={`Hapus transaksi ${tx.note || tx.category_name}`}
              title="Hapus Transaksi"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
