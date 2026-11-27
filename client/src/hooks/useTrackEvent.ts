import { useCallback, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";

let sessionId: string | null = null;
function getSessionId(): string {
  if (!sessionId) {
    sessionId = sessionStorage.getItem("wbh_sid") || Math.random().toString(36).slice(2);
    sessionStorage.setItem("wbh_sid", sessionId);
  }
  return sessionId;
}

export function useTrackEvent() {
  const { user } = useAuth();
  const queue = useRef<ReturnType<typeof setTimeout> | null>(null);

  const track = useCallback(
    (event: string, meta?: Record<string, unknown>) => {
      const payload = {
        event,
        category: categorize(event),
        userId: user?.id || null,
        sessionId: getSessionId(),
        page: window.location.pathname,
        meta: meta || null,
      };
      if (queue.current) clearTimeout(queue.current);
      queue.current = setTimeout(() => {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        }).then((response) => {
          if (!response.ok) {
            console.warn("[analytics] event forwarding failed", {
              event,
              page: window.location.pathname,
              status: response.status,
            });
          }
        }).catch((error) => {
          console.warn("[analytics] event forwarding unavailable", {
            event,
            page: window.location.pathname,
            error: error instanceof Error ? error.message : "network error",
          });
        });
      }, 50);
    },
    [user]
  );

  return track;
}

function categorize(event: string): string {
  if (event.startsWith("calculator_")) return "tools";
  if (event.startsWith("service_guy_")) return "tools";
  if (event.startsWith("exit_intent")) return "acquisition";
  if (event.startsWith("aadvantage")) return "revenue";
  if (event.startsWith("deal_digest")) return "email";
  if (event.startsWith("blog_")) return "content";
  if (event.startsWith("page_")) return "engagement";
  if (event.startsWith("signup") || event.startsWith("login")) return "acquisition";
  return "engagement";
}

export function trackEvent(event: string, meta?: Record<string, unknown>, userId?: string) {
  const payload = {
    event,
    category: categorize(event),
    userId: userId || null,
    sessionId: getSessionId(),
    page: typeof window !== "undefined" ? window.location.pathname : null,
    meta: meta || null,
  };
  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).then((response) => {
    if (!response.ok) {
      console.warn("[analytics] event forwarding failed", {
        event,
        page: typeof window !== "undefined" ? window.location.pathname : null,
        status: response.status,
      });
    }
  }).catch((error) => {
    console.warn("[analytics] event forwarding unavailable", {
      event,
      page: typeof window !== "undefined" ? window.location.pathname : null,
      error: error instanceof Error ? error.message : "network error",
    });
  });
}
