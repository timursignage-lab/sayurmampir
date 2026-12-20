import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  MessageSquare,
  RotateCcw,
  Send,
  ShoppingBasket,
  Store,
  Truck,
} from 'lucide-react';
import { Order, OrderStatus, Vendor } from '../types';
import { formatDateTimeShort, formatRupiah, getStatusLabel } from '../utils/formatters';

interface PesananViewProps {
  orders: Order[];
  vendors: Vendor[];
  buyerOnlyMode?: boolean;
  onSendMessage: (orderId: string, sender: 'pembeli' | 'mitra', text: string) => void;
  onReorder: (order: Order) => void;
  onGoToShop: () => void;
  onGoToMitra: () => void;
}

const TIMELINE_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'menunggu', label: 'Menunggu' },
  { status: 'menuju', label: 'Menuju Rumah' },
  { status: 'sampai', label: 'Di Depan Pagar' },
  { status: 'selesai', label: 'Selesai' },
];

export const PesananView: React.FC<PesananViewProps> = ({
  orders,
  vendors,
  buyerOnlyMode = false,
  onSendMessage,
  onReorder,
  onGoToShop,
  onGoToMitra,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [chatText, setChatText] = useState('');

  const activeOrder = useMemo(() => {
    if (orders.length === 0) return null;
    return orders.find((o) => o.id === selectedOrderId) ?? orders[0];
  }, [orders, selectedOrderId]);

  const activeVendor = useMemo(
    () => (activeOrder ? vendors.find((v) => v.id === activeOrder.vendorId) : undefined),
    [activeOrder, vendors]
  );

  const whatsappOrderHref = useMemo(() => {
    if (!activeOrder) return '#';
    const itemLines =
      activeOrder.type === 'panggil_mampir' && activeOrder.items.length === 0
        ? '- Panggil gerobak mampir ke depan pagar (pilih sayur langsung)'
        : activeOrder.items
            .map((i) => `- ${i.quantity}x ${i.name} (${i.unit})`)
            .join('\n');

    const lines = [
      `Halo ${activeOrder.vendorName}, ada pesanan dari SayurMampir:`,
      `Kode: ${activeOrder.id}`,
      `Nama: ${activeOrder.customerName}`,
      ...(activeOrder.customerPhone ? [`WA Pembeli: ${activeOrder.customerPhone}`] : []),
      `Alamat: ${activeOrder.address}`,
      `Pesanan:\n${itemLines}`,
      activeOrder.total > 0
        ? `Total: ${formatRupiah(activeOrder.total)} (${activeOrder.paymentMethod})`
        : 'Pembayaran: Langsung di pagar (COD)',
      ...(activeOrder.note ? [`Catatan: ${activeOrder.note}`] : []),
    ];

    const phone = activeVendor?.whatsapp?.replace(/[^0-9]/g, '') || '';
    const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [activeOrder, activeVendor]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !chatText.trim()) return;
    onSendMessage(activeOrder.id, 'pembeli', chatText);
    setChatText('');
  };

  if (orders.length === 0) {
    return (
      <section className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
          <ShoppingBasket className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-950">
          Belum Ada Pesanan Sayur
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Pilih sayuran segar dari gerobak terdekat atau panggil abang sayur mampir ke depan pagar rumah Anda.
        </p>
        <button
          type="button"
          onClick={onGoToShop}
          className="min-h-[48px] px-5 inline-flex items-center justify-center rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
        >
          Belanja Sekarang
        </button>
      </section>
    );
  }

  const currentStepIdx = activeOrder
    ? TIMELINE_STEPS.findIndex((s) => s.status === activeOrder.status)
    : -1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
            Lacak Gerobak & Riwayat Pesanan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pantau posisi abang sayur menuju pagar rumah atau hubungi langsung via chat.
          </p>
        </div>

        {!buyerOnlyMode && (
          <button
            type="button"
            onClick={onGoToMitra}
            className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <Store className="w-4 h-4 text-emerald-800" aria-hidden="true" />
            <span>Update Status di Mode Mitra</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Order List */}
        <div className="lg:col-span-5 space-y-2.5">
          {orders.map((order) => {
            const active = activeOrder?.id === order.id;
            const statusColor =
              order.status === 'selesai'
                ? 'text-emerald-800'
                : order.status === 'dibatalkan'
                  ? 'text-rose-700'
                  : 'text-amber-800';

            return (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderId(order.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'bg-emerald-50/70 border-emerald-800 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num font-bold text-slate-900">
                    {order.id}
                  </span>
                  <span className={`font-semibold ${statusColor}`}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                <div>
                  <p className="font-semibold text-slate-950 text-sm">
                    {order.vendorName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 truncate">
                    {order.type === 'panggil_mampir'
                      ? 'Panggilan mampir ke depan pagar'
                      : `${order.items.reduce((s, i) => s + i.quantity, 0)} item · ${order.address}`}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {formatDateTimeShort(order.createdAt)}
                  </span>
                  <span className="font-mono-num font-bold text-slate-950">
                    {order.type === 'panggil_mampir' && order.total === 0
                      ? 'Bayar di Pagar'
                      : formatRupiah(order.total)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Order Detail & Live Chat */}
        {activeOrder && (
          <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-num font-bold text-slate-900">
                    {activeOrder.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeOrder.paymentMethod}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeOrder.type === 'panggil_mampir'
                      ? 'Panggil Mampir'
                      : 'Belanja Sayur'}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-950 mt-1">
                  {activeOrder.vendorName}
                </h2>
                <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
                  <span>
                    {activeOrder.customerName} · {activeOrder.address}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeOrder.status !== 'selesai' && activeOrder.status !== 'dibatalkan' && (
                  <a
                    href={whatsappOrderHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Kirim ke WA Abang Sayur</span>
                  </a>
                )}

                {activeOrder.type === 'belanja' && activeOrder.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onReorder(activeOrder)}
                    className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                    <span>Pesan Lagi</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Timeline */}
            {activeOrder.status === 'dibatalkan' ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-800">
                Pesanan dibatalkan oleh mitra pedagang. Silakan pilih gerobak lain yang sedang aktif.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                    Status Pengantaran
                  </span>
                  <span className="font-mono-num text-emerald-800 font-semibold inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeOrder.status === 'selesai'
                      ? 'Pesanan Tuntas'
                      : activeOrder.status === 'sampai'
                        ? 'Sudah di Depan Pagar'
                        : `Estimasi ${activeOrder.etaMinutes} menit (${activeOrder.distanceMeters} m)`}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {TIMELINE_STEPS.map((step, index) => {
                    const reached = currentStepIdx >= index;
                    return (
                      <div key={step.status} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full transition-colors ${
                            reached ? 'bg-emerald-800' : 'bg-slate-200'
                          }`}
                        />
                        <div className="flex items-center gap-1">
                          {reached && (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-800 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={`text-[11px] leading-tight ${
                              reached ? 'font-bold text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Order Items */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
              {activeOrder.type === 'panggil_mampir' && activeOrder.items.length === 0 ? (
                <div className="text-sm text-slate-700 space-y-1">
                  <p className="font-semibold text-slate-950">
                    Permintaan Gerobak Mampir ke Depan Pagar
                  </p>
                  <p className="text-xs text-slate-600">
                    Anda dapat memilih sayur dan lauk langsung saat gerobak berhenti di depan rumah.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/70">
                  {activeOrder.items.map((item) => (
                    <div
                      key={item.productId}
                      className="py-2 first:pt-0 flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="text-slate-800">
                        <strong className="font-mono-num">{item.quantity}×</strong>{' '}
                        {item.name} ({item.unit})
                      </span>
                      <span className="font-mono-num font-semibold text-slate-950">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeOrder.note && (
                <p className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                  Catatan: <span className="font-medium text-slate-900">{activeOrder.note}</span>
                </p>
              )}

              {activeOrder.total > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Ongkos Antar Gerobak</span>
                    <span className="font-mono-num">{formatRupiah(activeOrder.deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Biaya Layanan</span>
                    <span className="font-mono-num">{formatRupiah(activeOrder.platformFee)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-950 pt-1">
                    <span>Total Bayar</span>
                    <span className="font-mono-num">{formatRupiah(activeOrder.total)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Live Buyer <-> Mitra Chat */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <MessageSquare className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                <span>Chat Langsung dengan Abang Sayur</span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {activeOrder.messages.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    Belum ada pesan. Tulis pesan jika ingin titip bahan tambahan atau beri patokan pagar rumah.
                  </p>
                ) : (
                  activeOrder.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-xl text-xs leading-relaxed max-w-[85%] ${
                        msg.sender === 'pembeli'
                          ? 'ml-auto bg-emerald-800 text-white'
                          : 'bg-slate-100 text-slate-900'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <p
                        className={`mt-1 text-[10px] tabular-nums ${
                          msg.sender === 'pembeli' ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        {msg.sender === 'pembeli' ? 'Anda' : activeOrder.vendorName} · {msg.timeStr}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Ketik pesan ke abang sayur..."
                  aria-label="Ketik pesan ke abang sayur"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim()}
                  aria-label="Kirim pesan"
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
