import React, { useRef, useState } from 'react';
import { ExternalLink, Trash2, UploadCloud } from 'lucide-react';
import { Modal } from './Modal';
import { resolveReceiptUrl } from '../api/client';
import { formatDateID, formatIDR, validateReceiptFile } from '../utils/format';

export function ReceiptPreviewModal({
  transaction,
  isOpen,
  onClose,
  onUploadReceipt,
  onDeleteReceipt,
}) {
  const fileInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState('');

  if (!transaction) return null;

  const imageUrl = resolveReceiptUrl(transaction.receipt_url || transaction.receipt_image);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateReceiptFile(file);
    if (!check.valid) {
      setFileError(check.error);
      return;
    }

    setFileError('');
    setBusy(true);
    try {
      await onUploadReceipt(transaction.id, file);
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDeleteReceipt(transaction.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Lampiran Foto Struk" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {transaction.note || transaction.category_name}
            </p>
            <p className="text-xs text-slate-600">
              {formatDateID(transaction.transaction_date)} · {transaction.wallet_name}
            </p>
          </div>
          <span
            className={`text-sm font-bold ${
              transaction.type === 'income' ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {transaction.type === 'income' ? '+ ' : '- '}
            {formatIDR(transaction.amount)}
          </span>
        </div>

        {imageUrl ? (
          <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-3 flex flex-col items-center">
            <img
              src={imageUrl}
              alt={`Foto struk transaksi ${transaction.note || transaction.category_name}`}
              className="max-h-[52vh] w-auto rounded-lg object-contain shadow-xs bg-white"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">Belum ada foto struk pada transaksi ini.</p>
          </div>
        )}

        {fileError && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {fileError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
              id="replace-receipt-input"
            />
            <label
              htmlFor="replace-receipt-input"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer ${
                busy ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <UploadCloud className="w-4 h-4 text-blue-600" aria-hidden="true" />
              {imageUrl ? 'Ganti Struk' : 'Unggah Struk'}
            </label>

            {imageUrl && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Hapus Struk
              </button>
            )}
          </div>

          {imageUrl && (
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Buka Penuh
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}
