import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { formatRupiah } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface ProductCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onAddProduct: (payload: {
    name: string;
    category: Product['category'];
    unit: string;
    price: number;
    description: string;
    image?: string;
    initialStock: number;
  }) => void;
  onUpdateProduct: (
    productId: string,
    payload: {
      name: string;
      category: Product['category'];
      unit: string;
      price: number;
      description: string;
      image?: string;
    }
  ) => void;
  onDeleteProduct: (productId: string) => void;
  onResetDefaults: () => void;
}

const CATEGORY_OPTIONS: { value: Product['category']; label: string }[] = [
  { value: 'sayur', label: 'Sayur Daun' },
  { value: 'lauk', label: 'Lauk Pauk' },
  { value: 'bumbu', label: 'Bumbu Dapur' },
  { value: 'buah', label: 'Buah & Tomat' },
];

const IMAGE_PRESETS: { value: string; label: string }[] = [
  { value: '', label: 'Tanpa Foto (Ikon Katalog)' },
  { value: './src/assets/images/sayur_daun_segar_1797253145479.jpg', label: 'Foto Sayur Daun Segar' },
  { value: './src/assets/images/lauk_tempe_tahu_1797253147538.jpg', label: 'Foto Lauk Tempe & Tahu' },
  { value: './src/assets/images/bumbu_dapur_nusantara_1797253145641.jpg', label: 'Foto Bumbu Dapur' },
  { value: './src/assets/images/buah_sembako_harian_1797253146996.jpg', label: 'Foto Buah & Sembako' },
];

export const ProductCatalogModal: React.FC<ProductCatalogModalProps> = ({
  isOpen,
  onClose,
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetDefaults,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Product['category']>('sayur');
  const [unit, setUnit] = useState('ikat');
  const [price, setPrice] = useState('5000');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [initialStock, setInitialStock] = useState('12');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('sayur');
    setUnit('ikat');
    setPrice('5000');
    setDescription('');
    setImage('');
    setInitialStock('12');
  };

  const handleStartEdit = (prod: Product) => {
    setEditingId(prod.id);
    setName(prod.name);
    setCategory(prod.category);
    setUnit(prod.unit);
    setPrice(String(prod.price));
    setDescription(prod.description);
    setImage(prod.image ?? '');
    setConfirmDeleteId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0, Number(price) || 0);
    if (!name.trim()) return;

    if (editingId) {
      onUpdateProduct(editingId, {
        name,
        category,
        unit,
        price: numericPrice,
        description,
        image: image || undefined,
      });
    } else {
      onAddProduct({
        name,
        category,
        unit,
        price: numericPrice,
        description,
        image: image || undefined,
        initialStock: Math.max(0, Number(initialStock) || 0),
      });
    }
    resetForm();
  };

  const getCategoryLabel = (cat: Product['category']) =>
    CATEGORY_OPTIONS.find((c) => c.value === cat)?.label ?? cat;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-modal-title"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBasket className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="catalog-modal-title"
                className="font-display text-lg font-bold text-slate-950"
              >
                Kelola Katalog Produk & Harga
              </h2>
              <p className="text-xs text-slate-500">
                Tambah sayuran baru, ubah harga harian, atau hapus item yang tidak dijual.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kelola katalog produk"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6 bg-[#F7F8F6] max-h-[82vh] overflow-y-auto">
          {/* Form Left */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-bold text-slate-950">
                {editingId ? 'Edit Item Produk' : 'Tambah Sayur / Produk Baru'}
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
              <span>Nama Sayur / Produk *</span>
              <input
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ikan Bandeng Segar / Sawi Putih"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Kategori</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Product['category'])}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-950"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Satuan *</span>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="ikat / kg / papan"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Harga Jual (Rp) *</span>
                <input
                  type="number"
                  required
                  min={0}
                  max={100000000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
                />
              </label>

              {!editingId ? (
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Stok Awal Gerobak</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
                  />
                </label>
              ) : (
                <div className="flex items-end pb-2 text-[11px] text-slate-500">
                  Ubah jumlah stok per gerobak langsung dari tabel Stok Gerobak.
                </div>
              )}
            </div>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Foto Tampilan Produk</span>
              <select
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-950"
              >
                {IMAGE_PRESETS.map((preset) => (
                  <option key={preset.value || 'none'} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Keterangan Singkat</span>
              <textarea
                rows={2}
                maxLength={160}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Misal: Segar langsung dari pasar subuh, cocok untuk sop."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-950"
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
            >
              {editingId ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Perubahan Produk</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambahkan ke Katalog</span>
                </>
              )}
            </button>
          </form>

          {/* Product List Right */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari produk di katalog..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  resetForm();
                }}
                className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Bawaan</span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {filteredProducts.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Belum ada item produk yang cocok. Gunakan form di sebelah kiri untuk menambahkan produk.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const isEditing = editingId === product.id;
                  const isConfirmingDelete = confirmDeleteId === product.id;
                  return (
                    <div
                      key={product.id}
                      className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isEditing ? 'bg-emerald-50/60' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {product.image ? (
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                            fallbackLabel={product.name}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-emerald-800">
                            <ShoppingBasket className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-slate-950 truncate">
                            {product.name}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {getCategoryLabel(product.category)} ·{' '}
                            <span className="font-mono-num font-semibold text-emerald-800">
                              {formatRupiah(product.price)}/{product.unit}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(product.id);
                                if (editingId === product.id) resetForm();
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
                              onClick={() => handleStartEdit(product)}
                              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Hapus ${product.name}`}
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
