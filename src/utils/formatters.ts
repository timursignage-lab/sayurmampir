import { MapPoint, OrderStatus } from '../types';

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatTimeShort(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatDateTimeShort(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function calcDistanceMeters(a: MapPoint, b: MapPoint): number {
  const units = Math.hypot(a.x - b.x, a.y - b.y);
  return Math.max(40, Math.round(units * 22));
}

export function calcEtaMinutes(distanceMeters: number): number {
  return Math.max(2, Math.ceil(distanceMeters / 150));
}

export function getStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'menunggu':
      return 'Menunggu Konfirmasi';
    case 'menuju':
      return 'Gerobak Menuju Rumah';
    case 'sampai':
      return 'Sudah di Depan Pagar';
    case 'selesai':
      return 'Selesai';
    case 'dibatalkan':
      return 'Dibatalkan';
  }
}
