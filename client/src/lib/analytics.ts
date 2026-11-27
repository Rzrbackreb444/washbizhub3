declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

// First-party cookies used to attribute anonymous homepage tool-card
// clicks back to a later lead-form submission. Both are non-sensitive
// and scoped lax so they survive same-site navigations.
const CLIENT_ID_COOKIE = 'wbh_cid';
const LEAD_EMAIL_COOKIE = 'wbh_lead_email';
const ONE_YEAR_SECS = 60 * 60 * 24 * 365;

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie
    .split('; ')
    .find((c) => c.startsWith(name + '='));
  if (!match) return undefined;
  try {
    return decodeURIComponent(match.slice(name.length + 1)) || undefined;
  } catch {
    return undefined;
  }
}

function writeCookie(name: string, value: string, maxAgeSecs: number) {
  if (typeof document === 'undefined') return;
  const secure = typeof location !== 'undefined' && location.protocol === 'https:'
    ? '; secure'
    : '';
  document.cookie =
    `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSecs}; samesite=lax${secure}`;
}

/**
 * Returns the visitor's stable anonymous wbh_cid cookie value, creating
 * one on first call. Exported so lead-form callers can forward it on
 * submission — lets the homepage-analytics conversion query attribute
 * an anonymous click → lead even when no email cookie was set yet.
 */
export function getClientId(): string | undefined {
  return getOrCreateClientId();
}

function getOrCreateClientId(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const existing = readCookie(CLIENT_ID_COOKIE);
  if (existing) return existing;
  let cid: string;
  try {
    cid = (crypto as Crypto & { randomUUID?: () => string }).randomUUID
      ? (crypto as Crypto & { randomUUID: () => string }).randomUUID()
      : `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  } catch {
    cid = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
  writeCookie(CLIENT_ID_COOKIE, cid, ONE_YEAR_SECS);
  return cid;
}

/**
 * Call after a successful lead capture to remember the visitor's email
 * in a first-party cookie. Subsequent homepage tool-card clicks will
 * carry this email so the conversion query can credit the click even
 * when the visitor never signs in.
 */
export function markLeadCaptured(email: string) {
  if (!email) return;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.length > 255) return;
  writeCookie(LEAD_EMAIL_COOKIE, trimmed, ONE_YEAR_SECS);
}

export const initGA = () => {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;

  if (!measurementId) {
    console.warn('Missing required Google Analytics key: VITE_GA_MEASUREMENT_ID');
    return;
  }

  const script1 = document.createElement('script');
  script1.async = true;
  script1.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script1);

  const script2 = document.createElement('script');
  script2.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${measurementId}');
  `;
  document.head.appendChild(script2);
};

export const trackPageView = (url: string) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!measurementId) return;
  
  window.gtag('config', measurementId, {
    page_path: url
  });
};

/**
 * Fire a Google Analytics 4 `purchase` conversion event.
 *
 * Call this from each post-checkout success page once the verify endpoint
 * has confirmed the payment, so GA4 attribution / Meta audience matching
 * sees the conversion alongside our server-side analytics_events table.
 *
 * Safe to call when GA4 isn't configured or hasn't loaded — it no-ops.
 */
export const trackPurchase = (args: {
  transactionId: string;
  valueUsd: number;
  productName: string;
  productId?: string;
  currency?: string;
}) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  try {
    window.gtag('event', 'purchase', {
      transaction_id: args.transactionId,
      value: args.valueUsd,
      currency: args.currency || 'USD',
      items: [{
        item_id: args.productId || args.productName,
        item_name: args.productName,
        price: args.valueUsd,
        quantity: 1,
      }],
    });
  } catch {
    /* analytics must never break the page */
  }
};

export const trackEvent = (
  action: string,
  category?: string,
  label?: string,
  value?: number
) => {
  if (typeof window === 'undefined') return;

  if (window.gtag) {
    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value,
    });
  }

  // Mirror homepage tool-bucket clicks to our own DB so
  // /admin/homepage-analytics works without GA4 setup and gets
  // sub-minute freshness. Fire-and-forget, never blocks the click.
  if (action === 'tool_bucket_click' && category && label) {
    try {
      // Attach a stable anonymous client id and (if known) the visitor's
      // email from a prior lead capture. The server uses these to
      // attribute anonymous clicks to a later leads-form submission.
      const clientId = getOrCreateClientId();
      const email = readCookie(LEAD_EMAIL_COOKIE);
      const body = JSON.stringify({ bucket: category, label, clientId, email });
      // sendBeacon survives navigations (these are usually click handlers
      // on <Link>s). Fall back to fetch keepalive when unavailable.
      let sent = false;
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: 'application/json' });
        sent = navigator.sendBeacon('/api/homepage-tool-clicks', blob);
      }
      // sendBeacon can return false (queue full, blocked, etc.) — fall
      // back to fetch+keepalive so we still record the click.
      if (!sent) {
        void fetch('/api/homepage-tool-clicks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          credentials: 'include',
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* analytics must never break the click */
    }
  }
};
