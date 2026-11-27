// SEO Auditor — fetch sitemap, crawl pages, score on-page SEO basics.

interface PageAudit {
  url: string;
  status: number;
  title?: string | null;
  titleLength?: number;
  description?: string | null;
  descriptionLength?: number;
  h1?: string | null;
  h1Count: number;
  ogTitle?: string | null;
  ogImage?: string | null;
  canonical?: string | null;
  issues: string[];
  score: number;
}

const FETCH_TIMEOUT_MS = 12000;

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, headers: { "User-Agent": "WashBizHubSeoAudit/1.0", ...(init?.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}

async function fetchSitemapUrls(sitemapUrl: string): Promise<string[]> {
  const res = await fetchWithTimeout(sitemapUrl);
  if (!res.ok) throw new Error(`Sitemap fetch failed: ${res.status}`);
  const xml = await res.text();
  const urls: string[] = [];

  // Sitemap-index style: collect <sitemap><loc> entries first.
  const isIndex = /<sitemapindex/i.test(xml);
  const locMatches = xml.match(/<loc>([^<]+)<\/loc>/g) || [];
  const locs = locMatches.map((m) => m.replace(/<\/?loc>/g, "").trim()).filter(Boolean);

  if (isIndex) {
    // Recursively expand up to 5 child sitemaps to keep things bounded.
    for (const child of locs.slice(0, 5)) {
      try {
        const childRes = await fetchWithTimeout(child);
        if (!childRes.ok) continue;
        const childXml = await childRes.text();
        const childUrls = (childXml.match(/<loc>([^<]+)<\/loc>/g) || []).map((m) => m.replace(/<\/?loc>/g, "").trim());
        urls.push(...childUrls);
      } catch {}
    }
  } else {
    urls.push(...locs);
  }
  return Array.from(new Set(urls)).filter((u) => /^https?:\/\//.test(u));
}

function pickMeta(html: string, name: "name" | "property", value: string): string | null {
  // Capture content from <meta name="…" content="…"> in either order.
  const re = new RegExp(`<meta[^>]+(?:${name})=["']${value}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  const c = tag.match(/content=["']([^"']*)["']/i);
  return c ? c[1].trim() : null;
}
function pickFirstTagText(html: string, tag: "title" | "h1"): string | null {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = html.match(re);
  if (!m) return null;
  return m[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() || null;
}
function countTags(html: string, tag: string): number {
  const re = new RegExp(`<${tag}[^>]*>`, "gi");
  return (html.match(re) || []).length;
}
function pickCanonical(html: string): string | null {
  const m = html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i);
  if (!m) return null;
  const c = m[0].match(/href=["']([^"']*)["']/i);
  return c ? c[1].trim() : null;
}

async function auditPage(url: string): Promise<PageAudit> {
  try {
    const res = await fetchWithTimeout(url);
    const html = await res.text();
    const title = pickFirstTagText(html, "title");
    const description = pickMeta(html, "name", "description");
    const h1 = pickFirstTagText(html, "h1");
    const h1Count = countTags(html, "h1");
    const ogTitle = pickMeta(html, "property", "og:title");
    const ogImage = pickMeta(html, "property", "og:image");
    const canonical = pickCanonical(html);

    const issues: string[] = [];
    let score = 100;

    if (!title) { issues.push("No <title>"); score -= 25; }
    else if (title.length < 30) { issues.push("Title too short"); score -= 8; }
    else if (title.length > 65) { issues.push("Title too long"); score -= 6; }

    if (!description) { issues.push("No meta description"); score -= 18; }
    else if (description.length < 60) { issues.push("Description too short"); score -= 8; }
    else if (description.length > 170) { issues.push("Description too long"); score -= 6; }

    if (h1Count === 0) { issues.push("No H1"); score -= 14; }
    else if (h1Count > 1) { issues.push(`${h1Count} H1s`); score -= 6; }

    if (!ogTitle) { issues.push("No og:title"); score -= 6; }
    if (!ogImage) { issues.push("No og:image"); score -= 8; }
    if (!canonical) { issues.push("No canonical"); score -= 5; }
    if (res.status >= 400) { issues.push(`HTTP ${res.status}`); score -= 30; }

    score = Math.max(0, Math.min(100, score));

    return {
      url, status: res.status, title,
      titleLength: title?.length || 0,
      description, descriptionLength: description?.length || 0,
      h1, h1Count, ogTitle, ogImage, canonical, issues, score,
    };
  } catch (e: any) {
    return {
      url, status: 0, h1Count: 0, issues: [e?.name === "AbortError" ? "Timeout" : "Fetch failed"], score: 0,
    };
  }
}

export interface AuditResult {
  scanned: number;
  failed: number;
  averageScore: number;
  rows: PageAudit[];
}

export async function runSeoAudit(sitemapUrl: string, maxPages = 40): Promise<AuditResult> {
  const allUrls = await fetchSitemapUrls(sitemapUrl);
  const sample = allUrls.slice(0, Math.min(Math.max(5, maxPages), 100));

  // Bounded parallelism — 6 at a time.
  const rows: PageAudit[] = [];
  const concurrency = 6;
  for (let i = 0; i < sample.length; i += concurrency) {
    const batch = sample.slice(i, i + concurrency);
    const results = await Promise.all(batch.map(auditPage));
    rows.push(...results);
  }

  const scanned = rows.length;
  const failed = rows.filter((r) => r.status === 0 || r.status >= 400).length;
  const averageScore = rows.length ? rows.reduce((s, r) => s + r.score, 0) / rows.length : 0;
  return { scanned, failed, averageScore, rows };
}
