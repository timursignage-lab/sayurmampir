import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Package,
  QrCode,
  Save,
  ShoppingBasket,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { LedgerSource, Order, OwnerLedgerEntry, PlatformConfig } from '../types';
import { formatDateTimeShort, formatRupiah } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface OwnerViewProps {
  platformConfig: PlatformConfig;
  ledger: OwnerLedgerEntry[];
  orders: Order[];
  user: User | null;
  authBusy: boolean;
  isCloudMode: boolean;
  ownerPin: string;
  onLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onUpdateConfig: (next: PlatformConfig) => void;
  onSaveOwnerPin: (pin: string) => void;
  onLockOwner: () => void;
  onSimulateBatchOrders: () => void;
  onRecordSponsorPayment: () => void;
  onOpenQrPoster: () => void;
  onOpenCatalogManager: () => void;
  onOpenVendorManager: () => void;
  onOpenWholesaleManager: () => void;
  onCopyBuyerLink: () => void;
  onCopyMitraLink: () => void;
}

const SOURCE_LABELS: Record<LedgerSource, string> = {
  biaya_layanan: 'Biaya Layanan Pembeli',
  komisi_mitra: 'Komisi Mitra Per Order',
  langganan_prioritas: 'Langganan Mitra Prioritas',
  kulakan_grosir: 'Margin Kulakan Grosir',
  iklan_umkm: 'Sponsor Promo UMKM Komplek',
};

export const OwnerView: React.FC<OwnerViewProps> = ({
  platformConfig,
  ledger,
  orders,
  user,
  authBusy,
  isCloudMode,
  ownerPin,
  onLogin,
  onLogout,
  onUpdateConfig,
  onSaveOwnerPin,
  onLockOwner,
  onSimulateBatchOrders,
  onRecordSponsorPayment,
  onOpenQrPoster,
  onOpenCatalogManager,
  onOpenVendorManager,
  onOpenWholesaleManager,
  onCopyBuyerLink,
  onCopyMitraLink,
}) => {
  const [draftConfig, setDraftConfig] = useState<PlatformConfig>(platformConfig);
  const [pinDraft, setPinDraft] = useState<string>(ownerPin);
  const [showPin, setShowPin] = useState(false);

  useEffect(() => {
    setPinDraft(ownerPin);
  }, [ownerPin]);

  useEffect(() => {
    setDraftConfig(platformConfig);
  }, [platformConfig]);

  const totalPlatformIncome = useMemo(
    () => ledger.reduce((sum, item) => sum + item.amount, 0),
    [ledger]
  );

  const breakdown = useMemo(() => {
    const map: Record<LedgerSource, number> = {
      biaya_layanan: 0,
      komisi_mitra: 0,
      langganan_prioritas: 0,
      kulakan_grosir: 0,
      iklan_umkm: 0,
    };
    for (const entry of ledger) {
      map[entry.source] += entry.amount;
    }
    return map;
  }, [ledger]);

  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === 'selesai').length,
    [orders]
  );

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig(draftConfig);
  };

  return (
    <div className="space-y-6">
      {/* Header & Cloud Auth */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-800">
            Pusat Pendapatan Pemilik Platform SayurMampir
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
            Kas Owner & Pengaturan Tarif
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Pantau pemasukan dari biaya layanan pembeli, komisi abang sayur, langganan prioritas, dan kulakan grosir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ownerPin && (
            <button
              type="button"
              onClick={onLockOwner}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Kunci Tab</span>
            </button>
          )}
          <PWAInstallButton />

          {isCloudMode && user ? (
            <div className="flex items-center gap-2.5">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-900">
                  {user.displayName || 'Akun Pemilik'}
                </p>
                <p className="text-[11px] text-emerald-800 inline-flex items-center gap-1">
                  <Cloud className="w-3 h-3" aria-hidden="true" />
                  <span>Tersinkron ke Cloud</span>
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onLogout()}
                className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onLogin()}
              className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-emerald-800 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{authBusy ? 'Menghubungkan...' : 'Masuk Google (Simpan Cloud)'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-emerald-900 text-white p-5 space-y-1">
          <div className="flex items-center justify-between text-emerald-200 text-xs font-medium">
            <span>Total Kas Platform</span>
            <Wallet className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-3xl font-extrabold">
            {formatRupiah(totalPlatformIncome)}
          </p>
          <p className="text-xs text-emerald-200 tabular-nums">
            Dari {ledger.length} transaksi tercatat
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Order Selesai Komplek</p>
          <p className="font-mono-num text-3xl font-extrabold text-slate-950">
            {completedOrders}
          </p>
          <p className="text-xs text-slate-500">
            Tarif layanan {formatRupiah(platformConfig.buyerServiceFee)} + komisi{' '}
            {formatRupiah(platformConfig.mitraCommissionPerOrder)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <p className="text-xs font-medium text-slate-500">Simulasi Bisnis Harian</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onSimulateBatchOrders}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Simulasi 5 Order Selesai</span>
            </button>
            <button
              type="button"
              onClick={onRecordSponsorPayment}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Megaphone className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Catat Sponsor</span>
            </button>
            <button
              type="button"
              onClick={onOpenQrPoster}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Poster QR Komplek</span>
            </button>
            <button
              type="button"
              onClick={onOpenCatalogManager}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBasket className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Kelola Katalog Produk</span>
            </button>
            <button
              type="button"
              onClick={onOpenVendorManager}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Store className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Kelola Gerobak Mitra</span>
            </button>
            <button
              type="button"
              onClick={onOpenWholesaleManager}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Package className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Kelola Paket B2B</span>
            </button>
            <button
              type="button"
              onClick={onCopyBuyerLink}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Salin Link Pembeli</span>
            </button>
            <button
              type="button"
              onClick={onCopyMitraLink}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>Salin Link Mitra</span>
            </button>
          </div>
        </div>
      </div>

      {/* Breakdown & Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Fee Settings + Security PIN */}
        <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleSaveConfig}
          className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-950">
            Skema Tarif & Promo Komplek
          </h2>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>Biaya Layanan Pembeli (Rp / order)</span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={draftConfig.buyerServiceFee}
              onChange={(e) =>
                setDraftConfig({
                  ...draftConfig,
                  buyerServiceFee: Number(e.target.value) || 0,
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono-num text-slate-950"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>Komisi Mitra Gerobak (Rp / order selesai)</span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={draftConfig.mitraCommissionPerOrder}
              onChange={(e) =>
                setDraftConfig({
                  ...draftConfig,
                  mitraCommissionPerOrder: Number(e.target.value) || 0,
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono-num text-slate-950"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>Langganan Mitra Prioritas (Rp / minggu)</span>
            <input
              type="number"
              min={0}
              max={10000000}
              value={draftConfig.priorityWeeklyFee}
              onChange={(e) =>
                setDraftConfig({
                  ...draftConfig,
                  priorityWeeklyFee: Number(e.target.value) || 0,
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono-num text-slate-950"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>Banner Promo UMKM Komplek</span>
            <input
              type="text"
              maxLength={100}
              value={draftConfig.umkmPromoTitle}
              onChange={(e) =>
                setDraftConfig({
                  ...draftConfig,
                  umkmPromoTitle: e.target.value,
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>Tarif Sponsor UMKM (Rp / minggu)</span>
            <input
              type="number"
              min={0}
              max={10000000}
              value={draftConfig.umkmPromoWeeklyFee}
              onChange={(e) =>
                setDraftConfig({
                  ...draftConfig,
                  umkmPromoWeeklyFee: Number(e.target.value) || 0,
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono-num text-slate-950"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Simpan Pengaturan Tarif</span>
          </button>
        </form>

        {/* PIN Keamanan Tab Cuan Owner */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveOwnerPin(pinDraft);
          }}
          className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-800" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-slate-950">
              PIN Keamanan Tab Cuan Owner
            </h2>
          </div>
          <div className="text-xs text-slate-600 leading-relaxed flex flex-wrap items-center gap-1.5">
            <span>
              PIN angka 4–6 digit untuk mengunci tab Cuan Owner agar tidak bisa dibuka orang lain.
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
              Status:{' '}
              <span className="font-mono-num font-bold text-slate-900">
                {ownerPin ? (showPin ? ownerPin : '••••') : 'Nonaktif'}
              </span>
              {ownerPin && (
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Contoh: 1234"
              aria-label="PIN Keamanan Owner"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Simpan PIN
            </button>
          </div>
        </form>
        </div>

        {/* Revenue Breakdown & Ledger */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Sumber Pendapatan Platform
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(SOURCE_LABELS) as LedgerSource[]).map((source) => (
                <div
                  key={source}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-slate-700">
                    {SOURCE_LABELS[source]}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-slate-950">
                    {formatRupiah(breakdown[source])}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Buku Kas Pemilik
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {ledger.length} entri
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {ledger.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-950 truncate">
                      {entry.label}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {entry.detail} · {formatDateTimeShort(entry.createdAt)}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-emerald-800 shrink-0">
                    +{formatRupiah(entry.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
