/**
 * Core Web Vitals beacon — collects LCP, INP, CLS, FCP, TTFB from real users
 * and posts them to /api/rum. Uses sendBeacon when available to survive
 * page unload. Sampled to ~25% of sessions to bound storage growth.
 */
import { onLCP, onINP, onCLS, onFCP, onTTFB, type Metric } from "web-vitals";

const ENDPOINT = "/api/rum";
const SAMPLE_RATE = 0.25;
const SESSION_KEY = "wbh_cwv_session_decision";

function shouldSample(): boolean {
  try {
    const cached = sessionStorage.getItem(SESSION_KEY);
    if (cached === "1") return true;
    if (cached === "0") return false;
    const decision = Math.random() < SAMPLE_RATE;
    sessionStorage.setItem(SESSION_KEY, decision ? "1" : "0");
    return decision;
  } catch {
    return Math.random() < SAMPLE_RATE;
  }
}

function send(metric: Metric): void {
  try {
    const path = (window.location.pathname || "/").slice(0, 512);
    const body = JSON.stringify({
      path,
      metric: metric.name,
      value: metric.value,
      rating: metric.rating,
      navigationType: metric.navigationType,
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      const ok = navigator.sendBeacon(ENDPOINT, blob);
      if (ok) return;
    }

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never let RUM crash the app
  }
}

let started = false;
export function initCwvBeacon(): void {
  if (started) return;
  started = true;
  if (typeof window === "undefined") return;
  if (!shouldSample()) return;

  try {
    onLCP(send);
    onINP(send);
    onCLS(send);
    onFCP(send);
    onTTFB(send);
  } catch {
    // web-vitals may throw on very old browsers; ignore
  }
}
