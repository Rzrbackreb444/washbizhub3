export function trackPartnerClick(partner: string, source?: string) {
  const page = typeof window !== 'undefined' ? window.location.pathname : '';
  fetch('/api/track/click', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ partner, source, page }),
    keepalive: true,
  }).catch(() => {});
}
