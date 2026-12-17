import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileImage, Lightbulb, UploadCloud, WifiOff } from 'lucide-react';
import { Modal } from './Modal';
import { formatIDR, getTodayISO, validateReceiptFile } from '../utils/format';

export function TransactionForm({
  isOpen,
  onClose,
  onSubmit,
  wallets = [],
  categories = [],
  initialData = null,
  isOffline = false,
}) {
  const isEdit = Boolean(initialData?.id);
  const fileInputRef = useRef(null);

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptMeta, setReceiptMeta] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setType(initialData.type || 'expense');
      setAmount(String(initialData.amount ?? ''));
      setWalletId(String(initialData.wallet_id ?? ''));
      setCategoryId(String(initialData.category_id ?? ''));
      setTransactionDate(initialData.transaction_date || getTodayISO());
      setNote(initialData.note || '');
    } else {
      const defaultType = 'expense';
      setType(defaultType);
      setAmount('');
      setWalletId(wallets[0] ? String(wallets[0].id) : '');
      const firstCat = categories.find((c) => c.type === defaultType);
      setCategoryId(firstCat ? String(firstCat.id) : '');
      setTransactionDate(getTodayISO());
      setNote('');
    }
    setReceiptFile(null);
    setReceiptMeta(null);
    setErrors({});
  }, [isOpen, initialData, wallets, categories]);

  // Keep selected category aligned with selected transaction type
  useEffect(() => {
    if (!isOpen) return;
    const exists = filteredCategories.some((c) => String(c.id) === String(categoryId));
    if (!exists) {
      setCategoryId(filteredCategories[0] ? String(filteredCategories[0].id) : '');
    }
  }, [type, filteredCategories, categoryId, isOpen]);

  const selectedWallet = useMemo(
    () => wallets.find((w) => String(w.id) === String(walletId)) || null,
    [wallets, walletId]
  );

  const projectedBalance = useMemo(() => {
    if (!selectedWallet) return null;
    const numericAmount = Number(amount) || 0;
    if (numericAmount <= 0) return null;

    let baseBalance = Number(selectedWallet.balance || 0);
    if (isEdit && Number(initialData?.wallet_id) === Number(selectedWallet.id)) {
      const oldAmt = Number(initialData.amount || 0);
      baseBalance += initialData.type === 'income' ? -oldAmt : oldAmt;
    }

    return type === 'income' ? baseBalance + numericAmount : baseBalance - numericAmount;
  }, [selectedWallet, amount, type, isEdit, initialData]);

  const handleReceiptSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateReceiptFile(file);
    if (!validation.valid) {
      setReceiptFile(null);
      setReceiptMeta(null);
      setErrors((prev) => ({ ...prev, receipt: validation.error }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setReceiptFile(file);
    setReceiptMeta({
      name: file.name,
      sizeLabel: validation.sizeLabel,
      extLabel: validation.extLabel,
    });
    setErrors((prev) => ({ ...prev, receipt: null }));
  };

  const clearReceipt = () => {
    setReceiptFile(null);
    setReceiptMeta(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    const numAmount = Number(amount);
    if (!amount || Number.isNaN(numAmount) || numAmount <= 0) {
      nextErrors.amount = 'Masukkan nominal transaksi lebih dari Rp 0.';
    }
    if (!walletId) {
      nextErrors.wallet_id = 'Pilih dompet terlebih dahulu.';
    }
    if (!categoryId) {
      nextErrors.category_id = 'Pilih kategori terlebih dahulu.';
    }
    if (!transactionDate) {
      nextErrors.transaction_date = 'Tanggal transaksi wajib diisi.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const chosenCategory = filteredCategories.find((c) => String(c.id) === String(categoryId));

    setSubmitting(true);
    setErrors({});
    try {
      await onSubmit({
        id: initialData?.id,
        type,
        amount: numAmount,
        wallet_id: Number(walletId),
        category_id: Number(categoryId),
        transaction_date: transactionDate,
        note: note.trim(),
        receipt: receiptFile,
        wallet_name: selectedWallet?.name,
        wallet_type: selectedWallet?.type,
        category_name: chosenCategory?.name,
        category_icon: chosenCategory?.icon,
        category_color: chosenCategory?.color,
      });
      onClose();
    } catch (err) {
      setErrors({
        form: err?.message || 'Gagal menyimpan transaksi.',
        ...(err?.errors || {}),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Ubah Transaksi' : 'Tambah Transaksi'}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {isOffline && !isEdit && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Mode Offline Aktif:</strong> Transaksi akan disimpan di{' '}
              <strong>IndexedDB</strong> dan disinkronkan otomatis saat kembali online (foto struk
              dapat diunggah setelah online).
            </span>
          </div>
        )}

        {errors.form && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {errors.form}
          </div>
        )}

        {/* Segmented Type Toggle: Pengeluaran | Pemasukan */}
        <div
          role="radiogroup"
          aria-label="Jenis Transaksi"
          className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-slate-100"
        >
          <button
            type="button"
            role="radio"
            aria-checked={type === 'expense'}
            onClick={() => setType('expense')}
            className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
              type === 'expense'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={type === 'income'}
            onClick={() => setType('income')}
            className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
              type === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pemasukan
          </button>
        </div>

        {/* Nominal (IDR) */}
        <div>
          <label htmlFor="tx-amount" className="block text-xs font-semibold text-slate-600 mb-1">
            Nominal (IDR)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-extrabold text-slate-500">
              Rp
            </span>
            <input
              id="tx-amount"
              type="number"
              min="1"
              step="any"
              required
              placeholder="35000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xl font-extrabold text-slate-900 placeholder:text-slate-300"
            />
          </div>
          {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount}</p>}
        </div>

        {/* Wallet & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="tx-wallet" className="block text-xs font-semibold text-slate-600 mb-1">
              Dompet
            </label>
            <select
              id="tx-wallet"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800"
            >
              {wallets.length === 0 && <option value="">Belum ada dompet</option>}
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatIDR(w.balance, true)})
                </option>
              ))}
            </select>
            {errors.wallet_id && <p className="mt-1 text-xs text-red-600">{errors.wallet_id}</p>}
          </div>

          <div>
            <label htmlFor="tx-date" className="block text-xs font-semibold text-slate-600 mb-1">
              Tanggal
            </label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800"
            />
            {errors.transaction_date && (
              <p className="mt-1 text-xs text-red-600">{errors.transaction_date}</p>
            )}
          </div>
        </div>

        {/* Category */}
        <div>
          <label htmlFor="tx-category" className="block text-xs font-semibold text-slate-600 mb-1">
            Kategori ({type === 'expense' ? 'Pengeluaran' : 'Pemasukan'})
          </label>
          <select
            id="tx-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800"
          >
            {filteredCategories.length === 0 && (
              <option value="">Belum ada kategori — buat di menu Kategori</option>
            )}
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.category_id && <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>}
        </div>

        {/* Note */}
        <div>
          <label htmlFor="tx-note" className="block text-xs font-semibold text-slate-600 mb-1">
            Catatan (Opsional)
          </label>
          <input
            id="tx-note"
            type="text"
            maxLength={255}
            placeholder="Contoh: Makan siang di Kantin Pusat ITS"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400"
          />
        </div>

        {/* Receipt Upload (Media Support - R4) */}
        {!isOffline && (
          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-1">
              Foto Struk (Media · Opsional)
            </span>
            <input
              ref={fileInputRef}
              id="tx-receipt"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReceiptSelect}
              className="hidden"
            />

            {receiptMeta ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-3.5 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                    <FileImage className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{receiptMeta.name}</p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      ✓ Valid ({receiptMeta.sizeLabel} · {receiptMeta.extLabel}) · Siap unggah
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearReceipt}
                  className="text-xs font-bold text-red-600 hover:text-red-700 px-2 py-1"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <label
                htmlFor="tx-receipt"
                className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/40 px-4 py-3 text-xs font-semibold text-slate-600 hover:text-blue-700 cursor-pointer transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>
                  {initialData?.receipt_image
                    ? 'Ganti foto struk (JPG, PNG, WEBP · maks 2 MB)'
                    : 'Pilih foto struk (JPG, PNG, WEBP · maks 2 MB)'}
                </span>
              </label>
            )}
            {errors.receipt && <p className="mt-1 text-xs text-red-600">{errors.receipt}</p>}
          </div>
        )}

        {/* Live Balance Preview Banner */}
        {selectedWallet && projectedBalance !== null && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80 px-3.5 py-2.5 text-xs text-amber-950">
            <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Saldo <strong>{selectedWallet.name}</strong> otomatis{' '}
              {type === 'income' ? 'bertambah' : 'berkurang'} menjadi{' '}
              <strong>{formatIDR(projectedBalance)}</strong> setelah disimpan.
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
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
            disabled={submitting || wallets.length === 0 || filteredCategories.length === 0}
            className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
          >
            {submitting
              ? 'Menyimpan...'
              : isEdit
              ? 'Simpan Perubahan'
              : 'Simpan Transaksi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
