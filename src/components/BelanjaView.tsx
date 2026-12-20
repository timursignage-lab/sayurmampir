import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  Gift,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Share2,
  Star,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  CUSTOMER_HOME_POINT,
  HERO_SAYUR_IMAGE,
  NEIGHBORHOOD_STREETS,
} from '../data/sayurData';
import { REFERRAL_DISCOUNT_AMOUNT } from '../hooks/useSayurStore';
import {
  CartItem,
  PaymentMethod,
  PlatformConfig,
  Product,
  ProductCategory,
  ReferralState,
  Vendor,
} from '../types';
import {
  calcDistanceMeters,
  calcEtaMinutes,
  formatRupiah,
} from '../utils/formatters';
import { NeighborhoodRadarMap } from './NeighborhoodRadarMap';
import { ResilientImage } from './ResilientImage';

interface BelanjaViewProps {
  vendors: Vendor[];
  products: Product[];
  selectedVendorId: string;
  onSelectVendor: (vendorId: string) => void;
  customerAddress: string;
  onChangeAddress: (address: string) => void;
  customerProfile: { name: string; phone: string };
  cart: CartItem[];
  onUpdateCart: (productId: string, delta: number) => void;
  onClearCart: () => void;
  platformConfig: PlatformConfig;
  referralState: ReferralState;
  onApplyReferralCode: (code: string) => { ok: boolean; message: string };
  onClearReferralCode: () => void;
  onUpdateMyReferralCode: (name: string) => void;
  onSimulateNeighborClaim: () => void;
  onNotify: (message: string) => void;
  onSubmitOrder: (payload: {
    customerName: string;
    customerPhone?: string;
    address: string;
    paymentMethod: PaymentMethod;
    note: string;
    useRewardBalance?: boolean;
  }) => void;
  onCallVendorToStop: (
    vendorId: string,
    customerName: string,
    address: string,
    note: string,
    customerPhone?: string
  ) => void;
}

export const BelanjaView: React.FC<BelanjaViewProps> = ({
  vendors,
  products,
  selectedVendorId,
  onSelectVendor,
  customerAddress,
  onChangeAddress,
  customerProfile,
  cart,
  onUpdateCart,
  onClearCart,
  platformConfig,
  referralState,
  onApplyReferralCode,
  onClearReferralCode,
  onUpdateMyReferralCode,
  onSimulateNeighborClaim,
  onNotify,
  onSubmitOrder,
  onCallVendorToStop,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [customerName, setCustomerName] = useState(customerProfile.name || 'Ibu Ratna');
  const [customerPhone, setCustomerPhone] = useState(customerProfile.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [note, setNote] = useState('');
  const [refInput, setRefInput] = useState('');
  const [refError, setRefError] = useState<string | null>(null);
  const [useRewardBalance, setUseRewardBalance] = useState(true);

  // Modal Panggil Mampir
  const [showCallModal, setShowCallModal] = useState(false);
  const [callNote, setCallNote] = useState('Mampir depan pagar ya Bang, mau pilih sayur langsung.');

  const sortedVendors = useMemo(() => {
    return [...vendors].sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      if (a.isPriorityPartner !== b.isPriorityPartner) return a.isPriorityPartner ? -1 : 1;
      return (
        calcDistanceMeters(a.position, CUSTOMER_HOME_POINT) -
        calcDistanceMeters(b.position, CUSTOMER_HOME_POINT)
      );
    });
  }, [vendors]);

  const selectedVendor =
    vendors.find((v) => v.id === selectedVendorId) ?? sortedVendors[0];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'semua' || p.category === categoryFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, categoryFilter, searchQuery]);

  const cartLines = useMemo(() => {
    return cart
      .map((c) => {
        const prod = products.find((p) => p.id === c.productId);
        if (!prod) return null;
        return {
          product: prod,
          quantity: c.quantity,
          lineTotal: prod.price * c.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, products]);

  const subtotal = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.lineTotal, 0),
    [cartLines]
  );

  const deliveryFee = selectedVendor?.deliveryFee ?? 0;
  const serviceFee = cartLines.length > 0 ? platformConfig.buyerServiceFee : 0;
  const grossTotal = subtotal + deliveryFee + serviceFee;

  const referralDiscount =
    cartLines.length > 0 && referralState.appliedCode && subtotal >= 10000
      ? Math.min(REFERRAL_DISCOUNT_AMOUNT, grossTotal)
      : 0;
  const rewardDiscount =
    cartLines.length > 0 && useRewardBalance && referralState.rewardBalance > 0
      ? Math.min(referralState.rewardBalance, Math.max(0, grossTotal - referralDiscount))
      : 0;
  const totalDiscount = referralDiscount + rewardDiscount;
  const total = Math.max(0, grossTotal - totalDiscount);

  const appOrigin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://sayurmampir.app/';

  const referralShareUrl = `${appOrigin}?view=pembeli&ref=${encodeURIComponent(referralState.myCode)}`;
  const vendorShareUrl = selectedVendor
    ? `${appOrigin}?view=pembeli&mitra=${encodeURIComponent(selectedVendor.id)}&ref=${encodeURIComponent(referralState.myCode)}`
    : referralShareUrl;

  const waReferralText = encodeURIComponent(
    `Bun, sekarang manggil abang sayur keliling bisa dari HP lho! Tinggal klik langsung mampir ke depan pagar. Pakai kode ${referralState.myCode} biar hemat Rp 5.000 di belanja pertama: ${referralShareUrl}`
  );
  const waReferralHref = `https://wa.me/?text=${waReferralText}`;

  const waVendorText = selectedVendor
    ? encodeURIComponent(
        `Info komplek: ${selectedVendor.name} (${selectedVendor.vehicle}) lagi keliling di ${selectedVendor.streetNow}. Bisa pantau stok & panggil mampir langsung di sini: ${vendorShareUrl}`
      )
    : waReferralText;
  const waVendorHref = `https://wa.me/?text=${waVendorText}`;

  const handleShareVendor = async () => {
    if (!selectedVendor) return;
    const shareText = `Info komplek: ${selectedVendor.name} sedang berada di ${selectedVendor.streetNow}. Panggil mampir atau pesan sayur segar langsung di SayurMampir:`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `SayurMampir · ${selectedVendor.name}`,
          text: shareText,
          url: vendorShareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${vendorShareUrl}`);
      onNotify(`Tautan gerobak ${selectedVendor.name} disalin ke clipboard.`);
    } catch {
      onNotify('Gunakan tombol WhatsApp untuk membagikan gerobak.');
    }
  };

  const handleCopyText = async (text: string, notice: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(notice);
    } catch {
      onNotify('Gagal menyalin otomatis, silakan salin manual.');
    }
  };

  const handleApplyRefSubmit = () => {
    const res = onApplyReferralCode(refInput);
    if (!res.ok) {
      setRefError(res.message);
    } else {
      setRefError(null);
      setRefInput('');
    }
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartLines.length === 0 || !selectedVendor?.isOnline) return;
    onSubmitOrder({
      customerName: customerName.trim() || 'Pelanggan',
      customerPhone: customerPhone.trim(),
      address: customerAddress,
      paymentMethod,
      note,
      useRewardBalance,
    });
    setNote('');
  };

  const handleCallStopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;
    onCallVendorToStop(
      selectedVendor.id,
      customerName.trim() || 'Pelanggan',
      customerAddress,
      callNote,
      customerPhone.trim()
    );
    setShowCallModal(false);
  };

  const categories: { id: ProductCategory; label: string }[] = [
    { id: 'semua', label: 'Semua' },
    { id: 'sayur', label: 'Sayur Daun' },
    { id: 'lauk', label: 'Lauk' },
    { id: 'bumbu', label: 'Bumbu' },
    { id: 'buah', label: 'Buah & Tomat' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-emerald-800">
              {platformConfig.umkmPromoTitle}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
              Sayur Keliling Ala Ojol, Langsung ke Depan Pagar
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              Pantau gerobak sayur yang lewat di komplek, panggil mampir ke depan rumah, atau pesan langsung dari stok segar pagi ini.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
            <div className="relative flex-1">
              <MapPin
                className="w-4 h-4 text-emerald-800 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                list="komplek-streets"
                value={customerAddress}
                onChange={(e) => onChangeAddress(e.target.value)}
                placeholder="Ketik alamat rumah / blok komplek Anda..."
                aria-label="Alamat pengantaran komplek"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900"
              />
              <datalist id="komplek-streets">
                {NEIGHBORHOOD_STREETS.map((st) => (
                  <option key={st} value={st} />
                ))}
              </datalist>
            </div>

            <button
              type="button"
              disabled={!selectedVendor?.isOnline}
              onClick={() => setShowCallModal(true)}
              className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Panggil Mampir</span>
            </button>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5 relative min-h-[190px]">
          <ResilientImage
            src={HERO_SAYUR_IMAGE}
            alt="Gerobak sayur keliling segar di komplek pagi hari"
            className="w-full h-full object-cover"
            fallbackLabel="SayurMampir"
          />
        </div>
      </section>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Radar + Vendors + Products */}
        <div className="lg:col-span-7 space-y-5">
          <NeighborhoodRadarMap
            vendors={vendors}
            selectedVendorId={selectedVendorId}
            homePoint={CUSTOMER_HOME_POINT}
            customerAddress={customerAddress}
            onSelectVendor={onSelectVendor}
          />

          {/* Vendor Cards */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Abang Sayur Terdekat
              </h2>
              {selectedVendor && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleShareVendor()}
                    className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bagikan Gerobak</span>
                  </button>
                  <a
                    href={waVendorHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Info ke Grup RT</span>
                  </a>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {sortedVendors.map((vendor) => {
                const active = vendor.id === selectedVendorId;
                const dist = calcDistanceMeters(vendor.position, CUSTOMER_HOME_POINT);
                const eta = calcEtaMinutes(dist);
                return (
                  <button
                    key={vendor.id}
                    type="button"
                    onClick={() => onSelectVendor(vendor.id)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      active
                        ? 'bg-emerald-50/70 border-emerald-800 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-xs text-slate-500">
                        <span className="font-medium text-emerald-800">
                          {vendor.isPriorityPartner ? 'Mitra Prioritas' : 'Mitra Area'}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800 tabular-nums">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                          {vendor.rating}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-950 mt-1 line-clamp-1">
                        {vendor.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{vendor.vehicle}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 tabular-nums">
                        {vendor.isOnline ? `${eta} mnt · ${dist} m` : 'Tutup'}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900">
                        {vendor.deliveryFee === 0 ? 'Gratis' : formatRupiah(vendor.deliveryFee)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Catalog Controls */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 overflow-x-auto max-w-full"
                role="tablist"
                aria-label="Kategori sayur dan bahan dapur"
              >
                {categories.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kangkung, tempe, cabai..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {filteredProducts.map((product) => {
                const stock = selectedVendor?.stockByProductId[product.id] ?? 0;
                const qty = cart.find((c) => c.productId === product.id)?.quantity ?? 0;

                return (
                  <div
                    key={product.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      qty > 0 ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      {product.image && (
                        <ResilientImage
                          src={product.image}
                          alt={product.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200"
                          fallbackLabel={product.name}
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-950 text-base">
                          {product.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {product.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mt-1">
                          <span className="font-mono-num font-semibold text-emerald-800">
                            {formatRupiah(product.price)}/{product.unit}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={stock > 0 ? 'text-slate-600' : 'text-rose-700 font-semibold'}>
                            {stock > 0 ? `Stok gerobak: ${stock}` : 'Stok habis'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {qty > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateCart(product.id, -1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span className="w-10 text-center font-mono-num text-sm font-bold text-slate-950">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={qty >= stock}
                            onClick={() => onUpdateCart(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={stock <= 0}
                          onClick={() => onUpdateCart(product.id, 1)}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          <span>{stock > 0 ? 'Tambah' : 'Habis'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Basket & Checkout */}
        <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 lg:sticky lg:top-20">
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Keranjang Belanja
                </h2>
                <p className="text-xs text-slate-500">
                  Dari {selectedVendor?.name}
                </p>
              </div>
              {cartLines.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            {cartLines.length === 0 ? (
              <div className="py-5 text-center text-sm text-slate-500 border-b border-slate-100">
                Pilih sayuran dan lauk dari gerobak, atau klik{' '}
                <button
                  type="button"
                  onClick={() => setShowCallModal(true)}
                  className="font-semibold text-emerald-800 underline underline-offset-4 cursor-pointer"
                >
                  Panggil Mampir
                </button>{' '}
                untuk belanja langsung di depan pagar.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border-b border-slate-100 pb-2">
                {cartLines.map((line) => (
                  <div
                    key={line.product.id}
                    className="py-2 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {line.product.name}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {line.quantity} {line.product.unit} × {formatRupiah(line.product.price)}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold text-slate-950 shrink-0">
                      {formatRupiah(line.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama pemesan *"
                aria-label="Nama pemesan"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="No. WhatsApp (08xxx)"
                aria-label="Nomor WhatsApp pemesan"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono-num"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={customerAddress}
                onChange={(e) => onChangeAddress(e.target.value)}
                placeholder="Alamat rumah / patokan pagar *"
                aria-label="Alamat pengantaran"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                aria-label="Metode pembayaran"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="COD">COD (Bayar di Pagar)</option>
                <option value="QRIS">QRIS Instan</option>
              </select>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan (misal: pilih sayur yang muda)"
              aria-label="Catatan untuk abang sayur"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm"
            />

            {/* Kode Referral & Voucher Tetangga */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              {referralState.appliedCode ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-900">
                      Kode {referralState.appliedCode} aktif
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      {subtotal >= 10000
                        ? `Potongan ${formatRupiah(REFERRAL_DISCOUNT_AMOUNT)} diterapkan`
                        : 'Belanja min. Rp 10.000 untuk aktifkan potongan'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClearReferralCode}
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                  >
                    Hapus
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Ticket
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={refInput}
                        onChange={(e) => {
                          setRefInput(e.target.value.toUpperCase());
                          if (refError) setRefError(null);
                        }}
                        placeholder="Kode referral tetangga (misal: TETANGGA5)"
                        aria-label="Kode referral tetangga"
                        className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 font-mono-num text-xs uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyRefSubmit}
                      className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                    >
                      Pakai
                    </button>
                  </div>
                  {refError && <p className="text-[11px] text-rose-700">{refError}</p>}
                </div>
              )}

              {referralState.rewardBalance > 0 && (
                <label className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer py-1">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={useRewardBalance}
                      onChange={(e) => setUseRewardBalance(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-800"
                    />
                    <span>Gunakan Saldo Voucher Tetangga</span>
                  </span>
                  <span className="font-mono-num font-bold text-emerald-800">
                    {formatRupiah(referralState.rewardBalance)}
                  </span>
                </label>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal Belanja</span>
                <span className="font-mono-num text-slate-900">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ongkos Antar Gerobak</span>
                <span className="font-mono-num text-slate-900">
                  {deliveryFee === 0 ? 'Gratis' : formatRupiah(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Biaya Layanan Aplikasi</span>
                <span className="font-mono-num text-slate-900">{formatRupiah(serviceFee)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Diskon Referral & Voucher</span>
                  <span className="font-mono-num">-{formatRupiah(totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-100 text-sm font-bold text-slate-950">
                <span>Total Bayar</span>
                <span className="font-mono-num text-xl">{formatRupiah(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cartLines.length === 0 || !selectedVendor?.isOnline}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>
                {!selectedVendor?.isOnline
                  ? 'Pedagang Sedang Tutup'
                  : 'Pesan Antar ke Depan Pagar'}
              </span>
            </button>
          </form>

          {/* Ajak Tetangga & Share Referral */}
          <div className="mt-5 pt-5 border-t border-slate-200 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-950 inline-flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                  <span>Ajak Tetangga, Dapat Rp 5.000</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Tetangga hemat Rp 5.000 belanja pertama, Anda dapat voucher Rp 5.000 per ajakan.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Kode Referral Anda</p>
                <p className="font-mono-num text-sm font-bold text-slate-950 truncate">
                  {referralState.myCode}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateMyReferralCode(customerName)}
                  className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  Sesuaikan Nama
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      referralState.myCode,
                      `Kode ${referralState.myCode} disalin!`
                    )
                  }
                  className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="tabular-nums">
                {referralState.invitedCount} tetangga bergabung · Saldo{' '}
                <strong className="font-mono-num text-emerald-800">
                  {formatRupiah(referralState.rewardBalance)}
                </strong>
              </span>
              <button
                type="button"
                onClick={onSimulateNeighborClaim}
                className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
              >
                + Simulasi Klaim Tetangga
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={waReferralHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Kirim ke WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  void handleCopyText(
                    referralShareUrl,
                    'Link ajakan tetangga berhasil disalin!'
                  )
                }
                className="min-h-[42px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Salin Link</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Modal Panggil Mampir */}
      {showCallModal && selectedVendor && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCallStopSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Panggil Gerobak Mampir
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedVendor.name} · {selectedVendor.streetNow}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCallModal(false)}
                aria-label="Tutup modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Abang sayur akan membelokkan gerobak ke depan pagar rumah Anda agar Anda bisa memilih sayur langsung.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama Anda *"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="No. WhatsApp (08xxx)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono-num"
              />
            </div>
            <input
              type="text"
              required
              value={customerAddress}
              onChange={(e) => onChangeAddress(e.target.value)}
              placeholder="Alamat rumah / blok *"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              rows={2}
              value={callNote}
              onChange={(e) => setCallNote(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm"
            />

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
            >
              Panggil Sekarang
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
