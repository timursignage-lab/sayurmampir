import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  ClipboardList,
  Lock,
  LogIn,
  ShoppingBasket,
  Store,
  WifiOff,
  X,
} from 'lucide-react';
import { BelanjaView } from './components/BelanjaView';
import { MitraView } from './components/MitraView';
import { OwnerView } from './components/OwnerView';
import { PesananView } from './components/PesananView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProductCatalogModal } from './components/ProductCatalogModal';
import { QRPosterModal } from './components/QRPosterModal';
import { VendorManagerModal } from './components/VendorManagerModal';
import { WholesaleManagerModal } from './components/WholesaleManagerModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSayurStore } from './hooks/useSayurStore';
import { Order, PaymentMethod, TabId } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('belanja');
  const [activeMitraId, setActiveMitraId] = useState<string>('vnd-ujang');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrInitialVendorId, setQrInitialVendorId] = useState<string | undefined>(undefined);
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [wholesaleModalOpen, setWholesaleModalOpen] = useState(false);
  const [pendingProtectedTab, setPendingProtectedTab] = useState<TabId | null>(null);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const {
    user,
    authBusy,
    isCloudMode,
    cloudLoading,
    toastMessage,
    vendors,
    products,
    orders,
    ownerLedger,
    platformConfig,
    customerAddress,
    setCustomerAddress,
    customerProfile,
    referralState,
    appViewMode,
    setAppViewMode,
    buyerOnlyMode,
    hideOwnerTab,
    setBuyerOnlyMode,
    ownerPin,
    ownerUnlocked,
    wholesaleBundles,
    supplierWhatsapp,
    selectedVendorId,
    cart,
    showToast,
    handleLogin,
    handleLogout,
    handleSelectVendor,
    handleUpdateCart,
    handleClearCart,
    handleApplyReferralCode,
    handleClearReferralCode,
    handleUpdateMyReferralCode,
    handleSimulateNeighborClaim,
    handleSubmitOrder,
    handleCallVendorToStop,
    handleAdvanceOrderStatus,
    handleSendMessage,
    handleToggleVendorOnline,
    handleAdjustStock,
    handleSetStockEmpty,
    handleSimulateIncomingOrder,
    handleAddProduct,
    handleUpdateProduct,
    handleDeleteProduct,
    handleResetDefaultProducts,
    handleAddVendor,
    handleUpdateVendor,
    handleDeleteVendor,
    handleSaveOwnerPin,
    handleLockOwner,
    handleVerifyOwnerPin,
    handleActivatePriorityPartner,
    handleOrderWholesaleBundle,
    handleSaveSupplierWhatsapp,
    handleAddWholesaleBundle,
    handleUpdateWholesaleBundle,
    handleDeleteWholesaleBundle,
    handleResetWholesaleBundles,
    handleUpdatePlatformConfig,
    handleSimulateBatchCompleted,
    handleRecordSponsorPayment,
    handleReorder,
  } = useSayurStore();

  const activeOrderCount = useMemo(
    () =>
      orders.filter((o) => o.status !== 'selesai' && o.status !== 'dibatalkan').length,
    [orders]
  );

  const navItems: {
    id: TabId;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'belanja', label: 'Belanja', mobileLabel: 'Belanja', icon: ShoppingBasket },
    { id: 'pesanan', label: 'Pesanan', mobileLabel: 'Pesanan', icon: ClipboardList },
    { id: 'mitra', label: 'Mode Mitra', mobileLabel: 'Mitra', icon: Store },
    { id: 'owner', label: 'Cuan Owner', mobileLabel: 'Owner', icon: Briefcase },
  ];

  const visibleNavItems = useMemo(() => {
    if (appViewMode === 'pembeli') {
      return navItems.filter((item) => item.id === 'belanja' || item.id === 'pesanan');
    }
    if (appViewMode === 'mitra') {
      return navItems.filter((item) => item.id !== 'owner');
    }
    return navItems;
  }, [appViewMode]);

  useEffect(() => {
    if (hideOwnerTab && activeTab === 'owner') {
      setActiveTab('belanja');
    } else if (buyerOnlyMode && activeTab === 'mitra') {
      setActiveTab('belanja');
    }
  }, [hideOwnerTab, buyerOnlyMode, activeTab]);

  useEffect(() => {
    if (!pendingProtectedTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingProtectedTab(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingProtectedTab]);

  const navigateToTab = (target: TabId) => {
    if (target === 'owner' && hideOwnerTab) return;
    if (target === 'mitra' && buyerOnlyMode) return;
    if (target === 'owner' && ownerPin && !ownerUnlocked) {
      setPendingProtectedTab(target);
      setPinAttempt('');
      setPinError(null);
      return;
    }
    setActiveTab(target);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (handleVerifyOwnerPin(pinAttempt)) {
      const dest = pendingProtectedTab ?? 'owner';
      setPendingProtectedTab(null);
      setPinAttempt('');
      setPinError(null);
      setBuyerOnlyMode(false);
      setActiveTab(dest);
    } else {
      setPinError('PIN salah. Silakan coba lagi.');
    }
  };

  const handleCheckoutAndNavigate = async (payload: {
    customerName: string;
    customerPhone?: string;
    address: string;
    paymentMethod: PaymentMethod;
    note: string;
    useRewardBalance?: boolean;
  }) => {
    await handleSubmitOrder(payload);
    setActiveTab('pesanan');
  };

  const openQrPosterModal = (vendorId?: string) => {
    setQrInitialVendorId(vendorId || 'all');
    setQrModalOpen(true);
  };

  const handleCallAndNavigate = async (
    vendorId: string,
    customerName: string,
    address: string,
    note: string,
    customerPhone?: string
  ) => {
    await handleCallVendorToStop(vendorId, customerName, address, note, customerPhone);
    setActiveTab('pesanan');
  };

  const handleReorderAndJump = (order: Order) => {
    handleReorder(order);
    setActiveTab('belanja');
  };

  const handleCopyBuyerLink = async () => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://sayurmampir.app/';
    const buyerUrl = `${base}?view=pembeli`;
    try {
      await navigator.clipboard.writeText(buyerUrl);
      showToast('Link khusus Pembeli disalin! Tab Mitra & Owner disembunyikan.');
    } catch {
      showToast(`Bagikan link ini: ${buyerUrl}`);
    }
  };

  const handleCopyMitraLink = async () => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://sayurmampir.app/';
    const mitraUrl = `${base}?view=mitra`;
    try {
      await navigator.clipboard.writeText(mitraUrl);
      showToast('Link khusus Mitra disalin! Tab Cuan Owner disembunyikan.');
    } catch {
      showToast(`Bagikan link Mitra ini: ${mitraUrl}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-slate-900 flex flex-col">
      {/* Top Bar: 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('belanja')}
            className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-extrabold tracking-tight text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="./logo-sayurmampir.png"
              alt="Logo SayurMampir"
              className="w-9 h-9 md:w-11 md:h-11 object-contain shrink-0"
            />
            <span>SayurMampir</span>
          </button>

          {/* Zone 2: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Menu utama">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={`min-h-[44px] px-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-emerald-800 underline underline-offset-8 decoration-2'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                  {item.id === 'pesanan' && activeOrderCount > 0
                    ? ` (${activeOrderCount})`
                    : ''}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              compact
              fallback={
                hideOwnerTab ? (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab(activeTab === 'pesanan' ? 'belanja' : 'pesanan')
                    }
                    className="inline-flex items-center min-h-[44px] px-3.5 rounded-xl bg-emerald-800 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {activeTab === 'pesanan'
                      ? 'Belanja Sayur'
                      : activeOrderCount > 0
                        ? `Pesanan (${activeOrderCount})`
                        : 'Pesanan Saya'}
                  </button>
                ) : activeTab === 'owner' ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('belanja')}
                    className="inline-flex items-center min-h-[44px] px-3.5 rounded-xl bg-emerald-800 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Belanja Sayur
                  </button>
                ) : !isCloudMode ? (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleLogin()}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-emerald-800 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{authBusy ? 'Masuk...' : 'Masuk Google'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateToTab('owner')}
                    className="inline-flex items-center min-h-[44px] px-3.5 rounded-xl bg-emerald-800 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Kas Owner
                  </button>
                )
              }
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        {cloudLoading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-600">
            Memuat data SayurMampir dari cloud...
          </div>
        ) : (
          <>
            {activeTab === 'belanja' && (
              <BelanjaView
                vendors={vendors}
                products={products}
                selectedVendorId={selectedVendorId}
                onSelectVendor={handleSelectVendor}
                customerAddress={customerAddress}
                onChangeAddress={setCustomerAddress}
                customerProfile={customerProfile}
                cart={cart}
                onUpdateCart={handleUpdateCart}
                onClearCart={handleClearCart}
                platformConfig={platformConfig}
                referralState={referralState}
                onApplyReferralCode={handleApplyReferralCode}
                onClearReferralCode={handleClearReferralCode}
                onUpdateMyReferralCode={handleUpdateMyReferralCode}
                onSimulateNeighborClaim={handleSimulateNeighborClaim}
                onNotify={showToast}
                onSubmitOrder={(payload) => void handleCheckoutAndNavigate(payload)}
                onCallVendorToStop={(vendorId, name, addr, note, phone) =>
                  void handleCallAndNavigate(vendorId, name, addr, note, phone)
                }
              />
            )}

            {activeTab === 'pesanan' && (
              <PesananView
                orders={orders}
                vendors={vendors}
                buyerOnlyMode={buyerOnlyMode}
                onSendMessage={(orderId, sender, text) =>
                  void handleSendMessage(orderId, sender, text)
                }
                onReorder={handleReorderAndJump}
                onGoToShop={() => setActiveTab('belanja')}
                onGoToMitra={() => navigateToTab('mitra')}
              />
            )}

            {activeTab === 'mitra' && (
              <MitraView
                vendors={vendors}
                products={products}
                orders={orders}
                activeMitraId={activeMitraId}
                platformConfig={platformConfig}
                wholesaleBundles={wholesaleBundles}
                supplierWhatsapp={supplierWhatsapp}
                onSelectMitra={setActiveMitraId}
                onToggleOnline={handleToggleVendorOnline}
                onAdvanceOrderStatus={(orderId, nextStatus) =>
                  void handleAdvanceOrderStatus(orderId, nextStatus)
                }
                onAdjustStock={handleAdjustStock}
                onSetStockEmpty={handleSetStockEmpty}
                onSimulateIncomingOrder={(vendorId) =>
                  void handleSimulateIncomingOrder(vendorId)
                }
                onActivatePriorityPartner={(vendorId) =>
                  void handleActivatePriorityPartner(vendorId)
                }
                onOrderWholesaleBundle={(vendorId, bundle) =>
                  void handleOrderWholesaleBundle(vendorId, bundle)
                }
                onOpenQrPoster={(vendorId) => openQrPosterModal(vendorId)}
                onOpenCatalogManager={() => setCatalogModalOpen(true)}
                onOpenVendorManager={() => setVendorModalOpen(true)}
                onOpenWholesaleManager={() => setWholesaleModalOpen(true)}
              />
            )}

            {activeTab === 'owner' && !hideOwnerTab && (
              <OwnerView
                platformConfig={platformConfig}
                ledger={ownerLedger}
                orders={orders}
                user={user}
                authBusy={authBusy}
                isCloudMode={isCloudMode}
                ownerPin={ownerPin}
                onLogin={handleLogin}
                onLogout={handleLogout}
                onUpdateConfig={(next) => void handleUpdatePlatformConfig(next)}
                onSaveOwnerPin={handleSaveOwnerPin}
                onLockOwner={() => {
                  handleLockOwner();
                  setActiveTab('belanja');
                }}
                onSimulateBatchOrders={() => void handleSimulateBatchCompleted()}
                onRecordSponsorPayment={() => void handleRecordSponsorPayment()}
                onOpenQrPoster={() => openQrPosterModal('all')}
                onOpenCatalogManager={() => setCatalogModalOpen(true)}
                onOpenVendorManager={() => setVendorModalOpen(true)}
                onOpenWholesaleManager={() => setWholesaleModalOpen(true)}
                onCopyBuyerLink={() => void handleCopyBuyerLink()}
                onCopyMitraLink={() => void handleCopyMitraLink()}
              />
            )}

            {hideOwnerTab && (
              <div className="pt-8 text-center">
                <button
                  type="button"
                  onClick={() => {
                    if (ownerPin && !ownerUnlocked) {
                      setPendingProtectedTab('owner');
                      setPinAttempt('');
                      setPinError(null);
                    } else {
                      setAppViewMode('all');
                      showToast('Mode penuh Owner ditampilkan kembali.');
                    }
                  }}
                  className="text-xs text-slate-400 hover:text-slate-700 underline underline-offset-4 cursor-pointer"
                >
                  Akses Pemilik
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <QRPosterModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        vendors={vendors}
        initialVendorId={qrInitialVendorId}
        onNotify={showToast}
      />

      <VendorManagerModal
        isOpen={vendorModalOpen}
        onClose={() => setVendorModalOpen(false)}
        vendors={vendors}
        onAddVendor={handleAddVendor}
        onUpdateVendor={handleUpdateVendor}
        onDeleteVendor={handleDeleteVendor}
      />

      {pendingProtectedTab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-lock-title"
        >
          <form
            onSubmit={handleUnlockSubmit}
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-emerald-800" aria-hidden="true" />
                <h2 id="pin-lock-title" className="font-display text-base font-bold text-slate-950">
                  Masukkan PIN Cuan Owner
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingProtectedTab(null)}
                aria-label="Tutup dialog PIN"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Tab Cuan Owner dilindungi PIN agar hanya pemilik yang dapat mengakses kas dan pengaturan tarif.
            </p>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              value={pinAttempt}
              onChange={(e) => {
                setPinAttempt(e.target.value.replace(/[^0-9]/g, ''));
                if (pinError) setPinError(null);
              }}
              placeholder="Masukkan PIN..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-center text-lg tracking-widest"
            />
            {pinError && <p className="text-xs text-rose-700">{pinError}</p>}
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
            >
              Buka Akses
            </button>
          </form>
        </div>
      )}

      <ProductCatalogModal
        isOpen={catalogModalOpen}
        onClose={() => setCatalogModalOpen(false)}
        products={products}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onResetDefaults={handleResetDefaultProducts}
      />

      <WholesaleManagerModal
        isOpen={wholesaleModalOpen}
        onClose={() => setWholesaleModalOpen(false)}
        bundles={wholesaleBundles}
        products={products}
        supplierWhatsapp={supplierWhatsapp}
        onSaveSupplierWhatsapp={handleSaveSupplierWhatsapp}
        onAddBundle={handleAddWholesaleBundle}
        onUpdateBundle={handleUpdateWholesaleBundle}
        onDeleteBundle={handleDeleteWholesaleBundle}
        onResetDefaults={handleResetWholesaleBundles}
      />

      {/* Ephemeral Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-40 rounded-xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-6 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-800 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Mode Offline</span>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (< md): 64px */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div
          className={`grid ${
            appViewMode === 'pembeli'
              ? 'grid-cols-2'
              : appViewMode === 'mitra'
                ? 'grid-cols-3'
                : 'grid-cols-4'
          } h-16 items-center`}
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.mobileLabel}
                  {item.id === 'pesanan' && activeOrderCount > 0
                    ? ` (${activeOrderCount})`
                    : ''}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
