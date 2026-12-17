import React from 'react';
import { Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { WalletTypeIcon, getWalletBadgeStyle } from '../components/CategoryIcon';
import { formatIDR } from '../utils/format';

export function WalletsView({
  wallets,
  onOpenCreate,
  onOpenEdit,
  onOpenDelete,
  isOffline,
}) {
  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dompet Saya
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola dompet tunai, rekening bank, dan e-wallet beserta saldonya.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreate}
          disabled={isOffline}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Tambah Dompet
        </button>
      </div>

      {/* Total Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center">
            <Wallet className="w-6 h-6 text-blue-300" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs font-semibold text-blue-200 uppercase tracking-wider">
              Total Akumulasi ({wallets.length} Dompet)
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold mt-0.5">
              {formatIDR(totalBalance)}
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-300 max-w-xs">
          Saldo setiap dompet otomatis bertambah atau berkurang saat kamu mencatat, mengubah, atau
          menghapus transaksi.
        </p>
      </div>

      {wallets.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-12 text-center">
          <p className="text-base font-bold text-slate-700">Belum ada dompet terdaftar</p>
          <p className="text-sm text-slate-500 mt-1">
            Buat minimal satu dompet (Tunai, Bank, atau E-Wallet) sebelum mencatat transaksi.
          </p>
          <button
            type="button"
            onClick={onOpenCreate}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Buat Dompet Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wallets.map((wallet) => {
            const style = getWalletBadgeStyle(wallet.type);
            return (
              <div
                key={wallet.id}
                className="rounded-3xl bg-white border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between gap-5 hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${style.iconBg}`}
                    >
                      <WalletTypeIcon type={wallet.type} className="w-6 h-6" />
                    </div>
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold tracking-wider ${style.bg}`}
                      >
                        {style.label}
                      </span>
                      <h2 className="text-lg font-extrabold text-slate-900 mt-1">
                        {wallet.name}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => onOpenEdit(wallet)}
                      aria-label={`Ubah dompet ${wallet.name}`}
                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => onOpenDelete(wallet)}
                      aria-label={`Hapus dompet ${wallet.name}`}
                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-slate-500">Saldo Aktif</span>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatIDR(wallet.balance)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
