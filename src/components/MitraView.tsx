import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Crown,
  MessageCircle,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  Power,
  QrCode,
  ShoppingBag,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { Order, OrderStatus, PlatformConfig, Product, Vendor, WholesaleBundle } from '../types';
import { formatDateTimeShort, formatRupiah, getStatusLabel } from '../utils/formatters';

interface MitraViewProps {
  vendors: Vendor[];
  products: Product[];
  orders: Order[];
  activeMitraId: string;
  platformConfig: PlatformConfig;
  wholesaleBundles: WholesaleBundle[];
  supplierWhatsapp: string;
  onSelectMitra: (vendorId: string) => void;
  onToggleOnline: (vendorId: string) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onAdjustStock: (vendorId: string, productId: string, delta: number) => void;
  onSetStockEmpty: (vendorId: string, productId: string) => void;
  onSimulateIncomingOrder: (vendorId: string) => void;
  onActivatePriorityPartner: (vendorId: string) => void;
  onOrderWholesaleBundle: (vendorId: string, bundle: WholesaleBundle) => void;
  onOpenQrPoster: (vendorId: string) => void;
  onOpenCatalogManager: () => void;
  onOpenVendorManager: () => void;
  onOpenWholesaleManager: () => void;
}

export const MitraView: React.FC<MitraViewProps> = ({
  vendors,
  products,
  orders,
  activeMitraId,
  platformConfig,
  wholesaleBundles,
  supplierWhatsapp,
  onSelectMitra,
  onToggleOnline,
  onAdvanceOrderStatus,
  onAdjustStock,
  onSetStockEmpty,
  onSimulateIncomingOrder,
  onActivatePriorityPartner,
  onOrderWholesaleBundle,
  onOpenQrPoster,
  onOpenCatalogManager,
  onOpenVendorManager,
  onOpenWholesaleManager,
}) => {
  const vendor = vendors.find((v) => v.id === activeMitraId) ?? vendors[0];

  const vendorOrders = useMemo(
    () => orders.filter((o) => o.vendorId === vendor.id),
    [orders, vendor.id]
  );

  const pendingCount = vendorOrders.filter(
    (o) => o.status !== 'selesai' && o.status !== 'dibatalkan'
  ).length;

  const totalRevenueToday = useMemo(
    () =>
      vendorOrders
        .filter((o) => o.status === 'selesai')
        .reduce((sum, o) => sum + Math.max(0, o.total - o.platformFee - o.mitraCommission), 0),
    [vendorOrders]
  );

  const renderActionButtons = (order: Order) => {
    if (order.status === 'menunggu') {
      return (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAdvanceOrderStatus(order.id, 'menuju')}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 cursor-pointer"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>Terima & Meluncur</span>
          </button>
          <button
            type="button"
            onClick={() => onAdvanceOrderStatus(order.id, 'dibatalkan')}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
          >
            <XCircle className="w-4 h-4" aria-hidden="true" />
            <span>Tolak</span>
          </button>
        </div>
      );
    }
    if (order.status === 'menuju') {
      return (
        <button
          type="button"
          onClick={() => onAdvanceOrderStatus(order.id, 'sampai')}
          className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>Sudah di Depan Pagar</span>
        </button>
      );
    }
    if (order.status === 'sampai') {
      return (
        <button
          type="button"
          onClick={() => onAdvanceOrderStatus(order.id, 'selesai')}
          className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 cursor-pointer"
        >
          <PackageCheck className="w-4 h-4" aria-hidden="true" />
          <span>Selesaikan Transaksi</span>
        </button>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header & Vendor Switcher */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-800">
            Dasbor Mitra Abang Sayur
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950">
            {vendor.name}
          </h1>
          <p className="text-xs text-slate-600">
            {vendor.vehicle} · Posisi: {vendor.streetNow} · {vendor.completedTrips} trip selesai
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={vendor.id}
            onChange={(e) => onSelectMitra(e.target.value)}
            aria-label="Pilih akun mitra gerobak"
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900"
          >
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onToggleOnline(vendor.id)}
            className={`min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              vendor.isOnline
                ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            <span>{vendor.isOnline ? 'Keliling Aktif' : 'Sedang Tutup'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSimulateIncomingOrder(vendor.id)}
            className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-emerald-800" aria-hidden="true" />
            <span>Simulasi Order Masuk</span>
          </button>

          <button
            type="button"
            onClick={onOpenVendorManager}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
            <span>Kelola Gerobak</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQrPoster(vendor.id)}
            className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-emerald-800" aria-hidden="true" />
            <span>Poster QR Gerobak</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Orderan Berjalan</p>
          <p className="font-mono-num text-2xl font-bold text-slate-950 mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Pendapatan Bersih Mitra</p>
          <p className="font-mono-num text-2xl font-bold text-emerald-800 mt-1">
            {formatRupiah(totalRevenueToday)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 font-medium">Status Prioritas Radar</p>
            <p className="text-sm font-bold text-slate-950 mt-1">
              {vendor.isPriorityPartner ? 'Mitra Prioritas Aktif' : 'Mitra Reguler'}
            </p>
          </div>
          {!vendor.isPriorityPartner && (
            <button
              type="button"
              onClick={() => onActivatePriorityPartner(vendor.id)}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span>Aktifkan ({formatRupiah(platformConfig.priorityWeeklyFee)})</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Incoming Orders Queue */}
        <section className="lg:col-span-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-950">
            Antrean Order & Panggilan Mampir
          </h2>

          {vendorOrders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-sm text-slate-500">
              Belum ada orderan untuk gerobak ini. Tekan "Simulasi Order Masuk" untuk menguji alur mitra.
            </div>
          ) : (
            <div className="space-y-3">
              {vendorOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono-num font-bold text-slate-900">
                          {order.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTimeShort(order.createdAt)}</span>
                      </div>
                      <h3 className="font-semibold text-slate-950 text-base mt-0.5">
                        {order.customerName}
                      </h3>
                      <p className="text-xs text-slate-600">{order.address}</p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-800 shrink-0">
                      {getStatusLabel(order.status)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 space-y-1">
                    {order.type === 'panggil_mampir' && order.items.length === 0 ? (
                      <p className="font-medium text-slate-900">
                        Panggil Mampir: Pembeli akan pilih sayur langsung di pagar.
                      </p>
                    ) : (
                      order.items.map((item) => (
                        <p key={item.productId}>
                          <span className="font-mono-num font-semibold">{item.quantity}×</span>{' '}
                          {item.name}
                        </p>
                      ))
                    )}
                    {order.note && (
                      <p className="text-slate-500 pt-1">Catatan: {order.note}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs">
                      <span className="text-slate-500">Tagihan ({order.paymentMethod}): </span>
                      <span className="font-mono-num font-bold text-slate-950">
                        {order.total === 0 ? 'Bayar di Pagar' : formatRupiah(order.total)}
                      </span>
                    </div>
                    {renderActionButtons(order)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gerobak Stock & B2B Kulakan */}
        <div className="lg:col-span-6 space-y-6">
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Stok Gerobak Hari Ini
              </h2>
              <button
                type="button"
                onClick={onOpenCatalogManager}
                className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tambah / Edit Produk & Harga</span>
              </button>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {products.map((product) => {
                const stock = vendor.stockByProductId[product.id] ?? 0;
                return (
                  <div
                    key={product.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950 truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-num">
                        {formatRupiah(product.price)}/{product.unit} · Sisa: {stock}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdjustStock(vendor.id, product.id, -1)}
                        disabled={stock <= 0}
                        aria-label={`Kurangi stok ${product.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustStock(vendor.id, product.id, 5)}
                        className="min-h-[40px] px-2.5 inline-flex items-center gap-1 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>5</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetStockEmpty(vendor.id, product.id)}
                        disabled={stock === 0}
                        className="min-h-[40px] px-2.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                      >
                        Habis
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Kulakan Grosir Pasar Induk (B2B)
              </h2>
              <button
                type="button"
                onClick={onOpenWholesaleManager}
                className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kelola Paket B2B</span>
              </button>
            </div>
            <div className="space-y-3">
              {wholesaleBundles.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-sm text-slate-500">
                  Belum ada paket kulakan B2B. Klik "Kelola Paket B2B" untuk membuat paket restok.
                </div>
              ) : (
                wholesaleBundles.map((bundle) => {
                  const cleanWa = supplierWhatsapp.replace(/[^0-9]/g, '');
                  const itemLines = Object.entries(bundle.stockAdditions)
                    .filter(([, qty]) => qty > 0)
                    .map(([prodId, qty]) => {
                      const prod = products.find((p) => p.id === prodId);
                      return `- ${prod ? prod.name : prodId}: ${qty} ${prod?.unit ?? 'unit'}`;
                    });
                  const waText = [
                    `Halo Pusat Kulakan, saya *${vendor.name}* mau pesan stok B2B untuk besok pagi:`,
                    `*${bundle.title}*`,
                    ...itemLines,
                    `Harga Paket: ${formatRupiah(bundle.wholesalePrice)}`,
                    `Mohon disiapkan ya, terima kasih.`,
                  ].join('\n');
                  const waHref = cleanWa
                    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(waText)}`
                    : '';

                  return (
                    <div
                      key={bundle.id}
                      className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h3 className="font-semibold text-slate-950 text-sm">
                          {bundle.title}
                        </h3>
                        <p className="text-xs text-slate-600">{bundle.description}</p>
                        <p className="font-mono-num text-sm font-bold text-emerald-800">
                          {formatRupiah(bundle.wholesalePrice)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                            <span>Kirim ke WA Pusat</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onOrderWholesaleBundle(vendor.id, bundle)}
                          className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                          <span>Restok Paket</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
