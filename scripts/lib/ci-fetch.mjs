// Shared fetch helper for CI regression scripts that crawl the local server.
//
// Two local-server quirks make bare `fetch()` unusable here:
//  1. GET / short-circuits to a 2-byte probe response for Accept: */*
//     clients, so we must send Accept: text/html.
//  2. Clerk's dev-instance handshake 307-redirects cookie-less clients in a
//     loop (fetch has no cookie jar), so we follow redirects manually and
//     persist Set-Cookie values across hops — same as `curl -L -c jar -b jar`.
const jar = new Map();

function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

function storeCookies(res) {
  const setCookies = res.headers.getSetCookie?.() ?? [];
  for (const sc of setCookies) {
    const [pair] = sc.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

/**
 * Returns true when the error looks like a transient connection problem
 * (server restarting, hot-reloading, or temporarily overloaded).
 *
 * Node.js wraps network errors as `TypeError: fetch failed` where the actual
 * error code or abort reason lives in `err.cause`.  When AbortSignal.timeout
 * fires, `err.cause` is a DOMException with name "TimeoutError" (NOT the
 * outer TypeError), so we must check both `err.name` and `err.cause.name`.
 */
export function isTransientError(err) {
  return (
    err?.cause?.code === "ECONNRESET" ||
    err?.cause?.code === "ECONNREFUSED" ||
    err?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" ||
    err?.cause?.code === "UND_ERR_SOCKET" ||
    err?.cause?.name === "TimeoutError" ||   // AbortSignal.timeout in Node.js
    err?.cause?.name === "AbortError" ||      // manual AbortController
    err?.message?.includes("terminated") ||
    err?.message?.includes("fetch failed") ||
    err?.name === "TimeoutError"
  );
}

/**
 * Poll probePath (default "/about-us") until the server responds with any
 * HTTP reply, or until maxWaitMs has elapsed.  Useful before starting a batch
 * of URL checks — gives the dev server time to finish a hot-reload and warm
 * up SSR routes without a fixed sleep.
 *
 * NOTE: do NOT use "/" as the probe path.  The dev server short-circuits GET /
 * to a 2-byte "ok" probe response that bypasses SSR rendering, so "/" reports
 * "server ready" even when all SSR routes are still cold.  Use a real page
 * that goes through the full rendering stack (e.g. "/about-us").
 */
export async function awaitServer(baseUrl, maxWaitMs = 120_000, probePath = "/about-us") {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    try {
      await fetch(`${baseUrl}${probePath}`, {
        signal: AbortSignal.timeout(20000),
        headers: { Accept: "text/html" },
        redirect: "manual",
      });
      return; // got any response — SSR routes are up
    } catch {
      // connection error or timeout — server is restarting or still cold
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise((r) => setTimeout(r, Math.min(5000, remaining)));
  }
  // Proceed anyway — we'll fail fast on actual URL checks if truly down
}

/**
 * Fetch a page like a real browser would: HTML Accept header, cookie jar,
 * manual redirect following (max 10 hops), with a 15-second per-hop timeout
 * and up to 3 retries on transient connection errors (covers the ~15-30 s
 * hot-reload windows typical of concurrent task-agent edits in Replit).
 */
export async function fetchHtml(url, extraHeaders = {}) {
  const MAX_RETRIES = 3;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      let current = url;
      for (let hop = 0; hop < 10; hop++) {
        const headers = { Accept: "text/html", ...extraHeaders };
        const cookies = cookieHeader();
        if (cookies) headers.Cookie = cookies;
        const res = await fetch(current, {
          signal: AbortSignal.timeout(15000),
          redirect: "manual",
          headers,
        });
        storeCookies(res);
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get("location");
          if (!loc) return res;
          current = new URL(loc, current).href;
          continue;
        }
        return res;
      }
      throw new Error(`Too many redirects fetching ${url}`);
    } catch (err) {
      if (isTransientError(err) && attempt < MAX_RETRIES - 1) {
        // Back-off: 6 s, 12 s — enough to survive a typical hot-reload window
        // without blowing the overall CI validation time budget.
        await new Promise((r) => setTimeout(r, 6000 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
}
