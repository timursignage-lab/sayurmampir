import React from 'react';
import { Home, Navigation } from 'lucide-react';
import { MapPoint, Vendor } from '../types';
import { calcDistanceMeters, calcEtaMinutes, formatRupiah } from '../utils/formatters';

interface NeighborhoodRadarMapProps {
  vendors: Vendor[];
  selectedVendorId: string;
  homePoint: MapPoint;
  customerAddress: string;
  onSelectVendor: (vendorId: string) => void;
}

export const NeighborhoodRadarMap: React.FC<NeighborhoodRadarMapProps> = ({
  vendors,
  selectedVendorId,
  homePoint,
  customerAddress,
  onSelectVendor,
}) => {
  const selectedVendor = vendors.find((v) => v.id === selectedVendorId) ?? vendors[0];
  const distMeters = selectedVendor
    ? calcDistanceMeters(selectedVendor.position, homePoint)
    : 0;
  const etaMins = calcEtaMinutes(distMeters);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
            Radar Abang Sayur · {customerAddress}
          </span>
        </div>
        {selectedVendor && (
          <span className="font-mono-num text-xs font-semibold text-emerald-800">
            {selectedVendor.isOnline
              ? `ETA ${etaMins} mnt · ${distMeters} m`
              : 'Sedang Tutup'}
          </span>
        )}
      </div>

      {/* Neighborhood Radar Canvas */}
      <div className="relative w-full h-56 sm:h-64 bg-[#EFF5EF] select-none overflow-hidden">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="w-full h-full"
          aria-label="Peta radar gerobak sayur keliling di komplek"
        >
          <rect x="6" y="8" width="22" height="22" rx="3" fill="#E3ECE3" />
          <rect x="34" y="8" width="24" height="22" rx="3" fill="#E3ECE3" />
          <rect x="64" y="8" width="30" height="22" rx="3" fill="#E3ECE3" />

          <rect x="6" y="40" width="22" height="22" rx="3" fill="#E3ECE3" />
          <rect x="34" y="40" width="24" height="22" rx="3" fill="#D9E6DA" />
          <rect x="64" y="40" width="30" height="22" rx="3" fill="#E3ECE3" />

          <rect x="6" y="72" width="22" height="20" rx="3" fill="#E3ECE3" />
          <rect x="34" y="72" width="24" height="20" rx="3" fill="#E3ECE3" />
          <rect x="64" y="72" width="30" height="20" rx="3" fill="#E3ECE3" />

          <line x1="0" y1="35" x2="100" y2="35" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="0" y1="67" x2="100" y2="67" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="31" y1="0" x2="31" y2="100" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="61" y1="0" x2="61" y2="100" stroke="#FFFFFF" strokeWidth="3.5" />

          {selectedVendor && selectedVendor.isOnline && (
            <line
              x1={selectedVendor.position.x}
              y1={selectedVendor.position.y}
              x2={homePoint.x}
              y2={homePoint.y}
              stroke="#166534"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
              opacity="0.7"
            />
          )}

          <circle
            cx={homePoint.x}
            cy={homePoint.y}
            r="22"
            fill="none"
            stroke="#15803D"
            strokeWidth="0.5"
            strokeDasharray="1.8 1.8"
            opacity="0.45"
          />
        </svg>

        <span className="absolute top-[31%] left-3 text-[10px] font-medium text-slate-500 pointer-events-none">
          Jl. Anggrek
        </span>
        <span className="absolute top-[63%] left-3 text-[10px] font-medium text-slate-500 pointer-events-none">
          Jl. Melati
        </span>
        <span className="absolute bottom-2 right-3 text-[10px] font-medium text-slate-500 pointer-events-none">
          Jl. Kenanga
        </span>

        {/* Customer Home Pin */}
        <div
          style={{ left: `${homePoint.x}%`, top: `${homePoint.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-10"
        >
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md border-2 border-white">
            <Home className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="mt-0.5 px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-semibold text-white whitespace-nowrap">
            Pagar Rumah
          </span>
        </div>

        {/* Moving Vendor Pins */}
        {vendors.map((vendor) => {
          const isSelected = vendor.id === selectedVendorId;
          return (
            <button
              key={vendor.id}
              type="button"
              onClick={() => onSelectVendor(vendor.id)}
              style={{
                left: `${vendor.position.x}%`,
                top: `${vendor.position.y}%`,
                transition: 'left 2.2s linear, top 2.2s linear',
              }}
              aria-label={`Pilih ${vendor.name}`}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20 cursor-pointer group focus:outline-none"
            >
              <div
                className={`min-h-[34px] px-2.5 rounded-xl flex items-center gap-1.5 shadow-md border text-[11px] font-bold whitespace-nowrap transition-transform group-hover:scale-105 ${
                  !vendor.isOnline
                    ? 'bg-slate-200 text-slate-600 border-slate-300'
                    : isSelected
                      ? 'bg-emerald-800 text-white border-white ring-2 ring-emerald-800/30'
                      : 'bg-white text-slate-900 border-slate-200'
                }`}
              >
                <span>{vendor.name.replace('Gerobak ', '').replace('Sayur Motor ', '').replace('Bakul Segar ', '')}</span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedVendor && (
        <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-950">{selectedVendor.name}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{selectedVendor.vehicle}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Di {selectedVendor.streetNow}</span>
          </div>
          <span className="font-mono-num font-semibold text-emerald-800">
            {selectedVendor.deliveryFee === 0
              ? 'Gratis Ongkir'
              : `Ongkir ${formatRupiah(selectedVendor.deliveryFee)}`}
          </span>
        </div>
      )}
    </div>
  );
};
