const KEY = "wbh_pending_cleanbi_intent";
const TTL_MS = 24 * 60 * 60 * 1000;

export type CleanbiIntent = {
  address: string;
  businessName?: string;
  ts: number;
};

export function savePendingCleanbiIntent(input: { address: string; businessName?: string }) {
  if (typeof window === "undefined") return;
  if (!input.address?.trim()) return;
  try {
    const payload: CleanbiIntent = {
      address: input.address.trim(),
      businessName: input.businessName?.trim() || undefined,
      ts: Date.now(),
    };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {}
}

export function loadPendingCleanbiIntent(): CleanbiIntent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CleanbiIntent;
    if (!parsed?.address || !parsed?.ts) return null;
    if (Date.now() - parsed.ts > TTL_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingCleanbiIntent() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
