import React from 'react';
import {
  Briefcase,
  Laptop,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Banknote,
  Landmark,
  Smartphone,
  Heart,
  Gift,
  Film,
  BookOpen,
  Tag,
} from 'lucide-react';

const ICON_MAP = {
  briefcase: Briefcase,
  laptop: Laptop,
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  heart: Heart,
  gift: Gift,
  film: Film,
  book: BookOpen,
  tag: Tag,
};

export const CATEGORY_ICON_OPTIONS = [
  { value: 'utensils', label: 'Makan & Minum' },
  { value: 'car', label: 'Transportasi' },
  { value: 'shopping-bag', label: 'Belanja' },
  { value: 'receipt', label: 'Tagihan' },
  { value: 'briefcase', label: 'Gaji / Kerja' },
  { value: 'laptop', label: 'Freelance / Digital' },
  { value: 'book', label: 'Pendidikan' },
  { value: 'heart', label: 'Kesehatan' },
  { value: 'film', label: 'Hiburan' },
  { value: 'gift', label: 'Hadiah' },
];

export const CATEGORY_COLOR_OPTIONS = [
  '#2563eb',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#ec4899',
  '#64748b',
];

export function CategoryIcon({ icon, className = 'w-5 h-5' }) {
  const IconComp = ICON_MAP[icon] || Tag;
  return <IconComp className={className} aria-hidden="true" />;
}

export function WalletTypeIcon({ type, className = 'w-5 h-5' }) {
  if (type === 'bank') return <Landmark className={className} aria-hidden="true" />;
  if (type === 'e-wallet') return <Smartphone className={className} aria-hidden="true" />;
  return <Banknote className={className} aria-hidden="true" />;
}

export function getWalletBadgeStyle(type) {
  if (type === 'bank') {
    return {
      label: 'BANK',
      bg: 'bg-blue-50 text-blue-700 border-blue-100',
      iconBg: 'bg-blue-100 text-blue-700',
    };
  }
  if (type === 'e-wallet') {
    return {
      label: 'E-WALLET',
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      iconBg: 'bg-emerald-100 text-emerald-700',
    };
  }
  return {
    label: 'TUNAI · CASH',
    bg: 'bg-amber-50 text-amber-800 border-amber-100',
    iconBg: 'bg-amber-100 text-amber-700',
  };
}
