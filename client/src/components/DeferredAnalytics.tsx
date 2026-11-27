import { useEffect } from "react";
import { useLocation } from "wouter";

declare global {
  interface Window {
    dataLayer: any[];
  }
}

function pushEvent(event: string, data?: Record<string, any>) {
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...data });
  }
}

function ScrollDepthTracker() {
  const [location] = useLocation();

  useEffect(() => {
    const thresholds = [25, 50, 75, 90];
    const fired = new Set<number>();

    function checkScroll() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) return;
      const pct = Math.round((scrollTop / docHeight) * 100);

      for (const t of thresholds) {
        if (pct >= t && !fired.has(t)) {
          fired.add(t);
          pushEvent('scroll_depth', { scroll_percentage: t, page_path: location });
        }
      }
    }

    let ticking = false;
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          checkScroll();
          ticking = false;
        });
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location]);

  return null;
}

function TimeOnPageTracker() {
  const [location] = useLocation();

  useEffect(() => {
    const intervals = [10, 30, 60, 120, 300];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const currentPath = location;

    for (const seconds of intervals) {
      timers.push(
        setTimeout(() => {
          pushEvent('time_on_page', {
            seconds_on_page: seconds,
            page_path: currentPath
          });
        }, seconds * 1000)
      );
    }

    return () => timers.forEach(clearTimeout);
  }, [location]);

  return null;
}

function ClickTracker() {
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      const link = target.closest('a[href]') as HTMLAnchorElement | null;
      if (link && link.href) {
        try {
          const linkUrl = new URL(link.href);
          if (linkUrl.hostname !== window.location.hostname) {
            pushEvent('outbound_click', {
              link_url: link.href,
              link_text: (link.textContent || '').trim().substring(0, 100),
              page_path: window.location.pathname
            });
          }
        } catch {}
      }

      const cta = target.closest('button, [role="button"]') as HTMLElement | null;
      if (cta) {
        const testId = cta.getAttribute('data-testid');
        if (testId) {
          pushEvent('cta_click', {
            cta_id: testId,
            cta_text: (cta.textContent || '').trim().substring(0, 100),
            page_path: window.location.pathname
          });
        }
      }
    }

    document.addEventListener('click', handleClick, { passive: true });
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return null;
}

export default function DeferredAnalytics() {
  return (
    <>
      <ScrollDepthTracker />
      <TimeOnPageTracker />
      <ClickTracker />
    </>
  );
}
