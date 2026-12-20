import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CUSTOMER_HOME_POINT,
  DEFAULT_PLATFORM_CONFIG,
  INITIAL_ORDERS,
  INITIAL_OWNER_LEDGER,
  INITIAL_PRODUCTS,
  INITIAL_VENDORS,
  NEIGHBORHOOD_STREETS,
  WHOLESALE_BUNDLES,
} from '../data/sayurData';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import {
  CartItem,
  ChatMessage,
  Order,
  OrderStatus,
  OwnerLedgerEntry,
  PaymentMethod,
  PlatformConfig,
  Product,
  ReferralState,
  Vendor,
  WholesaleBundle,
} from '../types';
import {
  calcDistanceMeters,
  calcEtaMinutes,
  formatRupiah,
  formatTimeShort,
} from '../utils/formatters';
import {
  clampNumber,
  clampString,
  sanitizeId,
  sanitizeInvoiceCode,
  SCHEMA_LIMITS,
} from '../utils/validation';

const STORAGE_KEYS = {
  vendors: 'sm_vendors_v1',
  products: 'sm_products_v1',
  orders: 'sm_orders_v1',
  ledger: 'sm_ledger_v1',
  config: 'sm_config_v1',
  address: 'sm_address_v1',
  profile: 'sm_customer_profile_v1',
  referral: 'sm_referral_v1',
  ownerPin: 'sm_owner_pin_v1',
  viewMode: 'sm_view_mode_v1',
  wholesaleBundles: 'sm_wholesale_bundles_v1',
  supplierWhatsapp: 'sm_supplier_wa_v1',
};

export type AppViewMode = 'all' | 'mitra' | 'pembeli';

const DEFAULT_REFERRAL_STATE: ReferralState = {
  myCode: 'RATNA-MAMPIR',
  invitedCount: 0,
  rewardBalance: 0,
  appliedCode: '',
  claimedCodes: [],
};

export const REFERRAL_DISCOUNT_AMOUNT = 5000;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in private browsing
  }
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function buildFirestoreOrderPayload(uid: string, order: Order) {
  const safeItems = order.items.slice(0, SCHEMA_LIMITS.ITEMS_MAX).map((item) => ({
    productId: sanitizeId(item.productId, 'prd-item'),
    name: clampString(item.name, SCHEMA_LIMITS.ITEM_NAME_MAX) || 'Sayur Segar',
    unit: clampString(item.unit, SCHEMA_LIMITS.UNIT_MAX) || 'pack',
    price: clampNumber(item.price, 0, 100_000_000),
    quantity: clampNumber(item.quantity, 1, 1000),
  }));

  const safeMessages = order.messages.slice(0, SCHEMA_LIMITS.MESSAGES_MAX).map((msg) => ({
    id: sanitizeId(msg.id, 'msg'),
    sender: msg.sender === 'mitra' ? 'mitra' : 'pembeli',
    text: clampString(msg.text, SCHEMA_LIMITS.NOTE_MAX) || 'Pesan',
    timeStr: clampString(msg.timeStr, 20) || '07:00',
  }));

  return {
    ownerId: uid,
    invoiceCode: sanitizeInvoiceCode(order.id),
    orderType: order.type,
    customerName: clampString(order.customerName, SCHEMA_LIMITS.NAME_MAX) || 'Pelanggan',
    address: clampString(order.address, SCHEMA_LIMITS.ADDRESS_MAX) || NEIGHBORHOOD_STREETS[0],
    vendorId: sanitizeId(order.vendorId, 'vnd-ujang'),
    vendorName: clampString(order.vendorName, SCHEMA_LIMITS.NAME_MAX) || 'Abang Sayur',
    items: safeItems,
    subtotal: clampNumber(order.subtotal, 0, 1_000_000_000),
    deliveryFee: clampNumber(order.deliveryFee, 0, 1_000_000),
    platformFee: clampNumber(order.platformFee, 0, 1_000_000),
    mitraCommission: clampNumber(order.mitraCommission, 0, 1_000_000),
    total: clampNumber(order.total, 0, 1_000_000_000),
    paymentMethod: order.paymentMethod,
    note: clampString(order.note, SCHEMA_LIMITS.NOTE_MAX),
    status: order.status,
    etaMinutes: clampNumber(order.etaMinutes, 0, 10000),
    distanceMeters: clampNumber(order.distanceMeters, 0, 1_000_000),
    messages: safeMessages,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildFirestoreLedgerPayload(uid: string, entry: OwnerLedgerEntry) {
  return {
    ownerId: uid,
    source: entry.source,
    label: clampString(entry.label, SCHEMA_LIMITS.LEDGER_LABEL_MAX) || 'Transaksi',
    detail: clampString(entry.detail, SCHEMA_LIMITS.LEDGER_DETAIL_MAX),
    amount: clampNumber(entry.amount, 0, 1_000_000_000),
    createdAt: serverTimestamp(),
  };
}

export function useSayurStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [vendors, setVendors] = useState<Vendor[]>(() =>
    readStorage(STORAGE_KEYS.vendors, INITIAL_VENDORS)
  );
  const [products, setProducts] = useState<Product[]>(() =>
    readStorage(STORAGE_KEYS.products, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage(STORAGE_KEYS.orders, INITIAL_ORDERS)
  );
  const [ownerLedger, setOwnerLedger] = useState<OwnerLedgerEntry[]>(() =>
    readStorage(STORAGE_KEYS.ledger, INITIAL_OWNER_LEDGER)
  );
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(() =>
    readStorage(STORAGE_KEYS.config, DEFAULT_PLATFORM_CONFIG)
  );
  const [customerAddress, setCustomerAddress] = useState<string>(() =>
    readStorage(STORAGE_KEYS.address, NEIGHBORHOOD_STREETS[0])
  );
  const [customerProfile, setCustomerProfile] = useState<{ name: string; phone: string }>(() =>
    readStorage(STORAGE_KEYS.profile, { name: 'Ibu Ratna', phone: '' })
  );
  const [referralState, setReferralState] = useState<ReferralState>(() =>
    readStorage(STORAGE_KEYS.referral, DEFAULT_REFERRAL_STATE)
  );
  const [ownerPin, setOwnerPin] = useState<string>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.ownerPin, '');
    return saved && saved.length >= 4 ? saved : saved === 'OFF' ? '' : '1234';
  });
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.ownerPin, '');
    return saved === 'OFF';
  });
  const [appViewMode, setAppViewMode] = useState<AppViewMode>(() =>
    readStorage<AppViewMode>(STORAGE_KEYS.viewMode, 'all')
  );
  const buyerOnlyMode = appViewMode === 'pembeli';
  const hideOwnerTab = appViewMode !== 'all';
  const setBuyerOnlyMode = useCallback((only: boolean) => {
    setAppViewMode(only ? 'pembeli' : 'all');
  }, []);
  const [wholesaleBundles, setWholesaleBundles] = useState<WholesaleBundle[]>(() =>
    readStorage(STORAGE_KEYS.wholesaleBundles, WHOLESALE_BUNDLES)
  );
  const [supplierWhatsapp, setSupplierWhatsapp] = useState<string>(() =>
    readStorage(STORAGE_KEYS.supplierWhatsapp, '')
  );
  const [selectedVendorId, setSelectedVendorId] = useState<string>(INITIAL_VENDORS[0].id);
  const [cart, setCart] = useState<CartItem[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const isCloudMode = Boolean(user && user.emailVerified);

  // Persist local state
  useEffect(() => {
    writeStorage(STORAGE_KEYS.vendors, vendors);
  }, [vendors]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.products, products);
  }, [products]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.orders, orders);
  }, [orders, isCloudMode]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.ledger, ownerLedger);
  }, [ownerLedger, isCloudMode]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.config, platformConfig);
  }, [platformConfig, isCloudMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.address, customerAddress);
  }, [customerAddress]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.profile, customerProfile);
  }, [customerProfile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.referral, referralState);
  }, [referralState]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ownerPin, ownerPin || 'OFF');
  }, [ownerPin]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.viewMode, appViewMode);
  }, [appViewMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.wholesaleBundles, wholesaleBundles);
  }, [wholesaleBundles]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.supplierWhatsapp, supplierWhatsapp);
  }, [supplierWhatsapp]);

  // Parse deep-link URL params (?mitra=vnd-xxx & ?ref=KODE & ?view=pembeli) from QR poster / WhatsApp share
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const mitraParam = params.get('mitra')?.trim();
      const refParam = params.get('ref')?.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
      const viewParam = params.get('view')?.trim().toLowerCase();

      const notices: string[] = [];

      if (viewParam === 'pembeli') {
        setAppViewMode('pembeli');
      } else if (viewParam === 'mitra') {
        setAppViewMode('mitra');
      } else if (viewParam === 'owner') {
        setAppViewMode('all');
      }

      if (mitraParam) {
        const foundVendor = vendors.find((v) => v.id === mitraParam);
        if (foundVendor) {
          setSelectedVendorId(foundVendor.id);
          notices.push(`Lapak ${foundVendor.name} dipilih`);
        }
      }

      if (refParam && refParam.length >= 4 && refParam.length <= 24) {
        setReferralState((prev) => {
          if (refParam === prev.myCode || prev.claimedCodes.includes(refParam)) {
            return prev;
          }
          return { ...prev, appliedCode: refParam };
        });
        notices.push(`Kode referral ${refParam} aktif`);
      }

      if (notices.length > 0) {
        showToast(notices.join(' · '));
      }
      if (mitraParam || refParam || viewParam) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // Ignore invalid URL query strings
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Moving Abang Sayur simulation on radar map
  useEffect(() => {
    const timer = window.setInterval(() => {
      setVendors((prev) =>
        prev.map((vendor) => {
          if (!vendor.isOnline || vendor.routeWaypoints.length === 0) return vendor;
          const target = vendor.routeWaypoints[vendor.waypointIndex % vendor.routeWaypoints.length];
          const dx = target.x - vendor.position.x;
          const dy = target.y - vendor.position.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 2.2) {
            return {
              ...vendor,
              position: target,
              waypointIndex: (vendor.waypointIndex + 1) % vendor.routeWaypoints.length,
            };
          }

          const step = 2.0;
          return {
            ...vendor,
            position: {
              x: Number((vendor.position.x + (dx / dist) * step).toFixed(2)),
              y: Number((vendor.position.y + (dy / dist) * step).toFixed(2)),
            },
          };
        })
      );
    }, 2400);

    return () => window.clearInterval(timer);
  }, []);

  // Auth listener & Firestore sync
  useEffect(() => {
    let unsubOrders: (() => void) | null = null;
    let unsubLedger: (() => void) | null = null;
    let unsubConfig: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubOrders?.();
      unsubLedger?.();
      unsubConfig?.();
      unsubOrders = null;
      unsubLedger = null;
      unsubConfig = null;

      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setCloudLoading(false);
        return;
      }

      const uid = nextUser.uid;
      setCloudLoading(true);

      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            ownerId: uid,
            displayName: clampString(nextUser.displayName || 'Pemilik SayurMampir', 80),
            customerAddress: clampString(customerAddress, 160),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Seed initial workspace records once upon first workspace creation
          const batch = writeBatch(db);
          for (const ord of INITIAL_ORDERS) {
            const ordRef = doc(db, 'users', uid, 'orders', sanitizeId(ord.id, 'ORD-0001'));
            batch.set(ordRef, buildFirestoreOrderPayload(uid, ord));
          }
          for (const led of INITIAL_OWNER_LEDGER) {
            const ledRef = doc(db, 'users', uid, 'ledger', sanitizeId(led.id, 'LED-0001'));
            batch.set(ledRef, buildFirestoreLedgerPayload(uid, led));
          }
          const cfgRef = doc(db, 'users', uid, 'config', 'platform');
          batch.set(cfgRef, {
            ownerId: uid,
            ...DEFAULT_PLATFORM_CONFIG,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        }

        const ordersQuery = query(
          collection(db, 'users', uid, 'orders'),
          where('ownerId', '==', uid),
          limit(100)
        );
        unsubOrders = onSnapshot(
          ordersQuery,
          (snap) => {
            const nextOrders: Order[] = snap.docs
              .map((d) => {
                const raw = d.data();
                const orderType: Order['type'] =
                  raw.orderType === 'panggil_mampir' ? 'panggil_mampir' : 'belanja';
                const payMethod: PaymentMethod =
                  raw.paymentMethod === 'QRIS' ? 'QRIS' : 'COD';
                return {
                  id: String(raw.invoiceCode || d.id),
                  type: orderType,
                  customerName: String(raw.customerName || 'Pelanggan'),
                  address: String(raw.address || ''),
                  vendorId: String(raw.vendorId || 'vnd-ujang'),
                  vendorName: String(raw.vendorName || 'Abang Sayur'),
                  items: Array.isArray(raw.items) ? raw.items : [],
                  subtotal: Number(raw.subtotal || 0),
                  deliveryFee: Number(raw.deliveryFee || 0),
                  platformFee: Number(raw.platformFee || 0),
                  mitraCommission: Number(raw.mitraCommission || 0),
                  total: Number(raw.total || 0),
                  paymentMethod: payMethod,
                  note: String(raw.note || ''),
                  status: (raw.status as OrderStatus) || 'menunggu',
                  createdAt: timestampToMs(raw.createdAt),
                  etaMinutes: Number(raw.etaMinutes || 3),
                  distanceMeters: Number(raw.distanceMeters || 250),
                  messages: Array.isArray(raw.messages) ? raw.messages : [],
                };
              })
              .sort((a, b) => b.createdAt - a.createdAt);
            setOrders(nextOrders);
            setCloudLoading(false);
          },
          (err) => {
            setCloudLoading(false);
            handleFirestoreError(err, OperationType.LIST, `users/${uid}/orders`);
          }
        );

        const ledgerQuery = query(
          collection(db, 'users', uid, 'ledger'),
          where('ownerId', '==', uid),
          limit(100)
        );
        unsubLedger = onSnapshot(
          ledgerQuery,
          (snap) => {
            const nextLedger: OwnerLedgerEntry[] = snap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  source: raw.source,
                  label: String(raw.label || ''),
                  detail: String(raw.detail || ''),
                  amount: Number(raw.amount || 0),
                  createdAt: timestampToMs(raw.createdAt),
                };
              })
              .sort((a, b) => b.createdAt - a.createdAt);
            setOwnerLedger(nextLedger);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${uid}/ledger`);
          }
        );

        const configRef = doc(db, 'users', uid, 'config', 'platform');
        unsubConfig = onSnapshot(
          configRef,
          (snap) => {
            if (snap.exists()) {
              const raw = snap.data();
              setPlatformConfig({
                buyerServiceFee: Number(raw.buyerServiceFee ?? DEFAULT_PLATFORM_CONFIG.buyerServiceFee),
                mitraCommissionPerOrder: Number(
                  raw.mitraCommissionPerOrder ?? DEFAULT_PLATFORM_CONFIG.mitraCommissionPerOrder
                ),
                priorityWeeklyFee: Number(
                  raw.priorityWeeklyFee ?? DEFAULT_PLATFORM_CONFIG.priorityWeeklyFee
                ),
                umkmPromoTitle: String(
                  raw.umkmPromoTitle ?? DEFAULT_PLATFORM_CONFIG.umkmPromoTitle
                ),
                umkmPromoWeeklyFee: Number(
                  raw.umkmPromoWeeklyFee ?? DEFAULT_PLATFORM_CONFIG.umkmPromoWeeklyFee
                ),
              });
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${uid}/config/platform`);
          }
        );
      } catch (err) {
        setCloudLoading(false);
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    });

    return () => {
      unsubAuth();
      unsubOrders?.();
      unsubLedger?.();
      unsubConfig?.();
    };
  }, []);

  const handleLogin = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('Berhasil masuk & menyinkronkan SayurMampir ke Cloud.');
    } catch {
      showToast('Login Google dibatalkan atau gagal.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
      showToast('Keluar dari akun Google. Kembali ke penyimpanan lokal.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSelectVendor = (vendorId: string) => {
    setSelectedVendorId(vendorId);
    setCart([]);
  };

  const handleUpdateCart = (productId: string, delta: number) => {
    const vendor = vendors.find((v) => v.id === selectedVendorId);
    const maxStock = vendor?.stockByProductId[productId] ?? 0;

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === productId);
      const nextQty = Math.min(maxStock, (existing?.quantity ?? 0) + delta);
      if (nextQty <= 0) {
        return prev.filter((c) => c.productId !== productId);
      }
      if (existing) {
        return prev.map((c) => (c.productId === productId ? { ...c, quantity: nextQty } : c));
      }
      return [...prev, { productId, quantity: nextQty }];
    });
  };

  const handleClearCart = () => setCart([]);

  const addLedgerEntry = useCallback(
    async (entry: OwnerLedgerEntry) => {
      if (isCloudMode && user) {
        const entryId = sanitizeId(entry.id, `LED-${Date.now()}`);
        const ref = doc(db, 'users', user.uid, 'ledger', entryId);
        try {
          await setDoc(ref, buildFirestoreLedgerPayload(user.uid, entry));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/ledger/${entryId}`);
        }
      } else {
        setOwnerLedger((prev) => [entry, ...prev]);
      }
    },
    [isCloudMode, user]
  );

  const createOrderRecord = useCallback(
    async (order: Order) => {
      if (isCloudMode && user) {
        const docId = sanitizeId(order.id, `ORD-${Date.now()}`);
        const ref = doc(db, 'users', user.uid, 'orders', docId);
        try {
          await setDoc(ref, buildFirestoreOrderPayload(user.uid, order));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/orders/${docId}`);
        }
      } else {
        setOrders((prev) => [order, ...prev]);
      }
    },
    [isCloudMode, user]
  );

  const handleApplyReferralCode = (rawCode: string): { ok: boolean; message: string } => {
    const clean = rawCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 24);
    if (clean.length < 4) {
      return { ok: false, message: 'Masukkan minimal 4 karakter kode referral.' };
    }
    if (clean === referralState.myCode) {
      return { ok: false, message: 'Tidak bisa memakai kode referral milik sendiri.' };
    }
    if (referralState.claimedCodes.includes(clean)) {
      return { ok: false, message: `Kode ${clean} sudah pernah dipakai.` };
    }
    setReferralState((prev) => ({ ...prev, appliedCode: clean }));
    showToast(`Kode referral ${clean} aktif! Hemat ${formatRupiah(REFERRAL_DISCOUNT_AMOUNT)}.`);
    return { ok: true, message: `Kode ${clean} aktif.` };
  };

  const handleClearReferralCode = () => {
    setReferralState((prev) => ({ ...prev, appliedCode: '' }));
  };

  const handleUpdateMyReferralCode = (rawName: string) => {
    const base = rawName
      .trim()
      .toUpperCase()
      .replace(/^IBU\s+|^PAK\s+|^BAPAK\s+/i, '')
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 10);
    const nextCode = base.length >= 3 ? `${base}-MAMPIR` : 'WARGA-MAMPIR';
    setReferralState((prev) => ({ ...prev, myCode: nextCode }));
    showToast(`Kode referral Anda diperbarui ke ${nextCode}.`);
  };

  const handleSimulateNeighborClaim = () => {
    setReferralState((prev) => ({
      ...prev,
      invitedCount: prev.invitedCount + 1,
      rewardBalance: prev.rewardBalance + REFERRAL_DISCOUNT_AMOUNT,
    }));
    showToast(
      `1 tetangga baru belanja pakai kode Anda! Saldo voucher +${formatRupiah(REFERRAL_DISCOUNT_AMOUNT)}.`
    );
  };

  const handleSubmitOrder = async (payload: {
    customerName: string;
    customerPhone?: string;
    address: string;
    paymentMethod: PaymentMethod;
    note: string;
    useRewardBalance?: boolean;
  }) => {
    const vendor = vendors.find((v) => v.id === selectedVendorId);
    if (!vendor || cart.length === 0) return;

    const cleanCustomerName = clampString(payload.customerName, SCHEMA_LIMITS.NAME_MAX) || 'Pelanggan';
    const cleanCustomerPhone = clampString(payload.customerPhone || '', 20);
    setCustomerProfile({ name: cleanCustomerName, phone: cleanCustomerPhone });

    const orderItems = cart
      .map((c) => {
        const prod = products.find((p) => p.id === c.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          name: prod.name,
          unit: prod.unit,
          price: prod.price,
          quantity: c.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (orderItems.length === 0) return;

    const subtotal = orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const deliveryFee = vendor.deliveryFee;
    const platformFee = platformConfig.buyerServiceFee;
    const mitraCommission = platformConfig.mitraCommissionPerOrder;
    const grossTotal = subtotal + deliveryFee + platformFee;

    const activeRefCode = referralState.appliedCode;
    const refDiscount =
      activeRefCode && subtotal >= 10000
        ? Math.min(REFERRAL_DISCOUNT_AMOUNT, grossTotal)
        : 0;
    const rewardDiscount =
      payload.useRewardBalance && referralState.rewardBalance > 0
        ? Math.min(referralState.rewardBalance, Math.max(0, grossTotal - refDiscount))
        : 0;
    const totalDiscount = refDiscount + rewardDiscount;
    const total = Math.max(0, grossTotal - totalDiscount);

    const promoNotes: string[] = [];
    if (cleanCustomerPhone) {
      promoNotes.push(`WA: ${cleanCustomerPhone}`);
    }
    if (activeRefCode && refDiscount > 0) {
      promoNotes.push(`Ref ${activeRefCode} (-${formatRupiah(refDiscount)})`);
    }
    if (rewardDiscount > 0) {
      promoNotes.push(`Voucher Tetangga (-${formatRupiah(rewardDiscount)})`);
    }
    const combinedNote = [payload.note.trim(), ...promoNotes].filter(Boolean).join(' · ');

    const dist = calcDistanceMeters(vendor.position, CUSTOMER_HOME_POINT);
    const eta = calcEtaMinutes(dist);
    const code = `ORD-${Math.floor(3100 + Math.random() * 6800)}`;

    const newOrder: Order = {
      id: code,
      type: 'belanja',
      customerName: cleanCustomerName,
      customerPhone: cleanCustomerPhone || undefined,
      address: clampString(payload.address, SCHEMA_LIMITS.ADDRESS_MAX) || customerAddress,
      vendorId: vendor.id,
      vendorName: vendor.name,
      items: orderItems,
      subtotal,
      deliveryFee,
      platformFee,
      mitraCommission,
      total,
      paymentMethod: payload.paymentMethod,
      note: clampString(combinedNote, SCHEMA_LIMITS.NOTE_MAX),
      referralCode: activeRefCode || undefined,
      discountAmount: totalDiscount > 0 ? totalDiscount : undefined,
      status: 'menunggu',
      createdAt: Date.now(),
      etaMinutes: eta,
      distanceMeters: dist,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'mitra',
          text: `Pesanan ${code} sudah masuk ke gerobak ${vendor.name}. Sebentar lagi saya siapkan.`,
          timeStr: formatTimeShort(Date.now()),
        },
      ],
    };

    // Deduct vendor stock locally
    setVendors((prev) =>
      prev.map((v) => {
        if (v.id !== vendor.id) return v;
        const nextStock = { ...v.stockByProductId };
        for (const item of orderItems) {
          nextStock[item.productId] = Math.max(0, (nextStock[item.productId] ?? 0) - item.quantity);
        }
        return { ...v, stockByProductId: nextStock };
      })
    );

    if (refDiscount > 0 || rewardDiscount > 0) {
      setReferralState((prev) => ({
        ...prev,
        appliedCode: refDiscount > 0 ? '' : prev.appliedCode,
        claimedCodes:
          refDiscount > 0 && activeRefCode
            ? [...prev.claimedCodes, activeRefCode]
            : prev.claimedCodes,
        rewardBalance: Math.max(0, prev.rewardBalance - rewardDiscount),
      }));
    }

    setCart([]);
    await createOrderRecord(newOrder);
    showToast(
      totalDiscount > 0
        ? `Pesanan ${code} dikirim! Hemat ${formatRupiah(totalDiscount)}.`
        : `Pesanan ${code} dikirim ke ${vendor.name}.`
    );
  };

  const handleCallVendorToStop = async (
    vendorId: string,
    customerName: string,
    address: string,
    note: string,
    customerPhone?: string
  ) => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    const cleanCustomerName = clampString(customerName, SCHEMA_LIMITS.NAME_MAX) || 'Pelanggan';
    const cleanCustomerPhone = clampString(customerPhone || '', 20);
    setCustomerProfile({ name: cleanCustomerName, phone: cleanCustomerPhone });

    const combinedNote = [
      note.trim(),
      cleanCustomerPhone ? `WA: ${cleanCustomerPhone}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const dist = calcDistanceMeters(vendor.position, CUSTOMER_HOME_POINT);
    const eta = calcEtaMinutes(dist);
    const code = `PGL-${Math.floor(1100 + Math.random() * 8800)}`;

    const callOrder: Order = {
      id: code,
      type: 'panggil_mampir',
      customerName: cleanCustomerName,
      customerPhone: cleanCustomerPhone || undefined,
      address: clampString(address, SCHEMA_LIMITS.ADDRESS_MAX) || customerAddress,
      vendorId: vendor.id,
      vendorName: vendor.name,
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      mitraCommission: Math.min(1000, platformConfig.mitraCommissionPerOrder),
      total: 0,
      paymentMethod: 'COD',
      note: clampString(combinedNote, SCHEMA_LIMITS.NOTE_MAX),
      status: 'menuju',
      createdAt: Date.now(),
      etaMinutes: eta,
      distanceMeters: dist,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'mitra',
          text: `Siap! Saya belokkan gerobak ke ${address}. Perkiraan ${eta} menit sampai depan pagar.`,
          timeStr: formatTimeShort(Date.now()),
        },
      ],
    };

    await createOrderRecord(callOrder);
    showToast(`${vendor.name} dipanggil mampir ke depan pagar!`);
  };

  const handleAdvanceOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'selesai' || target.status === 'dibatalkan') return;

    const statusMsgText =
      nextStatus === 'menuju'
        ? 'Pesanan diterima! Gerobak sedang menuju ke rumah Anda.'
        : nextStatus === 'sampai'
          ? 'Permisi, gerobak sudah sampai di depan pagar rumah Anda.'
          : nextStatus === 'selesai'
            ? 'Terima kasih sudah berbelanja di SayurMampir!'
            : 'Maaf, pesanan tidak dapat diproses saat ini.';

    const nextMessages: ChatMessage[] = [
      ...target.messages.slice(-48),
      {
        id: `msg-${Date.now()}`,
        sender: 'mitra',
        text: statusMsgText,
        timeStr: formatTimeShort(Date.now()),
      },
    ];

    if (isCloudMode && user) {
      const docId = sanitizeId(orderId, 'ORD-0001');
      const ref = doc(db, 'users', user.uid, 'orders', docId);
      try {
        await updateDoc(ref, {
          status: nextStatus,
          messages: nextMessages,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/orders/${docId}`);
      }
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: nextStatus, messages: nextMessages } : o
        )
      );
    }

    if (nextStatus === 'selesai') {
      setVendors((prev) =>
        prev.map((v) =>
          v.id === target.vendorId ? { ...v, completedTrips: v.completedTrips + 1 } : v
        )
      );

      const stamp = Date.now();
      if (target.platformFee > 0) {
        await addLedgerEntry({
          id: `LED-SVC-${target.id}-${stamp}`,
          source: 'biaya_layanan',
          label: `Biaya Layanan (${target.id})`,
          detail: `${target.customerName} · ${target.vendorName}`,
          amount: target.platformFee,
          createdAt: stamp,
        });
      }
      if (target.mitraCommission > 0) {
        await addLedgerEntry({
          id: `LED-COM-${target.id}-${stamp}`,
          source: 'komisi_mitra',
          label: `Komisi Mitra (${target.id})`,
          detail: `Order selesai · ${target.vendorName}`,
          amount: target.mitraCommission,
          createdAt: stamp,
        });
      }
      showToast(`Order ${target.id} selesai. Kas platform bertambah!`);
    } else {
      showToast(`Status ${target.id} diperbarui.`);
    }
  };

  const handleSendMessage = async (
    orderId: string,
    sender: 'pembeli' | 'mitra',
    text: string
  ) => {
    const cleanText = clampString(text, SCHEMA_LIMITS.NOTE_MAX);
    if (!cleanText) return;

    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender,
      text: cleanText,
      timeStr: formatTimeShort(Date.now()),
    };

    const nextMessages = [...target.messages.slice(-48), newMsg];

    if (isCloudMode && user && target.status !== 'selesai' && target.status !== 'dibatalkan') {
      const docId = sanitizeId(orderId, 'ORD-0001');
      const ref = doc(db, 'users', user.uid, 'orders', docId);
      try {
        await updateDoc(ref, {
          messages: nextMessages,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/orders/${docId}`);
      }
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, messages: nextMessages } : o))
      );
    }

    // Friendly local auto-reply when buyer chats on an active order
    if (sender === 'pembeli' && target.status !== 'selesai' && target.status !== 'dibatalkan') {
      window.setTimeout(() => {
        const replyMsg: ChatMessage = {
          id: `msg-rep-${Date.now()}`,
          sender: 'mitra',
          text: 'Baik Bu/Pak, pesan dicatat ya. Sebentar lagi gerobak merapat ke pagar.',
          timeStr: formatTimeShort(Date.now()),
        };

        if (isCloudMode && user) {
          const docId = sanitizeId(orderId, 'ORD-0001');
          const ref = doc(db, 'users', user.uid, 'orders', docId);
          void updateDoc(ref, {
            messages: [...nextMessages.slice(-48), replyMsg],
            updatedAt: serverTimestamp(),
          });
        } else {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, messages: [...o.messages.slice(-48), replyMsg] }
                : o
            )
          );
        }
      }, 900);
    }
  };

  const handleToggleVendorOnline = (vendorId: string) => {
    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, isOnline: !v.isOnline } : v))
    );
  };

  const handleAdjustStock = (vendorId: string, productId: string, delta: number) => {
    setVendors((prev) =>
      prev.map((v) => {
        if (v.id !== vendorId) return v;
        const curr = v.stockByProductId[productId] ?? 0;
        return {
          ...v,
          stockByProductId: {
            ...v.stockByProductId,
            [productId]: Math.max(0, curr + delta),
          },
        };
      })
    );
  };

  const handleSetStockEmpty = (vendorId: string, productId: string) => {
    setVendors((prev) =>
      prev.map((v) =>
        v.id === vendorId
          ? { ...v, stockByProductId: { ...v.stockByProductId, [productId]: 0 } }
          : v
      )
    );
  };

  const handleSimulateIncomingOrder = async (vendorId: string) => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    const sampleAddress =
      NEIGHBORHOOD_STREETS[Math.floor(Math.random() * NEIGHBORHOOD_STREETS.length)];
    const code = `ORD-${Math.floor(4000 + Math.random() * 5900)}`;
    const firstProd = products[0] ?? INITIAL_PRODUCTS[0];
    const secondProd = products[4] ?? products[1] ?? firstProd;
    const subtotal = firstProd.price * 2 + (secondProd ? secondProd.price : 0);
    const total = subtotal + vendor.deliveryFee + platformConfig.buyerServiceFee;

    const simItems = [
      {
        productId: firstProd.id,
        name: firstProd.name,
        unit: firstProd.unit,
        price: firstProd.price,
        quantity: 2,
      },
      ...(secondProd && secondProd.id !== firstProd.id
        ? [
            {
              productId: secondProd.id,
              name: secondProd.name,
              unit: secondProd.unit,
              price: secondProd.price,
              quantity: 1,
            },
          ]
        : []),
    ];

    const simOrder: Order = {
      id: code,
      type: 'belanja',
      customerName: 'Ibu Sari (Warga)',
      address: sampleAddress,
      vendorId: vendor.id,
      vendorName: vendor.name,
      items: simItems,
      subtotal,
      deliveryFee: vendor.deliveryFee,
      platformFee: platformConfig.buyerServiceFee,
      mitraCommission: platformConfig.mitraCommissionPerOrder,
      total,
      paymentMethod: 'COD',
      note: 'Tolong klakson pelan di depan pagar ya.',
      status: 'menunggu',
      createdAt: Date.now(),
      etaMinutes: 4,
      distanceMeters: 310,
      messages: [],
    };

    await createOrderRecord(simOrder);
    showToast(`Order baru ${code} masuk ke ${vendor.name}.`);
  };

  const handleAddProduct = (payload: {
    name: string;
    category: Product['category'];
    unit: string;
    price: number;
    description: string;
    image?: string;
    initialStock: number;
  }) => {
    const cleanName = clampString(payload.name, SCHEMA_LIMITS.ITEM_NAME_MAX);
    const cleanUnit = clampString(payload.unit, SCHEMA_LIMITS.UNIT_MAX) || 'ikat';
    if (!cleanName) return;

    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24);
    const id = sanitizeId(`prd-${slug || 'item'}-${Date.now().toString().slice(-4)}`, `prd-${Date.now()}`);
    const cleanPrice = clampNumber(payload.price, 0, 100_000_000);
    const cleanStock = clampNumber(payload.initialStock, 0, 500);

    const newProduct: Product = {
      id,
      name: cleanName,
      category: payload.category,
      unit: cleanUnit,
      price: cleanPrice,
      description:
        clampString(payload.description, 160) || 'Produk segar pilihan gerobak hari ini.',
      image: payload.image || undefined,
    };

    setProducts((prev) => [newProduct, ...prev]);
    setVendors((prev) =>
      prev.map((v) => ({
        ...v,
        stockByProductId: {
          ...v.stockByProductId,
          [id]: cleanStock,
        },
      }))
    );
    showToast(`Produk "${cleanName}" ditambahkan ke katalog semua gerobak.`);
  };

  const handleUpdateProduct = (
    productId: string,
    payload: {
      name: string;
      category: Product['category'];
      unit: string;
      price: number;
      description: string;
      image?: string;
    }
  ) => {
    const cleanName = clampString(payload.name, SCHEMA_LIMITS.ITEM_NAME_MAX);
    const cleanUnit = clampString(payload.unit, SCHEMA_LIMITS.UNIT_MAX) || 'ikat';
    if (!cleanName) return;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              name: cleanName,
              category: payload.category,
              unit: cleanUnit,
              price: clampNumber(payload.price, 0, 100_000_000),
              description:
                clampString(payload.description, 160) ||
                'Produk segar pilihan gerobak hari ini.',
              image: payload.image || undefined,
            }
          : p
      )
    );
    showToast(`Produk "${cleanName}" diperbarui.`);
  };

  const handleDeleteProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    if (target) {
      showToast(`Produk "${target.name}" dihapus dari katalog.`);
    }
  };

  const handleResetDefaultProducts = () => {
    setProducts(INITIAL_PRODUCTS);
    setVendors((prev) =>
      prev.map((v) => {
        const nextStock = { ...v.stockByProductId };
        for (const p of INITIAL_PRODUCTS) {
          if (typeof nextStock[p.id] !== 'number') {
            nextStock[p.id] = 10;
          }
        }
        return { ...v, stockByProductId: nextStock };
      })
    );
    showToast('Katalog produk dikembalikan ke daftar bawaan.');
  };

  const handleAddVendor = (payload: {
    name: string;
    vehicle: string;
    whatsapp: string;
    deliveryFee: number;
    streetNow: string;
  }) => {
    const cleanName = clampString(payload.name, SCHEMA_LIMITS.NAME_MAX);
    if (!cleanName) return;

    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20);
    const id = sanitizeId(`vnd-${slug || 'mitra'}-${Date.now().toString().slice(-3)}`, `vnd-${Date.now()}`);

    const defaultStock: Record<string, number> = {};
    for (const p of products) {
      defaultStock[p.id] = 10;
    }

    const cleanWa = payload.whatsapp.replace(/[^0-9]/g, '');
    const normalizedWa = cleanWa.startsWith('0') ? `62${cleanWa.slice(1)}` : cleanWa;

    const newVendor: Vendor = {
      id,
      name: cleanName,
      vehicle: clampString(payload.vehicle, 60) || 'Motor Sayur Keliling',
      whatsapp: normalizedWa || undefined,
      rating: 4.9,
      completedTrips: 0,
      deliveryFee: clampNumber(payload.deliveryFee, 0, 100000),
      isOnline: true,
      isPriorityPartner: false,
      streetNow: clampString(payload.streetNow, 80) || 'Jl. Melati Tengah',
      position: { x: 42, y: 48 },
      routeWaypoints: [
        { x: 34, y: 38 },
        { x: 58, y: 38 },
        { x: 58, y: 64 },
        { x: 34, y: 64 },
      ],
      waypointIndex: 1,
      stockByProductId: defaultStock,
    };

    setVendors((prev) => [...prev, newVendor]);
    showToast(`Mitra "${cleanName}" ditambahkan ke radar komplek.`);
  };

  const handleUpdateVendor = (
    vendorId: string,
    payload: {
      name: string;
      vehicle: string;
      whatsapp: string;
      deliveryFee: number;
      streetNow: string;
    }
  ) => {
    const cleanName = clampString(payload.name, SCHEMA_LIMITS.NAME_MAX);
    if (!cleanName) return;

    const cleanWa = payload.whatsapp.replace(/[^0-9]/g, '');
    const normalizedWa = cleanWa.startsWith('0') ? `62${cleanWa.slice(1)}` : cleanWa;

    setVendors((prev) =>
      prev.map((v) =>
        v.id === vendorId
          ? {
              ...v,
              name: cleanName,
              vehicle: clampString(payload.vehicle, 60) || v.vehicle,
              whatsapp: normalizedWa || undefined,
              deliveryFee: clampNumber(payload.deliveryFee, 0, 100000),
              streetNow: clampString(payload.streetNow, 80) || v.streetNow,
            }
          : v
      )
    );
    showToast(`Data gerobak "${cleanName}" diperbarui.`);
  };

  const handleDeleteVendor = (vendorId: string) => {
    if (vendors.length <= 1) {
      showToast('Minimal harus ada 1 gerobak mitra aktif.');
      return;
    }
    const target = vendors.find((v) => v.id === vendorId);
    const remaining = vendors.filter((v) => v.id !== vendorId);
    setVendors(remaining);
    if (selectedVendorId === vendorId && remaining[0]) {
      setSelectedVendorId(remaining[0].id);
    }
    if (target) {
      showToast(`Mitra "${target.name}" dihapus.`);
    }
  };

  const handleSaveOwnerPin = (pin: string) => {
    const clean = pin.replace(/[^0-9]/g, '').slice(0, 6);
    if (clean && clean.length < 4) {
      showToast('Gunakan minimal 4 digit angka untuk PIN Cuan Owner.');
      return;
    }
    setOwnerPin(clean);
    try {
      localStorage.setItem(STORAGE_KEYS.ownerPin, JSON.stringify(clean || 'OFF'));
    } catch {
      // Ignore storage error
    }
    setOwnerUnlocked(true);
    showToast(
      clean
        ? `PIN Tab Cuan Owner diperbarui (${clean}).`
        : 'PIN Tab Cuan Owner dinonaktifkan.'
    );
  };

  const handleLockOwner = () => {
    if (!ownerPin) return;
    setOwnerUnlocked(false);
    showToast('Tab Cuan Owner dikunci kembali.');
  };

  const handleVerifyOwnerPin = (attempt: string): boolean => {
    if (!ownerPin || attempt.trim() === ownerPin) {
      setOwnerUnlocked(true);
      setBuyerOnlyMode(false);
      return true;
    }
    return false;
  };

  const handleActivatePriorityPartner = async (vendorId: string) => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor || vendor.isPriorityPartner) return;

    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, isPriorityPartner: true } : v))
    );

    await addLedgerEntry({
      id: `LED-PRI-${Date.now()}`,
      source: 'langganan_prioritas',
      label: `Langganan Mitra Prioritas (${vendor.name})`,
      detail: 'Tampil teratas di daftar pedagang & radar komplek',
      amount: platformConfig.priorityWeeklyFee,
      createdAt: Date.now(),
    });
    showToast(`${vendor.name} resmi menjadi Mitra Prioritas!`);
  };

  const handleOrderWholesaleBundle = async (vendorId: string, bundle: WholesaleBundle) => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    setVendors((prev) =>
      prev.map((v) => {
        if (v.id !== vendorId) return v;
        const nextStock = { ...v.stockByProductId };
        for (const [prodId, qty] of Object.entries(bundle.stockAdditions)) {
          nextStock[prodId] = (nextStock[prodId] ?? 0) + qty;
        }
        return { ...v, stockByProductId: nextStock };
      })
    );

    await addLedgerEntry({
      id: `LED-GRO-${Date.now()}`,
      source: 'kulakan_grosir',
      label: `Margin Kulakan Grosir (${vendor.name})`,
      detail: bundle.title,
      amount: bundle.ownerMargin,
      createdAt: Date.now(),
    });
    showToast(`Stok gerobak ${vendor.name} bertambah dari ${bundle.title}.`);
  };

  const handleSaveSupplierWhatsapp = (rawPhone: string) => {
    const clean = rawPhone.replace(/[^0-9]/g, '');
    const normalized = clean.startsWith('0') ? `62${clean.slice(1)}` : clean;
    setSupplierWhatsapp(normalized);
    showToast(
      normalized
        ? 'Nomor WA Pusat Kulakan B2B disimpan.'
        : 'Nomor WA Pusat Kulakan dikosongkan.'
    );
  };

  const handleAddWholesaleBundle = (payload: {
    title: string;
    description: string;
    wholesalePrice: number;
    ownerMargin: number;
    stockAdditions: Record<string, number>;
  }) => {
    const cleanTitle = clampString(payload.title, 80);
    if (!cleanTitle) return;

    const cleanAdditions: Record<string, number> = {};
    for (const [prodId, qty] of Object.entries(payload.stockAdditions)) {
      const safeQty = clampNumber(qty, 0, 1000);
      if (safeQty > 0) cleanAdditions[prodId] = safeQty;
    }

    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20);
    const id = sanitizeId(`bnd-${slug || 'paket'}-${Date.now().toString().slice(-4)}`, `bnd-${Date.now()}`);

    const autoDesc = Object.entries(cleanAdditions)
      .map(([prodId, qty]) => {
        const prod = products.find((p) => p.id === prodId);
        return prod ? `${prod.name} ${qty} ${prod.unit}` : null;
      })
      .filter(Boolean)
      .join(', ');

    const newBundle: WholesaleBundle = {
      id,
      title: cleanTitle,
      description:
        clampString(payload.description, 180) ||
        autoDesc ||
        'Paket kulakan stok harian gerobak mitra.',
      wholesalePrice: clampNumber(payload.wholesalePrice, 0, 100_000_000),
      ownerMargin: clampNumber(payload.ownerMargin, 0, 100_000_000),
      stockAdditions: cleanAdditions,
    };

    setWholesaleBundles((prev) => [newBundle, ...prev]);
    showToast(`Paket kulakan "${cleanTitle}" ditambahkan.`);
  };

  const handleUpdateWholesaleBundle = (
    bundleId: string,
    payload: {
      title: string;
      description: string;
      wholesalePrice: number;
      ownerMargin: number;
      stockAdditions: Record<string, number>;
    }
  ) => {
    const cleanTitle = clampString(payload.title, 80);
    if (!cleanTitle) return;

    const cleanAdditions: Record<string, number> = {};
    for (const [prodId, qty] of Object.entries(payload.stockAdditions)) {
      const safeQty = clampNumber(qty, 0, 1000);
      if (safeQty > 0) cleanAdditions[prodId] = safeQty;
    }

    const autoDesc = Object.entries(cleanAdditions)
      .map(([prodId, qty]) => {
        const prod = products.find((p) => p.id === prodId);
        return prod ? `${prod.name} ${qty} ${prod.unit}` : null;
      })
      .filter(Boolean)
      .join(', ');

    setWholesaleBundles((prev) =>
      prev.map((b) =>
        b.id === bundleId
          ? {
              ...b,
              title: cleanTitle,
              description:
                clampString(payload.description, 180) ||
                autoDesc ||
                'Paket kulakan stok harian gerobak mitra.',
              wholesalePrice: clampNumber(payload.wholesalePrice, 0, 100_000_000),
              ownerMargin: clampNumber(payload.ownerMargin, 0, 100_000_000),
              stockAdditions: cleanAdditions,
            }
          : b
      )
    );
    showToast(`Paket kulakan "${cleanTitle}" diperbarui.`);
  };

  const handleDeleteWholesaleBundle = (bundleId: string) => {
    const target = wholesaleBundles.find((b) => b.id === bundleId);
    setWholesaleBundles((prev) => prev.filter((b) => b.id !== bundleId));
    if (target) {
      showToast(`Paket kulakan "${target.title}" dihapus.`);
    }
  };

  const handleResetWholesaleBundles = () => {
    setWholesaleBundles(WHOLESALE_BUNDLES);
    showToast('Daftar paket kulakan B2B dikembalikan ke bawaan.');
  };

  const handleUpdatePlatformConfig = async (next: PlatformConfig) => {
    const cleanConfig: PlatformConfig = {
      buyerServiceFee: clampNumber(next.buyerServiceFee, 0, 1_000_000),
      mitraCommissionPerOrder: clampNumber(next.mitraCommissionPerOrder, 0, 1_000_000),
      priorityWeeklyFee: clampNumber(next.priorityWeeklyFee, 0, 10_000_000),
      umkmPromoTitle:
        clampString(next.umkmPromoTitle, SCHEMA_LIMITS.PROMO_MAX) ||
        DEFAULT_PLATFORM_CONFIG.umkmPromoTitle,
      umkmPromoWeeklyFee: clampNumber(next.umkmPromoWeeklyFee, 0, 10_000_000),
    };

    if (isCloudMode && user) {
      const ref = doc(db, 'users', user.uid, 'config', 'platform');
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            ...cleanConfig,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            ...cleanConfig,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/config/platform`);
      }
    } else {
      setPlatformConfig(cleanConfig);
    }
    showToast('Pengaturan tarif platform berhasil disimpan.');
  };

  const handleSimulateBatchCompleted = async () => {
    const svcTotal = platformConfig.buyerServiceFee * 5;
    const comTotal = platformConfig.mitraCommissionPerOrder * 5;
    const stamp = Date.now();

    await addLedgerEntry({
      id: `LED-SIM-SVC-${stamp}`,
      source: 'biaya_layanan',
      label: 'Simulasi 5 Order Selesai (Biaya Layanan)',
      detail: `5 × ${formatRupiah(platformConfig.buyerServiceFee)}`,
      amount: svcTotal,
      createdAt: stamp,
    });
    await addLedgerEntry({
      id: `LED-SIM-COM-${stamp}`,
      source: 'komisi_mitra',
      label: 'Simulasi 5 Order Selesai (Komisi Mitra)',
      detail: `5 × ${formatRupiah(platformConfig.mitraCommissionPerOrder)}`,
      amount: comTotal,
      createdAt: stamp + 1,
    });
    showToast(`Kas owner bertambah ${formatRupiah(svcTotal + comTotal)} dari 5 order.`);
  };

  const handleRecordSponsorPayment = async () => {
    await addLedgerEntry({
      id: `LED-IKL-${Date.now()}`,
      source: 'iklan_umkm',
      label: 'Pembayaran Sponsor Promo UMKM Komplek',
      detail: platformConfig.umkmPromoTitle,
      amount: platformConfig.umkmPromoWeeklyFee,
      createdAt: Date.now(),
    });
    showToast('Pemasukan sponsor UMKM dicatat ke buku kas.');
  };

  const handleReorder = (order: Order) => {
    setSelectedVendorId(order.vendorId);
    const vendor = vendors.find((v) => v.id === order.vendorId);
    const nextCart: CartItem[] = order.items
      .map((item) => {
        const stock = vendor?.stockByProductId[item.productId] ?? 0;
        const qty = Math.min(stock, item.quantity);
        return qty > 0 ? { productId: item.productId, quantity: qty } : null;
      })
      .filter((x): x is CartItem => x !== null);

    setCart(nextCart);
    showToast(`Item dari ${order.id} dimasukkan kembali ke keranjang.`);
  };

  return {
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
    setCustomerProfile,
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
  };
}
