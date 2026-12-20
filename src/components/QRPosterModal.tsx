import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, Printer, QrCode, X } from 'lucide-react';
import { Vendor } from '../types';

type PosterPlacement = 'gerobak' | 'pos_satpam' | 'nota_plastik';

interface QRPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendors: Vendor[];
  initialVendorId?: string;
  defaultRefCode?: string;
  onNotify?: (message: string) => void;
}

const PLACEMENT_COPY: Record<
  PosterPlacement,
  {
    label: string;
    kicker: string;
    headline: string;
    subline: string;
  }
> = {
  gerobak: {
    label: 'Tempel di Gerobak Sayur',
    kicker: 'Layanan Sayur Keliling Komplek',
    headline: 'Takut Kehabisan atau Keburu Lewat? Panggil Mampir dari HP!',
    subline:
      'Scan QR ini untuk melihat stok gerobak hari ini, pesan sayur segar, atau panggil gerobak belok ke depan pagar.',
  },
  pos_satpam: {
    label: 'Pos Satpam / Papan Pengumuman RT',
    kicker: 'Info Warga Komplek',
    headline: 'Belanja Sayur Keliling Ala Ojol, Langsung ke Depan Pagar',
    subline:
      'Tidak perlu install dari Play Store. Cukup scan QR, pilih abang sayur terdekat, dan bayar COD saat sampai.',
  },
  nota_plastik: {
    label: 'Selipan Kantong Belanja',
    kicker: 'Terima Kasih Sudah Belanja',
    headline: 'Besok Mau Sayur Segar? Tinggal Panggil Mampir!',
    subline:
      'Scan QR untuk simpan aplikasi di layar HP dan bagikan ke tetangga sebelah.',
  },
};

export const QRPosterModal: React.FC<QRPosterModalProps> = ({
  isOpen,
  onClose,
  vendors,
  initialVendorId,
  defaultRefCode = 'TETANGGA5',
  onNotify,
}) => {
  const [targetVendorId, setTargetVendorId] = useState<string>(initialVendorId || 'all');
  const [placement, setPlacement] = useState<PosterPlacement>('gerobak');
  const [areaName, setAreaName] = useState<string>(() => {
    try {
      return localStorage.getItem('sm_area_name_v1') || 'Komplek Griya Asri · RW 04';
    } catch {
      return 'Komplek Griya Asri · RW 04';
    }
  });
  const [promoCode, setPromoCode] = useState<string>(defaultRefCode);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('sm_area_name_v1', areaName);
    } catch {
      // Ignore storage errors
    }
  }, [areaName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && initialVendorId) {
      setTargetVendorId(initialVendorId);
    }
  }, [isOpen, initialVendorId]);

  const selectedVendor = useMemo(
    () => vendors.find((v) => v.id === targetVendorId) ?? null,
    [vendors, targetVendorId]
  );

  const targetUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://sayurmampir.app/';
    const params = new URLSearchParams();
    params.set('view', 'pembeli');
    if (selectedVendor) {
      params.set('mitra', selectedVendor.id);
    }
    const cleanPromo = promoCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    if (cleanPromo.length >= 4) {
      params.set('ref', cleanPromo);
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [selectedVendor, promoCode]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 560,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#064E3B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, targetUrl]);

  if (!isOpen) return null;

  const copy = PLACEMENT_COPY[placement];
  const cleanPromo = promoCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      onNotify?.('Link QR Code berhasil disalin.');
    } catch {
      onNotify?.('Salin link secara manual dari kotak pratinjau.');
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-poster');
    const cleanup = () => {
      document.body.classList.remove('printing-poster');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Fallback cleanup in case afterprint does not fire in embedded iframes
    window.setTimeout(cleanup, 1500);
  };

  const handleDownloadPng = async () => {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const W = 1240;
      const H = 1754;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White A4 sheet
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Outer frame border
      ctx.strokeStyle = '#065F46';
      ctx.lineWidth = 10;
      ctx.strokeRect(48, 48, W - 96, H - 96);

      // Top emerald banner
      ctx.fillStyle = '#065F46';
      ctx.fillRect(48, 48, W - 96, 280);

      // Draw brand mascot logo inside white circle badge on banner
      try {
        const logoImg = new Image();
        logoImg.src = './logo-sayurmampir.png';
        await new Promise<void>((resolve, reject) => {
          logoImg.onload = () => resolve();
          logoImg.onerror = () => reject(new Error('logo load failed'));
        });
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(210, 188, 92, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.drawImage(logoImg, 130, 108, 160, 160);
      } catch {
        // Skip logo gracefully if unavailable
      }

      ctx.fillStyle = '#A7F3D0';
      ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(copy.kicker, W / 2 + 65, 134);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 66px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('SayurMampir', W / 2 + 65, 214);

      ctx.fillStyle = '#ECFDF5';
      ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
      ctx.fillText(areaName.trim() || 'Sayur Keliling Ala Ojol', W / 2 + 65, 272);

      // Headline wrapped
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
      const words = copy.headline.split(' ');
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > W - 200) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      let y = 400;
      for (const line of lines.slice(0, 3)) {
        ctx.fillText(line, W / 2, y);
        y += 60;
      }

      // Vendor line if selected
      if (selectedVendor) {
        ctx.fillStyle = '#065F46';
        ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`${selectedVendor.name} · ${selectedVendor.vehicle}`, W / 2, y + 26);
        y += 62;
      }

      // QR Container box
      const qrSize = 540;
      const qrBoxSize = 600;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = y + 30;

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      const qrImg = new Image();
      qrImg.src = qrDataUrl;
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('QR image load failed'));
      });
      ctx.drawImage(qrImg, (W - qrSize) / 2, qrBoxY + 30, qrSize, qrSize);

      let afterQrY = qrBoxY + qrBoxSize + 64;

      if (cleanPromo.length >= 4) {
        ctx.fillStyle = '#ECFDF5';
        ctx.fillRect(160, afterQrY - 46, W - 320, 88);
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 3;
        ctx.strokeRect(160, afterQrY - 46, W - 320, 88);

        ctx.fillStyle = '#065F46';
        ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(
          `Pakai Kode: ${cleanPromo} · Hemat Rp 5.000 Belanja Pertama`,
          W / 2,
          afterQrY + 10
        );
        afterQrY += 92;
      }

      // 3 Steps
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Cara Pakai Super Mudah:', W / 2, afterQrY + 24);

      ctx.textAlign = 'left';
      ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#334155';
      const steps = [
        '1. Arahkan kamera HP atau Google Lens ke QR Code di atas.',
        '2. Pilih sayur segar atau klik "Panggil Mampir" ke depan pagar.',
        '3. Bayar COD saat gerobak tiba atau lewat QRIS.',
      ];
      let stepY = afterQrY + 84;
      for (const s of steps) {
        ctx.fillText(s, 140, stepY);
        stepY += 52;
      }

      // Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = '500 22px "JetBrains Mono", monospace';
      ctx.fillText(targetUrl, W / 2, H - 94);

      const link = document.createElement('a');
      const slug = selectedVendor ? selectedVendor.id : 'komplek';
      link.download = `poster-qr-sayurmampir-${slug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onNotify?.('Poster QR PNG siap cetak berhasil diunduh.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-poster-title"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="qr-poster-title"
                className="font-display text-lg font-bold text-slate-950"
              >
                Generator Poster QR Siap Cetak
              </h2>
              <p className="text-xs text-slate-500">
                Tempel di gerobak sayur, pos satpam, atau selipan kantong belanja.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup generator poster QR"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6 bg-[#F7F8F6]">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4 print:hidden">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
              <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                <span>Target QR Code</span>
                <select
                  value={targetVendorId}
                  onChange={(e) => setTargetVendorId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-950"
                >
                  <option value="all">Semua Gerobak Komplek (Umum)</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      Lapak {v.name} ({v.vehicle})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                <span>Lokasi Penempelan</span>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as PosterPlacement)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-950"
                >
                  {(Object.keys(PLACEMENT_COPY) as PosterPlacement[]).map((key) => (
                    <option key={key} value={key}>
                      {PLACEMENT_COPY[key].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                <span>Nama Komplek / Wilayah</span>
                <input
                  type="text"
                  maxLength={60}
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  placeholder="Contoh: Komplek Griya Asri · RW 04"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-950"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                <span>Kode Promo / Referral di Poster (Opsional)</span>
                <input
                  type="text"
                  maxLength={20}
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="TETANGGA5"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono-num text-sm text-slate-950 uppercase"
                />
              </label>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Tautan Tujuan QR:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={targetUrl}
                    aria-label="Tautan QR Code"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono-num text-xs text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!qrDataUrl || downloading}
                onClick={() => void handleDownloadPng()}
                className="min-h-[48px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{downloading ? 'Membuat PNG...' : 'Unduh Poster PNG'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[48px] px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cetak / PDF</span>
              </button>
            </div>
          </div>

          {/* Printable Poster Sheet */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="print-poster-sheet w-full max-w-md rounded-2xl bg-white border-2 border-emerald-800 overflow-hidden shadow-sm">
              <div className="bg-emerald-800 text-white px-6 py-5 flex items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white p-1.5 shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src="./logo-sayurmampir.png"
                    alt="Logo SayurMampir"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-left space-y-0.5">
                  <p className="text-xs font-semibold text-emerald-200">{copy.kicker}</p>
                  <h3 className="font-display text-2xl font-extrabold tracking-tight">
                    SayurMampir
                  </h3>
                  <p className="text-xs text-emerald-50">
                    {areaName.trim() || 'Sayur Keliling Ala Ojol'}
                  </p>
                </div>
              </div>

              <div className="p-6 text-center space-y-5">
                <div className="space-y-2">
                  <h4 className="font-display text-lg font-extrabold text-slate-950 leading-snug">
                    {copy.headline}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{copy.subline}</p>
                  {selectedVendor && (
                    <p className="text-sm font-bold text-emerald-800 pt-1">
                      {selectedVendor.name} · {selectedVendor.vehicle}
                    </p>
                  )}
                </div>

                <div className="mx-auto w-52 h-52 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code SayurMampir ${selectedVendor?.name || 'Komplek'}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Membuat QR...</span>
                  )}
                </div>

                {cleanPromo.length >= 4 && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5">
                    <p className="text-xs font-bold text-emerald-900">
                      Pakai Kode{' '}
                      <span className="font-mono-num underline">{cleanPromo}</span> · Hemat Rp
                      5.000 belanja pertama
                    </p>
                  </div>
                )}

                <div className="text-left border-t border-slate-100 pt-4 space-y-1.5 text-xs text-slate-700">
                  <p className="font-bold text-slate-950">Cara Belanja Tanpa Ribet:</p>
                  <p>1. Scan QR Code dengan kamera HP atau Google Lens.</p>
                  <p>2. Pilih sayur segar atau klik Panggil Mampir ke depan pagar.</p>
                  <p>3. Bayar COD saat gerobak tiba atau lewat QRIS.</p>
                </div>

                <p className="text-[11px] font-mono-num text-slate-400 break-all pt-1 border-t border-slate-100">
                  {targetUrl}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
