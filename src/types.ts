export type TabId = 'belanja' | 'pesanan' | 'mitra' | 'owner';

export type ProductCategory = 'semua' | 'sayur' | 'lauk' | 'bumbu' | 'buah';

export type OrderType = 'belanja' | 'panggil_mampir';

export type OrderStatus =
  | 'menunggu'
  | 'menuju'
  | 'sampai'
  | 'selesai'
  | 'dibatalkan';

export type PaymentMethod = 'COD' | 'QRIS';

export interface MapPoint {
  x: number;
  y: number;
}

export interface Vendor {
  id: string;
  name: string;
  vehicle: string;
  whatsapp?: string;
  rating: number;
  completedTrips: number;
  deliveryFee: number;
  isOnline: boolean;
  isPriorityPartner: boolean;
  streetNow: string;
  position: MapPoint;
  routeWaypoints: MapPoint[];
  waypointIndex: number;
  stockByProductId: Record<string, number>;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'semua'>;
  unit: string;
  price: number;
  description: string;
  image?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
}

export interface ChatMessage {
  id: string;
  sender: 'pembeli' | 'mitra';
  text: string;
  timeStr: string;
}

export interface Order {
  id: string;
  type: OrderType;
  customerName: string;
  customerPhone?: string;
  address: string;
  vendorId: string;
  vendorName: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  mitraCommission: number;
  total: number;
  paymentMethod: PaymentMethod;
  note: string;
  referralCode?: string;
  discountAmount?: number;
  status: OrderStatus;
  createdAt: number;
  etaMinutes: number;
  distanceMeters: number;
  messages: ChatMessage[];
}

export interface ReferralState {
  myCode: string;
  invitedCount: number;
  rewardBalance: number;
  appliedCode: string;
  claimedCodes: string[];
}

export type LedgerSource =
  | 'biaya_layanan'
  | 'komisi_mitra'
  | 'langganan_prioritas'
  | 'kulakan_grosir'
  | 'iklan_umkm';

export interface OwnerLedgerEntry {
  id: string;
  source: LedgerSource;
  label: string;
  detail: string;
  amount: number;
  createdAt: number;
}

export interface PlatformConfig {
  buyerServiceFee: number;
  mitraCommissionPerOrder: number;
  priorityWeeklyFee: number;
  umkmPromoTitle: string;
  umkmPromoWeeklyFee: number;
}

export interface WholesaleBundle {
  id: string;
  title: string;
  description: string;
  wholesalePrice: number;
  ownerMargin: number;
  stockAdditions: Record<string, number>;
}
