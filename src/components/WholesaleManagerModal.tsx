import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Product, WholesaleBundle } from '../types';
import { formatRupiah } from '../utils/formatters';

interface WholesaleManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  bundles: WholesaleBundle[];
  products: Product[];
  supplierWhatsapp: string;
  onSaveSupplierWhatsapp: (phone: string) => void;
  onAddBundle: (payload: {
    title: string;
    description: string;
    wholesalePrice: number;
    ownerMargin: number;
    stockAdditions: Record<string, number>;
  }) => void;
  onUpdateBundle: (
    bundleId: string,
    payload: {
      title: string;
      description: string;
      wholesalePrice: number;
      ownerMargin: number;
      stockAdditions: Record<string, number>;
    }
  ) => void;
  onDeleteBundle: (bundleId: string) => void;
  onResetDefaults: () => void;
}

export const WholesaleManagerModal: React.FC<WholesaleManagerModalProps> = ({
  isOpen,
  onClose,
  bundles,
  products,
  supplierWhatsapp,
  onSaveSupplierWhatsapp,
  onAddBundle,
  onUpdateBundle,
  onDeleteBundle,
  onResetDefaults,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('120000');
  const [ownerMargin, setOwnerMargin] = useState('15000');
  const [stockAdditions, setStockAdditions] = useState<Record<string, number>>({});
  const [waDraft, setWaDraft] = useState(supplierWhatsapp);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setWaDraft(supplierWhatsapp);
  }, [supplierWhatsapp]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const retailEstimate = useMemo(() => {
    let totalUnits = 0;
    let retailSum = 0;
    for (const prod of products) {
      const qty = stockAdditions[prod.id] ?? 0;
      if (qty > 0) {
        totalUnits += qty;
        retailSum += prod.price * qty;
      }
    }
    return { totalUnits, retailSum };
  }, [products, stockAdditions]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setWholesalePrice('120000');
    setOwnerMargin('15000');
    setStockAdditions({});
    setFormError(null);
  };

  const handleStartEdit = (bundle: WholesaleBundle) => {
    setEditingId(bundle.id);
    setTitle(bundle.title);
    setDescription(bundle.description);
    setWholesalePrice(String(bundle.wholesalePrice));
    setOwnerMargin(String(bundle.ownerMargin));
    setStockAdditions({ ...bundle.stockAdditions });
    setFormError(null);
    setConfirmDeleteId(null);
  };

  const adjustItemQty = (productId: string, delta: number) => {
    setFormError(null);
    setStockAdditions((prev) => {
      const curr = prev[productId] ?? 0;
      const next = Math.max(0, Math.min(500, curr + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const setItemQty = (productId: string, rawVal: string) => {
    setFormError(null);
    const parsed = Math.max(0, Math.min(500, Number(rawVal) || 0));
    setStockAdditions((prev) => {
      if (parsed === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: parsed };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Nama paket kulakan wajib diisi.');
      return;
    }
    if (retailEstimate.totalUnits === 0) {
      setFormError('Pilih minimal 1 item produk beserta jumlah stoknya.');
      return;
    }

    const payload = {
      title,
      description,
      wholesalePrice: Math.max(0, Number(wholesalePrice) || 0),
      ownerMargin: Math.max(0, Number(ownerMargin) || 0),
      stockAdditions,
    };

    if (editingId) {
      onUpdateBundle(editingId, payload);
    } else {
      onAddBundle(payload);
    }
    resetForm();
  };

  const numericWholesale = Math.max(0, Number(wholesalePrice) || 0);
  const mitraEstimatedProfit = retailEstimate.retailSum - numericWholesale;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wholesale-modal-title"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="wholesale-modal-title"
                className="font-display text-lg font-bold text-slate-950"
              >
                Kelola Paket Kulakan Grosir (B2B)
              </h2>
              <p className="text-xs text-slate-500">
                Atur paket stok grosir untuk abang sayur, harga modal mitra, dan margin keuntungan owner.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kelola paket B2B"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6 bg-[#F7F8F6] max-h-[82vh] overflow-y-auto">
          {/* Left Column: Supplier WA + Bundle Form */}
          <div className="lg:col-span-6 space-y-4">
            {/* Owner Supplier WhatsApp Setting */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveSupplierWhatsapp(waDraft);
              }}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-slate-950">
                  No. WhatsApp Pusat Kulakan (Owner)
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                Dipakai mitra gerobak untuk mengirim rekap order kulakan pagi langsung ke WA Anda.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="tel"
                  value={waDraft}
                  onChange={(e) => setWaDraft(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  aria-label="Nomor WhatsApp Pusat Kulakan"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Simpan WA
                </button>
              </div>
            </form>

            {/* Bundle Add/Edit Form */}
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-base font-bold text-slate-950">
                  {editingId ? 'Edit Paket Kulakan B2B' : 'Buat Paket Kulakan Baru'}
                </h3>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Batal Edit
                  </button>
                )}
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Nama Paket Kulakan *</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Paket Kulakan Telur & Bumbu Subuh"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Harga ke Mitra (Rp) *</span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={100000000}
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Margin Owner (Rp) *</span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={100000000}
                    value={ownerMargin}
                    onChange={(e) => setOwnerMargin(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-emerald-800 font-bold"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Deskripsi Singkat (opsional, otomatis jika kosong)</span>
                <input
                  type="text"
                  maxLength={180}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Misal: Cocok untuk stok pagi hari komplek Melati"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
                />
              </label>

              {/* Product Quantities Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Isi Tambahan Stok Produk
                  </span>
                  <span className="font-mono-num text-slate-500">
                    {retailEstimate.totalUnits} unit dipilih
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {products.map((prod) => {
                    const qty = stockAdditions[prod.id] ?? 0;
                    return (
                      <div
                        key={prod.id}
                        className={`px-3 py-2 flex items-center justify-between gap-2 ${
                          qty > 0 ? 'bg-emerald-50/50' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {prod.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono-num">
                            Eceran {formatRupiah(prod.price)}/{prod.unit}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustItemQty(prod.id, -1)}
                            disabled={qty <= 0}
                            aria-label={`Kurangi ${prod.name}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={qty}
                            onChange={(e) => setItemQty(prod.id, e.target.value)}
                            aria-label={`Jumlah ${prod.name}`}
                            className="w-14 min-h-[36px] text-center rounded-lg border border-slate-200 bg-white font-mono-num text-xs font-bold text-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => adjustItemQty(prod.id, 5)}
                            aria-label={`Tambah 5 ${prod.name}`}
                            className="min-h-[36px] px-2 inline-flex items-center gap-0.5 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-bold hover:bg-emerald-200 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                            <span>5</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Retail vs Wholesale Helper Summary */}
              {retailEstimate.totalUnits > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Nilai Jual Eceran di Gerobak</span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      {formatRupiah(retailEstimate.retailSum)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Potensi Untung Kotor Mitra</span>
                    <span
                      className={`font-mono-num font-bold ${
                        mitraEstimatedProfit >= 0 ? 'text-emerald-800' : 'text-amber-700'
                      }`}
                    >
                      {formatRupiah(mitraEstimatedProfit)}
                    </span>
                  </div>
                </div>
              )}

              {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
              >
                {editingId ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Simpan Perubahan Paket</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambahkan Paket B2B</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Column: Active Bundles List */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                Daftar Paket Kulakan ({bundles.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  resetForm();
                }}
                className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Bawaan</span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {bundles.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Belum ada paket B2B. Gunakan form di sebelah kiri untuk membuat paket kulakan baru.
                </div>
              ) : (
                bundles.map((bundle) => {
                  const isEditing = editingId === bundle.id;
                  const isConfirmingDelete = confirmDeleteId === bundle.id;
                  const itemEntries = Object.entries(bundle.stockAdditions).filter(
                    ([, qty]) => qty > 0
                  );
                  const totalUnits = itemEntries.reduce((sum, [, qty]) => sum + qty, 0);

                  return (
                    <div
                      key={bundle.id}
                      className={`p-4 space-y-2.5 ${isEditing ? 'bg-emerald-50/60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <Package
                              className="w-4 h-4 text-emerald-800 shrink-0"
                              aria-hidden="true"
                            />
                            <h4 className="font-semibold text-sm text-slate-950 truncate">
                              {bundle.title}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-600">{bundle.description}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 font-mono-num">
                            <span className="font-bold text-slate-950">
                              Harga Mitra: {formatRupiah(bundle.wholesalePrice)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-emerald-800">
                              Margin Owner: +{formatRupiah(bundle.ownerMargin)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{totalUnits} unit stok</span>
                          </div>
                        </div>
                      </div>

                      {itemEntries.length > 0 && (
                        <p className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5">
                          Isi:{' '}
                          {itemEntries
                            .map(([prodId, qty]) => {
                              const prod = products.find((p) => p.id === prodId);
                              return prod ? `${prod.name} (${qty} ${prod.unit})` : `${prodId} (${qty})`;
                            })
                            .join(' · ')}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteBundle(bundle.id);
                                if (editingId === bundle.id) resetForm();
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[40px] px-3 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 cursor-pointer whitespace-nowrap"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(bundle)}
                              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(bundle.id)}
                              aria-label={`Hapus ${bundle.title}`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
