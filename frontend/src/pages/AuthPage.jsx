import React, { useState } from 'react';
import { Wallet, ShieldCheck, Wifi, BarChart3, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const { addToast } = useToast();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fillDemoAccount = (demoEmail = 'demo@fintracker.test') => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const u = await login({ email, password });
        addToast(`Selamat datang kembali, ${u.name}!`);
      } else {
        const u = await register({ name, email, password });
        addToast(`Akun ${u.name} berhasil dibuat!`);
      }
    } catch (err) {
      setError(err?.message || 'Autentikasi gagal. Periksa kembali data Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Branding Panel */}
      <div className="lg:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-between bg-gradient-to-br from-navy-950 via-slate-900 to-blue-950 text-white">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Wallet className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight block leading-none">
              WalletHub
            </span>
            <span className="text-xs text-slate-400 font-medium">Multi-Dompet Tracker</span>
          </div>
        </div>

        <div className="my-10 lg:my-0 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            EF234301 · Final Project T3 Financial Tracker
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Satu akun, banyak dompet: catat arus kas &amp; struk di mana saja.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Kelola dompet tunai, rekening bank, dan e-wallet sekaligus. Dilengkapi lampiran foto
            struk, grafik ringkasan real-time, serta penyimpanan offline IndexedDB.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mb-1.5" aria-hidden="true" />
              <p className="text-xs font-bold">Isolasi Akun Aman</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Bearer token &amp; data privat</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
              <BarChart3 className="w-5 h-5 text-blue-400 mb-1.5" aria-hidden="true" />
              <p className="text-xs font-bold">Grafik Otomatis</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Per kategori &amp; per bulan</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
              <Wifi className="w-5 h-5 text-amber-400 mb-1.5" aria-hidden="true" />
              <p className="text-xs font-bold">PWA Offline Sync</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Antrean IndexedDB otomatis</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Departemen Teknik Informatika ITS · Pemrograman Web A
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <main className="flex-1 bg-slate-50 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-7 sm:p-9">
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Masuk ke WalletHub' : 'Buat Akun Baru'}
          </h2>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            {mode === 'login'
              ? 'Masukkan email dan password untuk mengakses dashboard keuanganmu.'
              : 'Daftar gratis untuk mulai mencatat dompet dan transaksi pribadimu.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="Contoh: Saskara"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Alamat Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="demo@fintracker.test"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                ? 'Masuk Sekarang'
                : 'Daftar & Masuk'}
            </button>
          </form>

          {/* Quick Demo Fill Box */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2.5">
              Akun Contoh (Data Seed Siap Demo):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('demo@fintracker.test')}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-left transition-colors"
              >
                <span className="block text-xs font-bold text-slate-800">Akun Demo Utama</span>
                <span className="block text-[11px] text-slate-500 truncate">
                  demo@fintracker.test
                </span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('saskara@student.its.ac.id')}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-left transition-colors"
              >
                <span className="block text-xs font-bold text-slate-800">Mahasiswa ITS</span>
                <span className="block text-[11px] text-slate-500 truncate">
                  saskara@student.its.ac.id
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
