import { getErrorMessage } from "../utils/errors";
import crypto from "node:crypto";
import { google } from "googleapis";
import type { Express } from "express";
import { requireAdmin } from "../services/unified-auth";

const BASE_URL = process.env.PUBLIC_BASE_URL || "https://washbizhub.com";

function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Canonical 6 sitemaps submitted to GSC. The sitemap_index.xml lists all 16
// child sitemaps so Google auto-discovers them — we submit only the index +
// 5 highest-value category sitemaps so they show up as their own rows in the
// Sitemaps report. Do NOT add /sitemap-static.xml or /sitemap-locations.xml
// (they don't exist) or /sitemap-blogs.xml (typo of /sitemap-blog.xml).
const SITEMAPS = [
  `${BASE_URL}/sitemap_index.xml`,
  `${BASE_URL}/sitemap.xml`,
  `${BASE_URL}/sitemap-blog.xml`,
  `${BASE_URL}/sitemap-listings.xml`,
  `${BASE_URL}/sitemap-error-codes.xml`,
  `${BASE_URL}/sitemap-resources.xml`,
];

const GSC_CALLBACK_URL = `${BASE_URL}/api/admin/gsc-callback`;

function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    GSC_CALLBACK_URL,
  );
}

export function registerGscIndexingRoutes(app: Express) {
  app.get("/api/admin/gsc-submit", requireAdmin, (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ error: "Google OAuth not configured" });
    }

    const oauth2Client = getOAuth2Client();

    const state = crypto.randomBytes(24).toString("hex");
    (req.session as any).gscOauthState = state;
    (req.session as any).gscOauthExpires = Date.now() + 10 * 60 * 1000;

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      state,
      scope: [
        "https://www.googleapis.com/auth/webmasters",
        "https://www.googleapis.com/auth/webmasters.readonly",
      ],
    });

    res.redirect(authUrl);
  });

  app.get("/api/admin/gsc-callback", requireAdmin, async (req, res) => {
    const { code, error, state } = req.query;

    if (error) {
      return res
        .status(400)
        .send(`<pre>OAuth error: ${escapeHtml(error)}</pre>`);
    }

    if (!code) {
      return res.status(400).send("<pre>No authorization code received</pre>");
    }

    const expectedState = (req.session as any)?.gscOauthState;
    const expiresAt = (req.session as any)?.gscOauthExpires || 0;
    delete (req.session as any).gscOauthState;
    delete (req.session as any).gscOauthExpires;

    if (
      !expectedState ||
      typeof state !== "string" ||
      state !== expectedState ||
      Date.now() > expiresAt
    ) {
      return res
        .status(400)
        .send("<pre>OAuth state validation failed (CSRF protection). Please retry from /api/admin/gsc-submit.</pre>");
    }

    try {
      const oauth2Client = getOAuth2Client();

      const { tokens } = await oauth2Client.getToken(code as string);
      oauth2Client.setCredentials(tokens);

      const searchconsole = google.webmasters({ version: "v3", auth: oauth2Client });

      const results: { sitemap: string; status: string; error?: string }[] = [];

      for (const sitemapUrl of SITEMAPS) {
        try {
          await searchconsole.sitemaps.submit({
            siteUrl: BASE_URL + "/",
            feedpath: sitemapUrl,
          });
          results.push({ sitemap: sitemapUrl, status: "submitted" });
        } catch (err: unknown) {
          results.push({ sitemap: sitemapUrl, status: "error", error: getErrorMessage(err) });
        }
      }

      const wrongSitemaps = [
        `${BASE_URL}/sitemap_index.xml`,
        `${BASE_URL}/sitemap-blogs.xml`,
        `${BASE_URL}/sitemap-resources.xml`,
        `${BASE_URL}/sitemap-courses.xml`,
      ];

      const deleteResults: string[] = [];
      for (const wrong of wrongSitemaps) {
        try {
          await searchconsole.sitemaps.delete({
            siteUrl: BASE_URL + "/",
            feedpath: wrong,
          });
          deleteResults.push(`Removed stale: ${wrong}`);
        } catch {
          // Ignore — might not exist
        }
      }

      const successCount = results.filter((r) => r.status === "submitted").length;
      const errorCount = results.filter((r) => r.status === "error").length;

      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>GSC Sitemap Submission Complete</title>
          <style>
            body { font-family: -apple-system, sans-serif; max-width: 700px; margin: 60px auto; padding: 0 20px; background: #09152B; color: #fff; }
            h1 { color: #C8A661; }
            .success { color: #22C55E; }
            .error { color: #ef4444; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { padding: 10px; border: 1px solid rgba(255,255,255,0.15); text-align: left; }
            th { background: rgba(200,166,97,0.2); color: #C8A661; }
            .badge { padding: 2px 10px; border-radius: 4px; font-size: 13px; font-weight: 600; }
            .badge.ok { background: #22C55E22; color: #22C55E; }
            .badge.err { background: #ef444422; color: #ef4444; }
          </style>
        </head>
        <body>
          <h1>Google Search Console — Sitemap Submission</h1>
          <p class="${successCount === SITEMAPS.length ? "success" : "error"}">
            ${successCount} of ${SITEMAPS.length} sitemaps submitted successfully
            ${errorCount > 0 ? `(${errorCount} errors)` : ""}
          </p>
          <table>
            <tr><th>Sitemap URL</th><th>Status</th></tr>
            ${results
              .map(
                (r) => `
              <tr>
                <td>${escapeHtml(r.sitemap)}</td>
                <td><span class="badge ${r.status === "submitted" ? "ok" : "err"}">
                  ${r.status === "submitted" ? "Submitted" : `Error: ${escapeHtml(r.error)}`}
                </span></td>
              </tr>
            `,
              )
              .join("")}
          </table>
          ${
            deleteResults.length > 0
              ? `
            <h3>Stale Sitemaps Removed</h3>
            <ul>${deleteResults.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>
          `
              : ""
          }
          <p style="margin-top:30px; color: rgba(255,255,255,0.5); font-size: 13px;">
            Google Search Console will now crawl and index all submitted sitemaps.
            Indexing typically begins within 24-48 hours for new sitemaps.
          </p>
        </body>
        </html>
      `);
    } catch (err: any) {
      console.error("GSC submission error:", getErrorMessage(err), err?.stack);
      res.status(500).send(`
        <pre style="color:red">Error during GSC submission. Please try again later.</pre>
      `);
    }
  });

  app.get("/api/admin/gsc-status", requireAdmin, async (req, res) => {
    res.json({
      message: "Visit /api/admin/gsc-submit to authorize and submit sitemaps to Google Search Console",
      sitemaps: SITEMAPS,
      callbackUrl: GSC_CALLBACK_URL,
    });
  });
}
