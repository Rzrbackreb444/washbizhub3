type ClientErrorKind =
  | "react-boundary"
  | "route-boundary"
  | "window-onerror"
  | "unhandledrejection";

type ClientErrorPayload = {
  kind: ClientErrorKind;
  message: string;
  stack?: string;
  url?: string;
  componentStack?: string;
  userAgent?: string;
};

const MIN_INTERVAL_MS = 1000;
const ENDPOINT = "/api/client-errors";
const CHUNK_RELOAD_KEY = "__wbh_chunk_reload_at";
const CHUNK_RELOAD_COOLDOWN_MS = 5_000;
const CHUNK_RELOAD_RECENT_WINDOW_MS = 5_000;

let lastSentAt = 0;
let installed = false;
let chunkReloadTriggeredAt = 0;

const CHUNK_LOAD_PATTERNS = [
  "Failed to fetch dynamically imported module",
  "Importing a module script failed",
  "Loading chunk",
  "Loading CSS chunk",
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { name?: unknown; message?: unknown };
  if (e.name === "ChunkLoadError") return true;
  if (typeof e.message === "string") {
    for (const pattern of CHUNK_LOAD_PATTERNS) {
      if (e.message.includes(pattern)) return true;
    }
  }
  return false;
}

/**
 * Attempt a one-shot page reload to recover from a stale dynamic-import after a deploy.
 * Returns true if reload was actually triggered (caller should suppress reporting),
 * false if blocked by the cooldown or sessionStorage being unavailable
 * (caller should fall through to normal error reporting so we still see persistent failures).
 *
 * IMPORTANT: PWA service workers can hold stale chunks in cache and keep serving them
 * even after a hard reload. Before reloading we unregister the SW and purge all caches
 * so the browser is forced to fetch fresh HTML + fresh chunk hashes from the network.
 */
export function handleChunkLoadError(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const last = Number(window.sessionStorage?.getItem(CHUNK_RELOAD_KEY) || "0");
    const now = Date.now();
    if (now - last < CHUNK_RELOAD_COOLDOWN_MS) return false;
    window.sessionStorage?.setItem(CHUNK_RELOAD_KEY, String(now));
    chunkReloadTriggeredAt = now;

    let reloaded = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const hardReload = () => {
      if (reloaded) return;
      reloaded = true;
      if (safetyTimer) clearTimeout(safetyTimer);
      const url = new URL(window.location.href);
      url.searchParams.set("_v", String(now));
      window.location.replace(url.toString());
    };

    const cleanupPromises: Promise<unknown>[] = [];
    if ("serviceWorker" in navigator) {
      cleanupPromises.push(
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
          .catch(() => undefined),
      );
    }
    if (typeof caches !== "undefined" && caches?.keys) {
      cleanupPromises.push(
        caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => false))))
          .catch(() => undefined),
      );
    }

    if (cleanupPromises.length === 0) {
      hardReload();
      return true;
    }

    // Safety net: if cleanup hangs, force reload after 1.5s so the user is never stuck.
    // hardReload is idempotent via the `reloaded` flag, so whichever fires first wins.
    safetyTimer = setTimeout(hardReload, 1500);
    void Promise.all(cleanupPromises).finally(hardReload);
    return true;
  } catch {
    // sessionStorage unavailable (private mode / disabled cookies); fall through to normal reporting
    return false;
  }
}

/**
 * Force-purge all SW registrations + Cache Storage, then hard-reload with a cache-bust.
 * Bypasses the 30s cooldown — only call from explicit user actions (e.g. error-boundary
 * Retry/Home buttons) so a user who clicked Retry actually gets a clean slate.
 */
export function forcePurgeAndReload(target?: string): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  let reloaded = false;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;
  const hardReload = () => {
    if (reloaded) return;
    reloaded = true;
    if (safetyTimer) clearTimeout(safetyTimer);
    chunkReloadTriggeredAt = now;
    try {
      window.sessionStorage?.setItem(CHUNK_RELOAD_KEY, String(now));
    } catch {
      /* ignore */
    }
    const destUrl = new URL(target || window.location.href, window.location.origin);
    destUrl.searchParams.set("_v", String(now));
    window.location.replace(destUrl.toString());
  };

  const cleanupPromises: Promise<unknown>[] = [];
  if ("serviceWorker" in navigator) {
    cleanupPromises.push(
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
        .catch(() => undefined),
    );
  }
  if (typeof caches !== "undefined" && caches?.keys) {
    cleanupPromises.push(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => false))))
        .catch(() => undefined),
    );
  }
  if (cleanupPromises.length === 0) {
    hardReload();
    return;
  }
  safetyTimer = setTimeout(hardReload, 1500);
  void Promise.all(cleanupPromises).finally(hardReload);
}

/**
 * Was a chunk-load reload just triggered (within the last few seconds)?
 * Used by downstream handlers (e.g. error-reporter unhandledrejection) to avoid
 * double-reporting an error whose page is about to reload anyway.
 */
export function chunkReloadJustTriggered(): boolean {
  return chunkReloadTriggeredAt > 0 && Date.now() - chunkReloadTriggeredAt < CHUNK_RELOAD_RECENT_WINDOW_MS;
}

export function reportClientError(payload: ClientErrorPayload): void {
  if (typeof window === "undefined") return;

  const now = Date.now();
  if (now - lastSentAt < MIN_INTERVAL_MS) return;
  lastSentAt = now;

  try {
    const body = JSON.stringify({
      ...payload,
      url: payload.url ?? window.location.href,
      userAgent: payload.userAgent ?? navigator.userAgent,
    });

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      const ok = navigator.sendBeacon(ENDPOINT, blob);
      if (ok) return;
    }

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "same-origin",
    }).catch(() => {});
  } catch {
    // Reporter must never throw
  }
}

export function installGlobalErrorReporter(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  window.addEventListener("error", (event) => {
    if (!event.message && !event.error) return;
    reportClientError({
      kind: "window-onerror",
      message: event.message || "Unknown window error",
      stack: event.error?.stack,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason: any = event.reason;
    // Stale-chunk failures: if the dynamic-import retry handler in main.tsx just triggered
    // a reload, suppress reporting (the page is going away). Otherwise — including when
    // the reload was blocked by the cooldown — fall through so persistent chunk failures
    // are still surfaced to the backend.
    if (isChunkLoadError(reason) && chunkReloadJustTriggered()) return;
    reportClientError({
      kind: "unhandledrejection",
      message: typeof reason?.message === "string" ? reason.message : String(reason ?? "[unknown rejection]"),
      stack: typeof reason?.stack === "string" ? reason.stack : undefined,
    });
  });
}
