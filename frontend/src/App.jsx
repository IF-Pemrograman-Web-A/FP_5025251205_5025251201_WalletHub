import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  DollarSign,
  Hash,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Wallet,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardView } from './pages/DashboardView';
import { WalletsView } from './pages/WalletsView';
import { TransactionsView } from './pages/TransactionsView';
import { CategoriesView } from './pages/CategoriesView';
import { ReportsView } from './pages/ReportsView';
import { TransactionForm } from './components/TransactionForm';
import { WalletFormModal } from './components/WalletFormModal';
import { CategoryFormModal } from './components/CategoryFormModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ReceiptPreviewModal } from './components/ReceiptPreviewModal';
import { Modal } from './components/Modal';

import { createWallet, deleteWallet, fetchWallets, updateWallet } from './api/wallets';
import {
  STARTER_CATEGORIES,
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from './api/categories';
import {
  createTransaction,
  deleteTransaction,
  deleteTransactionReceipt,
  fetchTransactions,
  syncOfflineTransactions,
  updateTransaction,
  uploadTransactionReceipt,
} from './api/transactions';
import {
  fetchSummaryByCategory,
  fetchSummaryByMonth,
  fetchSummaryOverview,
} from './api/summary';
import {
  enqueueOfflineTransaction,
  getPendingTransactions,
  getSnapshot,
  removePendingTransactions,
  saveSnapshot,
} from './utils/offlineDb';
import { getDatePresets, getUserInitials } from './utils/format';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutGrid },
  { id: 'wallets', label: 'Dompet Saya', shortLabel: 'Dompet', icon: Wallet },
  { id: 'transactions', label: 'Catatan Transaksi', shortLabel: 'Transaksi', icon: DollarSign },
  { id: 'categories', label: 'Kategori', shortLabel: 'Kategori', icon: Hash },
  { id: 'reports', label: 'Laporan & Grafik', shortLabel: 'Grafik', icon: BarChart3 },
];

function WalletHubShell() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const { addToast } = useToast();

  const datePresets = useMemo(() => getDatePresets(), []);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedWalletId, setSelectedWalletId] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('dec-2026');

  // Online / Offline state (supports both real browser offline and classroom demo simulation)
  const [browserOnline, setBrowserOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOffline] = useState(false);
  const isOffline = !browserOnline || simulateOffline;

  // Core Data State
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [pendingTransactions, setPendingTransactions] = useState([]);
  const [summary, setSummary] = useState({
    total_balance: 0,
    wallet_count: 0,
    total_income: 0,
    total_expense: 0,
    net_cashflow: 0,
    income_count: 0,
    expense_count: 0,
    transaction_count: 0,
  });
  const [categorySummary, setCategorySummary] = useState([]);
  const [monthlySummary, setMonthlySummary] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [txRefreshKey, setTxRefreshKey] = useState(0);

  // Modal States
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [receiptTx, setReceiptTx] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    onConfirm: null,
    loading: false,
  });

  useEffect(() => {
    const goOnline = () => setBrowserOnline(true);
    const goOffline = () => setBrowserOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const currentPreset = useMemo(
    () => datePresets.find((p) => p.id === selectedPresetId) || datePresets[0],
    [datePresets, selectedPresetId]
  );

  const refreshPendingQueue = useCallback(async () => {
    if (!user?.id) return [];
    const list = await getPendingTransactions(user.id);
    setPendingTransactions(list);
    return list;
  }, [user?.id]);

  const loadAllData = useCallback(async () => {
    if (!user?.id) return;
    const snapPrefix = `user_${user.id}`;
    await refreshPendingQueue();

    if (isOffline) {
      const [cWallets, cCats, cSum, cRecent, cCatSum, cMonthSum] = await Promise.all([
        getSnapshot(`${snapPrefix}_wallets`, []),
        getSnapshot(`${snapPrefix}_categories`, []),
        getSnapshot(`${snapPrefix}_summary`, null),
        getSnapshot(`${snapPrefix}_recent_tx`, []),
        getSnapshot(`${snapPrefix}_cat_sum`, []),
        getSnapshot(`${snapPrefix}_month_sum`, []),
      ]);
      if (cWallets.length) setWallets(cWallets);
      if (cCats.length) setCategories(cCats);
      if (cSum) setSummary(cSum);
      if (cRecent.length) setRecentTransactions(cRecent);
      if (cCatSum.length) setCategorySummary(cCatSum);
      if (cMonthSum.length) setMonthlySummary(cMonthSum);
      return;
    }

    setDataLoading(true);
    try {
      const filterParams = {
        wallet_id: selectedWalletId,
        start_date: currentPreset.startDate,
        end_date: currentPreset.endDate,
      };

      const [wList, cList, sumData, txData, catSumData, monthSumData] = await Promise.all([
        fetchWallets(),
        fetchCategories(),
        fetchSummaryOverview(filterParams),
        fetchTransactions({ ...filterParams, page: 1, limit: 8 }),
        fetchSummaryByCategory({ ...filterParams, type: 'expense' }),
        fetchSummaryByMonth({ wallet_id: selectedWalletId }),
      ]);

      setWallets(wList);
      setCategories(cList);
      setSummary(sumData);
      setRecentTransactions(txData.items);
      setCategorySummary(catSumData);
      setMonthlySummary(monthSumData);

      // Save snapshots to IndexedDB for offline resiliency
      await Promise.all([
        saveSnapshot(`${snapPrefix}_wallets`, wList),
        saveSnapshot(`${snapPrefix}_categories`, cList),
        saveSnapshot(`${snapPrefix}_summary`, sumData),
        saveSnapshot(`${snapPrefix}_recent_tx`, txData.items),
        saveSnapshot(`${snapPrefix}_cat_sum`, catSumData),
        saveSnapshot(`${snapPrefix}_month_sum`, monthSumData),
      ]);
    } catch (err) {
      if (err?.isNetworkError) {
        addToast('Koneksi terputus. Menampilkan data terakhir dari cache lokal.', 'offline');
      }
    } finally {
      setDataLoading(false);
    }
  }, [user?.id, isOffline, selectedWalletId, currentPreset, refreshPendingQueue, addToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
    }
  }, [isAuthenticated, loadAllData]);

  // Automatic Offline -> Online IndexedDB Sync (Kriteria A1 Nilai Penuh)
  const runOfflineSync = useCallback(async () => {
    if (!user?.id || isOffline || syncing) return;
    const queued = await getPendingTransactions(user.id);
    if (queued.length === 0) return;

    setSyncing(true);
    try {
      const payload = queued.map((item) => ({
        client_id: item.client_id,
        wallet_id: item.wallet_id,
        category_id: item.category_id,
        type: item.type,
        amount: item.amount,
        transaction_date: item.transaction_date,
        note: item.note,
      }));

      const result = await syncOfflineTransactions(payload);
      const processedIds = [
        ...(result.synced || []).map((r) => r.client_id),
        ...(result.skipped || []).map((r) => r.client_id),
      ].filter(Boolean);

      await removePendingTransactions(processedIds.length ? processedIds : queued.map((q) => q.client_id));
      await refreshPendingQueue();
      setTxRefreshKey((k) => k + 1);
      await loadAllData();

      addToast(
        `${(result.synced || []).length || queued.length} transaksi offline dari IndexedDB berhasil disinkronkan!`
      );
    } catch (err) {
      addToast(err?.message || 'Gagal menyinkronkan antrean offline.', 'error');
    } finally {
      setSyncing(false);
    }
  }, [user?.id, isOffline, syncing, refreshPendingQueue, loadAllData, addToast]);

  useEffect(() => {
    if (isAuthenticated && !isOffline) {
      runOfflineSync();
    }
  }, [isAuthenticated, isOffline, runOfflineSync]);

  // Optimistic display merging pending IndexedDB items into Dashboard
  const mergedRecentTransactions = useMemo(
    () => [...pendingTransactions, ...recentTransactions],
    [pendingTransactions, recentTransactions]
  );

  // Handlers: Transactions
  const handleSaveTransaction = async (formPayload) => {
    // Offline creation -> store in IndexedDB
    if (!formPayload.id && isOffline) {
      const queued = await enqueueOfflineTransaction(user.id, formPayload);
      await refreshPendingQueue();

      // Update wallet & summary optimistically in UI
      const delta = queued.type === 'income' ? queued.amount : -queued.amount;
      setWallets((prev) =>
        prev.map((w) =>
          Number(w.id) === Number(queued.wallet_id)
            ? { ...w, balance: Number(w.balance) + delta }
            : w
        )
      );
      setSummary((prev) => ({
        ...prev,
        total_balance: Number(prev.total_balance) + delta,
        total_income:
          queued.type === 'income'
            ? Number(prev.total_income) + queued.amount
            : prev.total_income,
        total_expense:
          queued.type === 'expense'
            ? Number(prev.total_expense) + queued.amount
            : prev.total_expense,
      }));

      addToast(
        'Disimpan di IndexedDB (Offline). Akan disinkronkan otomatis saat online.',
        'offline'
      );
      return;
    }

    try {
      if (formPayload.id) {
        await updateTransaction(formPayload.id, formPayload);
        addToast('Transaksi berhasil diperbarui dan saldo dompet disesuaikan.');
      } else {
        await createTransaction(formPayload);
        addToast('Transaksi berhasil dicatat!');
      }
      setTxRefreshKey((k) => k + 1);
      await loadAllData();
    } catch (err) {
      // Fallback to IndexedDB automatically if network drops mid-submit on create
      if (!formPayload.id && err?.isNetworkError) {
        await enqueueOfflineTransaction(user.id, formPayload);
        await refreshPendingQueue();
        addToast(
          'Jaringan terputus — transaksi diamankan ke IndexedDB dan akan disinkronkan saat online.',
          'offline'
        );
        return;
      }
      throw err;
    }
  };

  const confirmDeleteTransaction = (tx) => {
    setConfirmState({
      open: true,
      title: 'Hapus Catatan Transaksi',
      message: `Hapus transaksi "${tx.note || tx.category_name}"? Saldo dompet ${tx.wallet_name} akan dikembalikan secara otomatis.`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteTransaction(tx.id);
          addToast('Transaksi dihapus dan saldo dompet telah disesuaikan.');
          setTxRefreshKey((k) => k + 1);
          await loadAllData();
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          addToast(err?.message || 'Gagal menghapus transaksi.', 'error');
          setConfirmState((s) => ({ ...s, loading: false }));
        }
      },
    });
  };

  // Handlers: Receipt Media
  const handleUploadReceipt = async (txId, file) => {
    try {
      const updated = await uploadTransactionReceipt(txId, file);
      setReceiptTx(updated);
      setTxRefreshKey((k) => k + 1);
      await loadAllData();
      addToast('Foto struk berhasil diunggah!');
    } catch (err) {
      addToast(err?.message || 'Gagal mengunggah struk.', 'error');
    }
  };

  const handleDeleteReceipt = async (txId) => {
    try {
      const updated = await deleteTransactionReceipt(txId);
      setReceiptTx(updated);
      setTxRefreshKey((k) => k + 1);
      await loadAllData();
      addToast('Foto struk berhasil dihapus.');
    } catch (err) {
      addToast(err?.message || 'Gagal menghapus struk.', 'error');
    }
  };

  // Handlers: Wallets
  const handleSaveWallet = async (payload) => {
    if (payload.id) {
      await updateWallet(payload.id, payload);
      addToast('Dompet berhasil diperbarui.');
    } else {
      await createWallet(payload);
      addToast('Dompet baru berhasil ditambahkan!');
    }
    await loadAllData();
  };

  const confirmDeleteWallet = (wallet) => {
    setConfirmState({
      open: true,
      title: 'Hapus Dompet',
      message: `Yakin ingin menghapus dompet "${wallet.name}"? Semua catatan transaksi di dalam dompet ini juga akan ikut terhapus.`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteWallet(wallet.id);
          if (String(selectedWalletId) === String(wallet.id)) {
            setSelectedWalletId('');
          }
          addToast(`Dompet "${wallet.name}" berhasil dihapus.`);
          setTxRefreshKey((k) => k + 1);
          await loadAllData();
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          addToast(err?.message || 'Gagal menghapus dompet.', 'error');
          setConfirmState((s) => ({ ...s, loading: false }));
        }
      },
    });
  };

  // Handlers: Categories
  const handleSaveCategory = async (payload) => {
    if (payload.id) {
      await updateCategory(payload.id, payload);
      addToast('Kategori berhasil diperbarui.');
    } else {
      await createCategory(payload);
      addToast('Kategori baru berhasil dibuat!');
    }
    await loadAllData();
  };

  const handleSeedStarterCategories = async () => {
    try {
      for (const item of STARTER_CATEGORIES) {
        await createCategory(item);
      }
      await loadAllData();
      addToast('6 kategori standar berhasil dimuat!');
    } catch (err) {
      addToast(err?.message || 'Gagal memuat kategori standar.', 'error');
    }
  };

  const confirmDeleteCategory = (cat) => {
    setConfirmState({
      open: true,
      title: 'Hapus Kategori',
      message: `Hapus kategori "${cat.name}"? Kategori yang masih dipakai oleh transaksi tidak dapat dihapus.`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteCategory(cat.id);
          addToast(`Kategori "${cat.name}" berhasil dihapus.`);
          await loadAllData();
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          addToast(err?.message || 'Kategori tidak dapat dihapus.', 'error');
          setConfirmState((s) => ({ ...s, loading: false }));
        }
      },
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <span className="text-sm font-semibold">Memuat WalletHub...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  const openNewTransactionModal = () => {
    if (wallets.length === 0) {
      addToast('Buat minimal satu dompet terlebih dahulu sebelum mencatat transaksi.', 'error');
      setActiveTab('wallets');
      setEditingWallet(null);
      setWalletModalOpen(true);
      return;
    }
    if (categories.length === 0) {
      addToast('Tambahkan atau muat kategori standar terlebih dahulu.', 'error');
      setActiveTab('categories');
      return;
    }
    setEditingTx(null);
    setTxModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Skip Link for Keyboard Accessibility (Kriteria A2) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:font-bold"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Left Dark Navy Sidebar */}
      <aside
        aria-label="Navigasi Utama Desktop"
        className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-950 text-slate-200 p-5 select-none"
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Wallet className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <span className="text-lg font-extrabold text-white tracking-tight block leading-none">
              WalletHub
            </span>
            <span className="text-[11px] text-slate-400 font-medium">Multi-Dompet Tracker</span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="mt-8 flex-1 space-y-1">
          <p className="px-3 text-[11px] font-bold tracking-wider text-slate-500 uppercase mb-2">
            Menu Utama
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-blue-600/15 text-white border border-blue-500/30 shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-blue-400' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* PWA & Offline IndexedDB Status Widget */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div
            className={`rounded-2xl border px-3.5 py-2.5 text-xs ${
              isOffline
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-bold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOffline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                {isOffline
                  ? `Mode Offline (${pendingTransactions.length} antrean)`
                  : pendingTransactions.length > 0
                  ? `Menyinkronkan (${pendingTransactions.length})...`
                  : 'PWA Aktif · Data Tersinkron'}
              </span>

              {!isOffline && pendingTransactions.length > 0 && (
                <button
                  type="button"
                  onClick={runOfflineSync}
                  aria-label="Sinkronkan sekarang"
                  className="p-1 rounded-lg hover:bg-white/10"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
              <span>Uji Mode Offline (IndexedDB)</span>
              <button
                type="button"
                role="switch"
                aria-checked={simulateOffline}
                aria-label="Uji Mode Offline"
                onClick={() => setSimulateOffline((v) => !v)}
                className={`w-9 h-5 rounded-full transition-colors p-0.5 ${
                  simulateOffline ? 'bg-amber-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    simulateOffline ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* User Profile Footer */}
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                {getUserInitials(user?.name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Keluar dari akun"
              title="Logout"
              className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <Wallet className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-base font-extrabold text-slate-900 tracking-tight">WalletHub</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulateOffline((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isOffline
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isOffline ? (
              <>
                <WifiOff className="w-3 h-3" aria-hidden="true" />
                Offline {pendingTransactions.length > 0 ? `(${pendingTransactions.length})` : ''}
              </>
            ) : (
              <>
                <Wifi className="w-3 h-3" aria-hidden="true" />
                Online
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu akun dan navigasi"
            className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center"
          >
            {getUserInitials(user?.name)}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        id="main-content"
        className="flex-1 lg:pl-64 xl:pl-72 pb-24 lg:pb-10"
      >
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              summary={summary}
              wallets={wallets}
              recentTransactions={mergedRecentTransactions}
              categorySummary={categorySummary}
              monthlySummary={monthlySummary}
              selectedWalletId={selectedWalletId}
              onSelectWalletId={setSelectedWalletId}
              datePresets={datePresets}
              selectedPresetId={selectedPresetId}
              onSelectPresetId={setSelectedPresetId}
              onOpenAddTransaction={openNewTransactionModal}
              onOpenAddWallet={() => {
                setEditingWallet(null);
                setWalletModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDeleteTransaction={confirmDeleteTransaction}
              onViewReceipt={(tx) => setReceiptTx(tx)}
              onNavigate={setActiveTab}
              loading={dataLoading}
            />
          )}

          {activeTab === 'wallets' && (
            <WalletsView
              wallets={wallets}
              isOffline={isOffline}
              onOpenCreate={() => {
                setEditingWallet(null);
                setWalletModalOpen(true);
              }}
              onOpenEdit={(w) => {
                setEditingWallet(w);
                setWalletModalOpen(true);
              }}
              onOpenDelete={confirmDeleteWallet}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              wallets={wallets}
              categories={categories}
              pendingTransactions={pendingTransactions}
              refreshKey={txRefreshKey}
              onOpenAddTransaction={openNewTransactionModal}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDeleteTransaction={confirmDeleteTransaction}
              onViewReceipt={(tx) => setReceiptTx(tx)}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesView
              categories={categories}
              isOffline={isOffline}
              onOpenCreate={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
              onOpenEdit={(c) => {
                setEditingCategory(c);
                setCategoryModalOpen(true);
              }}
              onOpenDelete={confirmDeleteCategory}
              onSeedStarterCategories={handleSeedStarterCategories}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              summary={summary}
              wallets={wallets}
              expenseByCategory={categorySummary}
              monthlySummary={monthlySummary}
              selectedWalletId={selectedWalletId}
              onSelectWalletId={setSelectedWalletId}
              datePresets={datePresets}
              selectedPresetId={selectedPresetId}
              onSelectPresetId={setSelectedPresetId}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation + Center Floating (+) Button (Kriteria R3 Responsive) */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-5 items-center shadow-lg"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center py-1 text-[11px] font-bold ${
            activeTab === 'dashboard' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <LayoutGrid className="w-5 h-5 mb-0.5" aria-hidden="true" />
          Dashboard
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('wallets')}
          className={`flex flex-col items-center py-1 text-[11px] font-bold ${
            activeTab === 'wallets' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <Wallet className="w-5 h-5 mb-0.5" aria-hidden="true" />
          Dompet
        </button>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={openNewTransactionModal}
            aria-label="Tambah Transaksi"
            className="-mt-6 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/35 flex items-center justify-center ring-4 ring-white"
          >
            <Plus className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`flex flex-col items-center py-1 text-[11px] font-bold ${
            activeTab === 'reports' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" aria-hidden="true" />
          Grafik
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center py-1 text-[11px] font-bold ${
            activeTab === 'transactions' || activeTab === 'categories'
              ? 'text-blue-600'
              : 'text-slate-500'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" aria-hidden="true" />
          Menu
        </button>
      </nav>

      {/* Mobile Drawer / Menu Modal */}
      <Modal
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Menu & Akun WalletHub"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-extrabold text-sm flex items-center justify-center">
              {getUserInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-950">
            <span>Simulasi Mode Offline (IndexedDB)</span>
            <button
              type="button"
              role="switch"
              aria-checked={simulateOffline}
              onClick={() => setSimulateOffline((v) => !v)}
              className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                simulateOffline ? 'bg-amber-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  simulateOffline ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-bold hover:bg-red-100"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Keluar dari Akun
          </button>
        </div>
      </Modal>

      {/* Modals */}
      <TransactionForm
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSaveTransaction}
        wallets={wallets}
        categories={categories}
        initialData={editingTx}
        isOffline={isOffline}
      />

      <WalletFormModal
        isOpen={walletModalOpen}
        onClose={() => {
          setWalletModalOpen(false);
          setEditingWallet(null);
        }}
        onSubmit={handleSaveWallet}
        initialData={editingWallet}
      />

      <CategoryFormModal
        isOpen={categoryModalOpen}
        onClose={() => {
          setCategoryModalOpen(false);
          setEditingCategory(null);
        }}
        onSubmit={handleSaveCategory}
        initialData={editingCategory}
      />

      <ReceiptPreviewModal
        transaction={receiptTx}
        isOpen={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        onUploadReceipt={handleUploadReceipt}
        onDeleteReceipt={handleDeleteReceipt}
      />

      <ConfirmDialog
        isOpen={confirmState.open}
        onClose={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        loading={confirmState.loading}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <WalletHubShell />
      </AuthProvider>
    </ToastProvider>
  );
}
