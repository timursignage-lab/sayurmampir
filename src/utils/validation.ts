export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  INVOICE_MIN: 4,
  INVOICE_MAX: 24,
  INVOICE_REGEX: /^[A-Z0-9\-]+$/,
  NAME_MAX: 80,
  ITEM_NAME_MAX: 60,
  UNIT_MAX: 24,
  ADDRESS_MAX: 160,
  NOTE_MAX: 240,
  PROMO_MAX: 100,
  LEDGER_LABEL_MAX: 100,
  LEDGER_DETAIL_MAX: 160,
  ITEMS_MAX: 30,
  MESSAGES_MAX: 50,
} as const;

export function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, SCHEMA_LIMITS.ID_MAX);
  return cleaned.length > 0 && SCHEMA_LIMITS.ID_REGEX.test(cleaned) ? cleaned : fallback;
}

export function clampString(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function sanitizeInvoiceCode(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, SCHEMA_LIMITS.INVOICE_MAX);
  if (upper.length >= SCHEMA_LIMITS.INVOICE_MIN && SCHEMA_LIMITS.INVOICE_REGEX.test(upper)) {
    return upper;
  }
  return `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
