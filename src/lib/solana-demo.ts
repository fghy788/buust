/**
 * Round 16: the Solana Pay look of the demo checkout. Nothing here touches a
 * chain. Mint addresses and signatures are fake base58 strings made from the
 * voucher id, so the same voucher always shows the same values. They are not
 * real accounts or transactions: no explorer links, no payment requests, no QR
 * that could move money.
 */
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

/** Seeded number stream (xmur3 seed + mulberry32). */
function stream(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = h << 13 | h >>> 19;
  }
  let state = h >>> 0;
  return () => {
    state = state + 0x6d2b79f5 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function base58(seed: string, length: number) {
  const next = stream(seed);
  let text = '';
  // A 32-byte key never starts with many '1's; skip it so the look stays natural.
  while (text.length < length) {
    const character = BASE58[Math.floor(next() * 58)];
    if (!text && character === '1') continue;
    text += character;
  }
  return text;
}

/** A Solana public key is 32 bytes (43–44 base58 characters). */
export const mintAddress = (ticketId: string) => base58(`mint:${ticketId}`, 44);
/** A transaction signature is 64 bytes (87–88 base58 characters). */
export const txSignature = (ticketId: string, kind: 'mint' | 'use') => base58(`tx:${kind}:${ticketId}`, 88);
/** The demo wallet that holds every voucher in this browser. */
export const demoWallet = base58('buust-demo-wallet', 44);
export const shortKey = (value: string, head = 4, tail = 4) => `${value.slice(0, head)}…${value.slice(-tail)}`;

/** Demo confirmation time, 0.4–0.6 s (looks like a Solana block, not measured). */
export function confirmSeconds(ticketId: string, kind: 'mint' | 'use' = 'mint') {
  return (4 + Math.floor(stream(`confirm:${kind}:${ticketId}`)() * 3)) / 10;
}
/** Demo slot number, shown next to the confirmation. */
export const slotNumber = (ticketId: string, kind: 'mint' | 'use' = 'mint') => 331_000_000 + Math.floor(stream(`slot:${kind}:${ticketId}`)() * 900_000);

/** A Solana base fee is 5,000 lamports per signature. */
export const NETWORK_FEE_SOL = 0.000005;
export const DEMO_NETWORK = 'Solana devnet · 데모';
export const TOKEN_STANDARD = 'Token-2022 · NonTransferable';

/** What the shop scans: the voucher's check page, never a payment request. */
export const VERIFY_ORIGIN = 'https://buust.butterpixeloven.com';
export const verifyUrl = (ticketId: string) => `${VERIFY_ORIGIN}/my/tickets/${encodeURIComponent(ticketId)}?verify=1`;

/** What a voucher was bought with, kept beside the store (which only knows the product). */
export type ChainReceipt = { nation: string; discount: number; landmarkId?: string; paid: number; base: number };
const RECEIPTS_KEY = 'buust.chain-receipts.v1';

function readAll(): Record<string, ChainReceipt> {
  if (typeof window === 'undefined') return {};
  try {
    const value = JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export function saveReceipts(entries: Record<string, ChainReceipt>) {
  try { localStorage.setItem(RECEIPTS_KEY, JSON.stringify({ ...readAll(), ...entries })); }
  catch { /* The receipt falls back to today's standing when storage is unavailable. */ }
}
export function readReceipt(ticketId: string): ChainReceipt | undefined {
  const value = readAll()[ticketId];
  if (!value || typeof value.nation !== 'string' || typeof value.discount !== 'number' || typeof value.paid !== 'number') return undefined;
  return { nation: value.nation, discount: Math.max(0, Math.min(90, Math.round(value.discount))), paid: value.paid,
    base: typeof value.base === 'number' ? value.base : value.paid, ...(typeof value.landmarkId === 'string' ? { landmarkId: value.landmarkId } : {}) };
}
