import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  formatDateID,
  formatIDR,
  formatMonthLabel,
  getUserInitials,
  validateReceiptFile,
} from '../utils/format';
import {
  enqueueOfflineTransaction,
  getPendingTransactions,
  getSnapshot,
  removePendingTransactions,
  saveSnapshot,
} from '../utils/offlineDb';
import { DonutChart } from '../components/DonutChart';
import { TransactionRow } from '../components/TransactionRow';
import { TransactionForm } from '../components/TransactionForm';

describe('WalletHub Frontend Automated Test Suite (Kriteria A3)', () => {
  it('01. formatIDR formats standard and compact Indonesian Rupiah accurately', () => {
    expect(formatIDR(12450000)).toBe('Rp 12.450.000');
    expect(formatIDR(3240000, true)).toBe('Rp 3,24 jt');
    expect(formatIDR(35000, true)).toBe('Rp 35rb');
    expect(formatIDR(-50000)).toBe('-Rp 50.000');
  });

  it('02. formatDateID and formatMonthLabel format Indonesian dates cleanly', () => {
    expect(formatDateID('2026-12-08')).toBe('08 Des 2026');
    expect(formatMonthLabel('2026-11')).toBe('Nov 2026');
    expect(formatMonthLabel('2026-12', true)).toBe('Desember 2026');
  });

  it('03. getUserInitials extracts 2-letter avatar initials properly', () => {
    expect(getUserInitials('Saskara')).toBe('SA');
    expect(getUserInitials('Budi Santoso')).toBe('BS');
    expect(getUserInitials('')).toBe('WH');
  });

  it('04. validateReceiptFile accepts valid JPG/PNG/WEBP under 2MB', () => {
    const validFile = new File([new Uint8Array(184 * 1024)], 'struk_kantin.jpg', {
      type: 'image/jpeg',
    });
    const res = validateReceiptFile(validFile);
    expect(res.valid).toBe(true);
    expect(res.extLabel).toBe('JPG');
    expect(res.sizeLabel).toBe('184 KB');
  });

  it('05. validateReceiptFile rejects unsupported file formats and >2MB files', () => {
    const badMime = new File(['hello'], 'malware.exe', { type: 'application/octet-stream' });
    expect(validateReceiptFile(badMime).valid).toBe(false);

    const tooBig = new File([new Uint8Array(3 * 1024 * 1024)], 'huge.png', {
      type: 'image/png',
    });
    expect(validateReceiptFile(tooBig).valid).toBe(false);
  });

  it('06. IndexedDB offline queue stores, filters by user, and removes synced transactions', async () => {
    const queuedA = await enqueueOfflineTransaction(101, {
      wallet_id: 3,
      category_id: 3,
      type: 'expense',
      amount: 35000,
      transaction_date: '2026-12-08',
      note: 'Makan offline IndexedDB',
      wallet_name: 'GoPay',
      category_name: 'Makan & Minum',
    });

    await enqueueOfflineTransaction(202, {
      wallet_id: 4,
      category_id: 8,
      type: 'expense',
      amount: 15000,
      transaction_date: '2026-12-08',
      note: 'User lain',
    });

    const pendingUser101 = await getPendingTransactions(101);
    expect(pendingUser101).toHaveLength(1);
    expect(pendingUser101[0].client_id).toBe(queuedA.client_id);
    expect(pendingUser101[0].is_offline_pending).toBe(true);

    await removePendingTransactions([queuedA.client_id]);
    const afterRemoval = await getPendingTransactions(101);
    expect(afterRemoval).toHaveLength(0);
  });

  it('07. IndexedDB snapshot cache stores and retrieves offline dashboard data', async () => {
    const mockWallets = [{ id: 1, name: 'BCA Tabungan', balance: 9400000 }];
    await saveSnapshot('user_1_wallets', mockWallets);

    const restored = await getSnapshot('user_1_wallets', []);
    expect(restored).toEqual(mockWallets);
  });

  it('08. DonutChart renders category percentages, totals, and accessible SVG label', () => {
    render(
      <DonutChart
        centerLabel="Total Keluar"
        items={[
          {
            category_id: 3,
            category_name: 'Makan & Minum',
            total_amount: 1500000,
            transaction_count: 5,
            color: '#2563eb',
          },
          {
            category_id: 4,
            category_name: 'Transportasi',
            total_amount: 500000,
            transaction_count: 2,
            color: '#06b6d4',
          },
        ]}
      />
    );

    expect(screen.getByRole('img')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Rp 2.000.000')
    );
    expect(screen.getByText('Makan & Minum')).toBeInTheDocument();
    expect(screen.getByText('75% · 5 transaksi')).toBeInTheDocument();
    expect(screen.getByText('25% · 2 transaksi')).toBeInTheDocument();
  });

  it('09. TransactionRow displays receipt button, offline badge, and triggers callbacks', () => {
    const onViewReceipt = vi.fn();
    const onEdit = vi.fn();

    render(
      <TransactionRow
        tx={{
          id: 18,
          type: 'expense',
          amount: 35000,
          transaction_date: '2026-12-08',
          note: 'Makan Siang Kantin Pusat ITS',
          wallet_name: 'GoPay / QRIS',
          category_name: 'Makan & Minum',
          category_icon: 'utensils',
          category_color: '#2563eb',
          receipt_image: '/uploads/receipts/sample_struk_kantin.png',
        }}
        onViewReceipt={onViewReceipt}
        onEdit={onEdit}
      />
    );

    expect(screen.getByText('Makan Siang Kantin Pusat ITS')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Foto Struk'));
    expect(onViewReceipt).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText(/Ubah transaksi/i));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('10. TransactionForm filters categories by type, previews projected balance, and submits payload', async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    const handleClose = vi.fn();

    const wallets = [{ id: 3, name: 'GoPay / QRIS', type: 'e-wallet', balance: 1800000 }];
    const categories = [
      { id: 1, name: 'Gaji & Beasiswa', type: 'income', icon: 'briefcase', color: '#10b981' },
      { id: 3, name: 'Makan & Minum', type: 'expense', icon: 'utensils', color: '#2563eb' },
    ];

    render(
      <TransactionForm
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        wallets={wallets}
        categories={categories}
      />
    );

    const amountInput = screen.getByLabelText(/Nominal \(IDR\)/i);
    fireEvent.change(amountInput, { target: { value: '35000' } });

    // Projected balance preview: 1.800.000 - 35.000 = Rp 1.765.000
    expect(screen.getByText(/Rp 1\.765\.000/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: { value: 'Makan siang di Kantin Pusat ITS' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Transaksi/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'expense',
          amount: 35000,
          wallet_id: 3,
          category_id: 3,
          note: 'Makan siang di Kantin Pusat ITS',
        })
      );
    });
  });

  it('11. TransactionForm validates amount > 0 before submitting', async () => {
    const handleSubmit = vi.fn();
    render(
      <TransactionForm
        isOpen={true}
        onClose={() => {}}
        onSubmit={handleSubmit}
        wallets={[{ id: 1, name: 'Tunai', type: 'cash', balance: 500000 }]}
        categories={[{ id: 3, name: 'Makan', type: 'expense', icon: 'utensils', color: '#2563eb' }]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Simpan Transaksi/i }));
    expect(await screen.findByText(/Masukkan nominal transaksi lebih dari Rp 0/i)).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
