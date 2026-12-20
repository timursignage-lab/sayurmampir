import React, { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Store, Trash2, X } from 'lucide-react';
import { Vendor } from '../types';
import { formatRupiah } from '../utils/formatters';

interface VendorManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendors: Vendor[];
  onAddVendor: (payload: {
    name: string;
    vehicle: string;
    whatsapp: string;
    deliveryFee: number;
    streetNow: string;
  }) => void;
  onUpdateVendor: (
    vendorId: string,
    payload: {
      name: string;
      vehicle: string;
      whatsapp: string;
      deliveryFee: number;
      streetNow: string;
    }
  ) => void;
  onDeleteVendor: (vendorId: string) => void;
}

export const VendorManagerModal: React.FC<VendorManagerModalProps> = ({
  isOpen,
  onClose,
  vendors,
  onAddVendor,
  onUpdateVendor,
  onDeleteVendor,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('Motor Box Sayur');
  const [whatsapp, setWhatsapp] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [streetNow, setStreetNow] = useState('Jl. Melati Tengah');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setVehicle('Motor Box Sayur');
    setWhatsapp('');
    setDeliveryFee('0');
    setStreetNow('Jl. Melati Tengah');
  };

  const handleStartEdit = (v: Vendor) => {
    setEditingId(v.id);
    setName(v.name);
    setVehicle(v.vehicle);
    setWhatsapp(v.whatsapp || '');
    setDeliveryFee(String(v.deliveryFee));
    setStreetNow(v.streetNow);
    setConfirmDeleteId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name,
      vehicle,
      whatsapp,
      deliveryFee: Math.max(0, Number(deliveryFee) || 0),
      streetNow,
    };

    if (editingId) {
      onUpdateVendor(editingId, payload);
    } else {
      onAddVendor(payload);
    }
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vendor-modal-title"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="vendor-modal-title"
                className="font-display text-lg font-bold text-slate-950"
              >
                Kelola Mitra Gerobak & WhatsApp
              </h2>
              <p className="text-xs text-slate-500">
                Daftarkan abang sayur asli komplek Anda beserta nomor WhatsApp untuk terima order.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kelola mitra gerobak"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6 bg-[#F7F8F6] max-h-[82vh] overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-bold text-slate-950">
                {editingId ? 'Edit Data Gerobak' : 'Tambah Gerobak Mitra'}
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
              <span>Nama Lapak / Abang Sayur *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Gerobak Mang Asep"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
              />
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Jenis Kendaraan / Gerobak</span>
              <input
                type="text"
                maxLength={60}
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                placeholder="Contoh: Motor Box Sayur"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
              />
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Nomor WhatsApp Mitra (untuk terima order)</span>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Ongkir Gerobak (Rp)</span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Area / Jalan Rute</span>
                <input
                  type="text"
                  maxLength={80}
                  value={streetNow}
                  onChange={(e) => setStreetNow(e.target.value)}
                  placeholder="Blok A - C"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 cursor-pointer"
            >
              {editingId ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Perubahan Mitra</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambahkan Mitra Baru</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {vendors.map((v) => {
                const isEditing = editingId === v.id;
                const isConfirming = confirmDeleteId === v.id;
                return (
                  <div
                    key={v.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isEditing ? 'bg-emerald-50/60' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-semibold text-sm text-slate-950">{v.name}</h4>
                      <p className="text-xs text-slate-600">
                        {v.vehicle} · Rute: {v.streetNow}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-num">
                        Ongkir: {v.deliveryFee === 0 ? 'Gratis' : formatRupiah(v.deliveryFee)} · WA:{' '}
                        {v.whatsapp || 'Belum diisi'}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteVendor(v.id);
                              if (editingId === v.id) resetForm();
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-3 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 cursor-pointer"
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
                            onClick={() => handleStartEdit(v)}
                            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-emerald-800 hover:text-emerald-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={vendors.length <= 1}
                            onClick={() => setConfirmDeleteId(v.id)}
                            aria-label={`Hapus ${v.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
