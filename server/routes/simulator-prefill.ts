/**
 * /api/simulator/prefill-from-url — paste-a-link helper.
 *
 * Accepts a listing URL (LoopNet, BizBuySell, Crexi, broker site, etc.), fetches
 * the page HTML server-side, strips the chrome, and asks Gemini to extract the
 * five fields the simulator needs to seed a Stress-Test prefill banner.
 *
 * This is rate-limited per-IP (Redis) because each call burns one Gemini quota
 * unit and one outbound fetch. Free for signed-in users at a modest weekly cap;
 * anonymous callers get a small daily cap that mirrors the simulator-run quota.
 *
 * Returns the same shape `setListingPrefill` on the simulator page consumes.
 */
import { Router, type Request, type Response as ExpressResponse } from "express";
import { z } from "zod";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { enforceFreeQuota, hashIp } from "../lib/quota";

function getReqIp(req: Request): string {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string") return xf.split(",")[0]!.trim();
  return req.ip || (req.socket?.remoteAddress ?? "0.0.0.0");
}

const router = Router();

const bodySchema = z.object({
  url: z.string().url().max(2048),
});

const ALLOWED_HOSTS = [
  "loopnet.com",
  "bizbuysell.com",
  "crexi.com",
  "businessesforsale.com",
  "businessbroker.net",
  "bizquest.com",
  "buybizusa.com",
  "dealstream.com",
  "globalbx.com",
  "sundae.com",
  "laundromatresource.com",
  "laundromatdealmakers.com",
  // Expanded 2026-05: cover the broker rosters the user's funding-client
  // funnel is now seeing most often.
  "showcase.com",
  "landandfarm.com",
  "sunbeltnetwork.com",
  "murphybusiness.com",
  "transworldma.com",
  "vestedbb.com",
  "businessmart.com",
  "businessbroker.com",
  "bizbuyfinancing.com",
];

function isAllowedHost(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return ALLOWED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? (req as any).user?.claims?.sub ?? null;
}

router.post("/prefill-from-url", async (req: Request, res: ExpressResponse) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
  }
  const { url } = parsed.data;

  if (!isAllowedHost(url)) {
    return res.status(400).json({
      error: "host_not_allowed",
      message:
        "Paste-a-link works for LoopNet, BizBuySell, Crexi, BusinessesForSale, BizQuest and a few broker sites. For anything else, type the numbers into the simulator directly.",
    });
  }

  // Quota: anonymous → 10/day per IP; signed-in → unlimited (Gemini cost is OK).
  const userId = getUserId(req);
  if (!userId) {
    try {
      const q = await enforceFreeQuota({
        feature: "simulator_prefill",
        identifier: `ip:${hashIp(getReqIp(req))}`,
        period: "day",
        limit: 10,
      });
      if (!q.allowed) {
        return res.status(402).json({
          error: "quota_exceeded",
          message: "Free paste-a-link limit reached. Sign in for unlimited prefills.",
          upgradeHref: "/api/login",
        });
      }
    } catch {
      // Quota service failures are non-fatal — degrade open rather than block.
    }
  }

  // Fetch the listing HTML with a sane user-agent and timeout.
  //
  // SSRF hardening: we follow redirects MANUALLY (max 5 hops) and re-validate
  // every hop's hostname through `isAllowedHost`. Without this, an attacker
  // could submit an allowlisted URL that redirects to an internal address
  // (169.254.169.254 metadata, 127.0.0.1, RFC1918) and exfiltrate data via
  // the Gemini summary. We also reject any non-http(s) protocol on each hop.
  let html: string;
  try {
    let currentUrl = url;
    let fetchRes: globalThis.Response | null = null;
    for (let hop = 0; hop < 6; hop++) {
      if (!isAllowedHost(currentUrl)) {
        return res.status(400).json({
          error: "redirect_not_allowed",
          message: "Listing URL redirected off the allowed-host list.",
        });
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const r = await fetch(currentUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; WashBizHubBot/1.0; +https://washbizhub.com)",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: controller.signal,
        redirect: "manual",
      });
      clearTimeout(timeout);
      if (r.status >= 300 && r.status < 400) {
        const loc = r.headers.get("location");
        if (!loc) {
          return res.status(502).json({ error: "fetch_failed", message: "Redirect without Location." });
        }
        // Resolve relative redirects against the current URL.
        currentUrl = new URL(loc, currentUrl).toString();
        continue;
      }
      fetchRes = r;
      break;
    }
    if (!fetchRes) {
      return res.status(502).json({
        error: "fetch_failed",
        message: "Too many redirects from listing site.",
      });
    }
    if (!fetchRes.ok) {
      return res.status(502).json({
        error: "fetch_failed",
        message: `Listing site returned ${fetchRes.status}. The page may require login or be geo-blocked.`,
      });
    }
    html = await fetchRes.text();
  } catch (err: any) {
    return res.status(502).json({
      error: "fetch_failed",
      message: err?.name === "AbortError" ? "Listing site timed out." : "Couldn't reach that listing.",
    });
  }

  // Strip script/style/nav chrome to keep the Gemini prompt small. Take the
  // first ~30k chars of meaningful text — enough for any listing description.
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30000);

  if (cleaned.length < 200) {
    return res.status(422).json({
      error: "page_too_thin",
      message: "Listing page didn't have enough readable content to extract from.",
    });
  }

  // Ask Gemini for structured fields. Strict JSON; missing fields → null.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "gemini_unconfigured" });
  }

  const prompt = `You are extracting fields from a US laundromat business-for-sale listing.

Return STRICT JSON with these keys only. Use null when the field is not present.
{
  "title": string | null,        // listing headline
  "address": string | null,      // street + city + state if available; else just city/state
  "price": number | null,        // asking price in USD, integer
  "annualRevenue": number | null,// gross annual revenue in USD, integer
  "monthlyRent": number | null,  // current monthly rent in USD, integer
  "sqFt": number | null          // building square footage, integer
}

Rules:
- Numbers must be plain integers (no commas, no $).
- If the listing shows a range, return the LOW end.
- If only annual rent is shown, divide by 12 for monthlyRent.
- If only gross/total sales is shown (no clear "annual"), assume it is annual.
- Do NOT invent values. Return null when unclear.
- Output JSON only — no markdown, no prose.

LISTING TEXT:
${cleaned}
`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsedJson = JSON.parse(text);

    // Coerce + validate types so the frontend always gets a clean shape.
    const num = (v: any): number | undefined => {
      const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[,$]/g, ""));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
    };
    const str = (v: any): string | undefined => {
      const s = typeof v === "string" ? v.trim() : "";
      return s.length > 0 && s.length < 500 ? s : undefined;
    };

    const payload = {
      title: str(parsedJson.title),
      address: str(parsedJson.address),
      price: num(parsedJson.price),
      annualRevenue: num(parsedJson.annualRevenue),
      monthlyRent: num(parsedJson.monthlyRent),
      sqFt: num(parsedJson.sqFt),
      sourceUrl: url,
    };

    // Require at least one signal — otherwise the prefill is useless.
    const hasSignal = !!(payload.price || payload.annualRevenue || payload.monthlyRent || payload.address);
    if (!hasSignal) {
      return res.status(422).json({
        error: "no_fields_extracted",
        message:
          "Couldn't find price, revenue, rent, or address on that page. Try a different listing or type the numbers in directly.",
      });
    }

    return res.json({ prefill: payload });
  } catch (err: any) {
    console.error("[simulator/prefill-from-url] Gemini extract failed:", err?.message || err);
    return res.status(500).json({
      error: "extraction_failed",
      message: "Couldn't parse that listing automatically. Try a different URL or type the numbers in directly.",
    });
  }
});

/**
 * POST /api/simulator/prefill-from-text — raw-text fallback for any broker
 * site that isn't on the host allowlist (or is login-walled, geo-blocked,
 * or PDF). The user copy-pastes the listing description; same Gemini
 * extraction, no outbound fetch (so no SSRF surface).
 *
 * Shares the `simulator_prefill` quota bucket with the URL endpoint.
 */
const textBodySchema = z.object({
  text: z.string().min(40, "Paste at least a few lines from the listing.").max(30000),
});

router.post("/prefill-from-text", async (req: Request, res: ExpressResponse) => {
  const parsed = textBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
  }
  const cleaned = parsed.data.text
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30000);

  const userId = getUserId(req);
  if (!userId) {
    try {
      const q = await enforceFreeQuota({
        feature: "simulator_prefill",
        identifier: `ip:${hashIp(getReqIp(req))}`,
        period: "day",
        limit: 10,
      });
      if (!q.allowed) {
        return res.status(402).json({
          error: "quota_exceeded",
          message: "Free paste-a-listing limit reached. Sign in for unlimited prefills.",
          upgradeHref: "/api/login",
        });
      }
    } catch {
      // non-fatal
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "gemini_unconfigured" });
  }

  const prompt = `You are extracting fields from a US laundromat business-for-sale listing.

Return STRICT JSON with these keys only. Use null when the field is not present.
{
  "title": string | null,
  "address": string | null,
  "price": number | null,
  "annualRevenue": number | null,
  "monthlyRent": number | null,
  "sqFt": number | null
}

Rules:
- Numbers must be plain integers (no commas, no $).
- If the listing shows a range, return the LOW end.
- If only annual rent is shown, divide by 12 for monthlyRent.
- If only gross/total sales is shown (no clear "annual"), assume it is annual.
- Do NOT invent values. Return null when unclear.
- Output JSON only — no markdown, no prose.

LISTING TEXT:
${cleaned}
`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsedJson = JSON.parse(text);

    const num = (v: any): number | undefined => {
      const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[,$]/g, ""));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
    };
    const str = (v: any): string | undefined => {
      const s = typeof v === "string" ? v.trim() : "";
      return s.length > 0 && s.length < 500 ? s : undefined;
    };

    const payload = {
      title: str(parsedJson.title),
      address: str(parsedJson.address),
      price: num(parsedJson.price),
      annualRevenue: num(parsedJson.annualRevenue),
      monthlyRent: num(parsedJson.monthlyRent),
      sqFt: num(parsedJson.sqFt),
      sourceUrl: undefined,
    };

    const hasSignal = !!(payload.price || payload.annualRevenue || payload.monthlyRent || payload.address);
    if (!hasSignal) {
      return res.status(422).json({
        error: "no_fields_extracted",
        message: "Couldn't find price, revenue, rent, or address in that text.",
      });
    }
    return res.json({ prefill: payload });
  } catch (err: any) {
    console.error("[simulator/prefill-from-text] Gemini extract failed:", err?.message || err);
    return res.status(500).json({
      error: "extraction_failed",
      message: "Couldn't parse that listing text automatically.",
    });
  }
});

export default router;
