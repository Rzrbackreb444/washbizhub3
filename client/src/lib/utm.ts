// UTM/funnel attribution helper. Reads ad-traffic params from the URL on
// first visit, persists to sessionStorage so they survive a multi-step
// funnel (landing → read → checkout 10 min later), and exposes a single
// `readUtmAttribution()` for any checkout-creation API call.
//
// Why sessionStorage (not localStorage):
// - Attribution is per-visit. A user who returns next week via a different
//   referrer should NOT be attributed to the original ad.
// - sessionStorage clears on tab close, which matches "this visit".

const STORAGE_KEY = "wbh.utm.v1";

export interface UtmAttribution {
  funnel: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  capturedAt: string;
}

const EMPTY: UtmAttribution = {
  funnel: "",
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
  utm_term: "",
  utm_content: "",
  capturedAt: "",
};

function clean(v: string | null | undefined): string {
  return (v || "").trim().slice(0, 200);
}

function readFromUrl(): Partial<UtmAttribution> | null {
  if (typeof window === "undefined") return null;
  const p = new URLSearchParams(window.location.search);
  const fields = {
    funnel: clean(p.get("funnel")),
    utm_source: clean(p.get("utm_source") || p.get("source")),
    utm_medium: clean(p.get("utm_medium") || p.get("medium")),
    utm_campaign: clean(p.get("utm_campaign") || p.get("campaign")),
    utm_term: clean(p.get("utm_term")),
    utm_content: clean(p.get("utm_content")),
  };
  // Only return if at least one attribution field is present
  const hasAny = Object.values(fields).some(Boolean);
  return hasAny ? { ...fields, capturedAt: new Date().toISOString() } : null;
}

export function readUtmAttribution(): UtmAttribution {
  if (typeof window === "undefined") return { ...EMPTY };

  // Prefer fresh URL params (a user clicking a NEW ad mid-session should
  // re-attribute) — fall back to whatever was captured earlier this session.
  const fromUrl = readFromUrl();
  if (fromUrl) {
    const merged: UtmAttribution = { ...EMPTY, ...fromUrl };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {}
    return merged;
  }

  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...EMPTY, ...parsed };
    }
  } catch {}

  return { ...EMPTY };
}

// Call once early (e.g. App.tsx) so the very first page-load captures
// attribution even if the buyer leaves and comes back via direct nav.
export function captureUtmOnLoad(): void {
  readUtmAttribution();
}
