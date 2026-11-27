import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { google } from "googleapis";
import { requireAuth as isAuthenticated, requireAdmin as isAdmin } from "../services/unified-auth";
import { z } from "zod";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { db } from "../db";
import { blogPosts } from "@shared/schema";
import { desc } from "drizzle-orm";
import { Readable } from "stream";

const router = Router();

let connectionSettings: any;

async function getAccessToken(): Promise<string | null> {
  if (
    connectionSettings &&
    connectionSettings.settings?.expires_at &&
    new Date(connectionSettings.settings.expires_at).getTime() > Date.now()
  ) {
    return connectionSettings.settings.access_token;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? "depl " + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken || !hostname) {
    return null;
  }

  try {
    connectionSettings = await fetch(
      "https://" +
        hostname +
        "/api/v2/connection?include_secrets=true&connector_names=google-sheet",
      {
        headers: {
          Accept: "application/json",
          X_REPLIT_TOKEN: xReplitToken,
        },
      }
    )
      .then((res) => res.json())
      .then((data) => data.items?.[0]);

    const accessToken =
      connectionSettings?.settings?.access_token ||
      connectionSettings?.settings?.oauth?.credentials?.access_token;

    if (!connectionSettings || !accessToken) {
      return null;
    }
    return accessToken;
  } catch (error) {
    console.error("Google Export: Error getting access token", error);
    return null;
  }
}

async function getGoogleSheetsClient() {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.sheets({ version: "v4", auth: oauth2Client });
}

async function getGoogleDocsClient() {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.docs({ version: "v1", auth: oauth2Client });
}

async function getGoogleDriveClient() {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.drive({ version: "v3", auth: oauth2Client });
}

const exportToSheetsSchema = z.object({
  title: z.string().min(1).max(255),
  data: z.array(z.record(z.any())).or(z.record(z.any())),
  sheetName: z.string().min(1).max(100).optional().default("Analysis Data"),
  existingSpreadsheetId: z.string().optional(),
});

router.post("/export-to-sheets", rateLimitMiddleware(10, 60000, "googleexport-1"), isAuthenticated, async (req, res) => {
  try {
    const parsed = exportToSheetsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid request data",
        details: parsed.error.format(),
      });
    }

    const { title, data, sheetName, existingSpreadsheetId } = parsed.data;

    const sheets = await getGoogleSheetsClient();
    if (!sheets) {
      return res.status(401).json({
        success: false,
        error: "Google Sheets not connected",
        requiresAuth: true,
        authUrl: "/sign-in",
      });
    }

    const dataArray = Array.isArray(data) ? data : [data];
    if (dataArray.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No data provided for export",
      });
    }

    const allKeys = new Set<string>();
    dataArray.forEach((item) => {
      if (item && typeof item === "object") {
        Object.keys(item).forEach((key) => allKeys.add(key));
      }
    });
    const headers = Array.from(allKeys);

    const rows = dataArray.map((item) =>
      headers.map((header) => {
        const value = item?.[header];
        if (value === null || value === undefined) return "";
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
      })
    );

    const formattedHeaders = headers.map((h) =>
      h.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase())
    );

    const sheetData = [formattedHeaders, ...rows];

    let spreadsheetId: string;
    let spreadsheetUrl: string;

    if (existingSpreadsheetId) {
      spreadsheetId = existingSpreadsheetId;

      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: sheetName,
                },
              },
            },
          ],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${sheetName}'!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: sheetData },
      });

      spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    } else {
      const spreadsheet = await sheets.spreadsheets.create({
        requestBody: {
          properties: {
            title: `WashBizHub - ${title}`,
          },
          sheets: [
            {
              properties: {
                sheetId: 0,
                title: sheetName,
                gridProperties: {
                  rowCount: Math.max(100, sheetData.length + 10),
                  columnCount: Math.max(26, headers.length + 5),
                },
              },
            },
          ],
        },
      });

      spreadsheetId = spreadsheet.data.spreadsheetId!;

      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${sheetName}'!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: sheetData },
      });

      const footerRow = sheetData.length + 3;
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${sheetName}'!A${footerRow}`,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [
            [""],
            [`Generated by WashBizHub.com on ${new Date().toLocaleString()}`],
            ["© WashBizHub - Your Laundromat Business Intelligence Platform"],
          ],
        },
      });

      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              repeatCell: {
                range: {
                  sheetId: 0,
                  startRowIndex: 0,
                  endRowIndex: 1,
                  startColumnIndex: 0,
                  endColumnIndex: headers.length,
                },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: { red: 0.039, green: 0.086, blue: 0.157 },
                    textFormat: {
                      bold: true,
                      fontSize: 11,
                      foregroundColor: { red: 1, green: 1, blue: 1 },
                    },
                    horizontalAlignment: "CENTER",
                    verticalAlignment: "MIDDLE",
                  },
                },
                fields:
                  "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)",
              },
            },
            {
              repeatCell: {
                range: {
                  sheetId: 0,
                  startRowIndex: footerRow - 1,
                  endRowIndex: footerRow + 2,
                  startColumnIndex: 0,
                  endColumnIndex: headers.length,
                },
                cell: {
                  userEnteredFormat: {
                    textFormat: {
                      italic: true,
                      fontSize: 9,
                      foregroundColor: { red: 0.5, green: 0.5, blue: 0.5 },
                    },
                  },
                },
                fields: "userEnteredFormat(textFormat)",
              },
            },
            {
              updateDimensionProperties: {
                range: {
                  sheetId: 0,
                  dimension: "ROWS",
                  startIndex: 0,
                  endIndex: 1,
                },
                properties: { pixelSize: 35 },
                fields: "pixelSize",
              },
            },
            {
              autoResizeDimensions: {
                dimensions: {
                  sheetId: 0,
                  dimension: "COLUMNS",
                  startIndex: 0,
                  endIndex: headers.length,
                },
              },
            },
            {
              updateSheetProperties: {
                properties: {
                  sheetId: 0,
                  gridProperties: {
                    frozenRowCount: 1,
                  },
                },
                fields: "gridProperties.frozenRowCount",
              },
            },
          ],
        },
      });

      spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    }


    return res.json({
      success: true,
      spreadsheetUrl,
      spreadsheetId,
      sheetName,
      rowCount: rows.length,
      columnCount: headers.length,
    });
  } catch (error: unknown) {
    console.error("Google Sheets export error:", error);
    return res.status(500).json({
      success: false,
      error: getErrorMessage(error) || "Failed to export to Google Sheets",
    });
  }
});

const exportToDocsSchema = z.object({
  title: z.string().min(1).max(255),
  content: z.object({
    executiveSummary: z.string().optional(),
    metrics: z.array(z.object({
      label: z.string(),
      value: z.string(),
    })).optional(),
    findings: z.array(z.string()).optional(),
    sections: z.array(z.object({
      heading: z.string(),
      content: z.string(),
    })).optional(),
    rawData: z.record(z.any()).optional(),
  }),
  templateType: z.enum(["analysis", "report", "summary", "memo"]).default("analysis"),
});

router.post("/export-to-docs", rateLimitMiddleware(10, 60000, "googleexport-2"), isAuthenticated, async (req, res) => {
  try {
    const parsed = exportToDocsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid request data",
        details: parsed.error.format(),
      });
    }

    const { title, content, templateType } = parsed.data;

    const docs = await getGoogleDocsClient();
    const drive = await getGoogleDriveClient();

    if (!docs || !drive) {
      return res.status(401).json({
        success: false,
        error: "Google Docs not connected",
        requiresAuth: true,
        authUrl: "/sign-in",
      });
    }

    const document = await docs.documents.create({
      requestBody: {
        title: `WashBizHub - ${title}`,
      },
    });

    const documentId = document.data.documentId!;

    const requests: any[] = [];
    let currentIndex = 1;

    requests.push({
      insertText: {
        location: { index: currentIndex },
        text: title + "\n",
      },
    });
    const titleEnd = currentIndex + title.length;
    requests.push({
      updateParagraphStyle: {
        range: { startIndex: currentIndex, endIndex: titleEnd + 1 },
        paragraphStyle: {
          namedStyleType: "HEADING_1",
          alignment: "CENTER",
        },
        fields: "namedStyleType,alignment",
      },
    });
    requests.push({
      updateTextStyle: {
        range: { startIndex: currentIndex, endIndex: titleEnd },
        textStyle: {
          bold: true,
          fontSize: { magnitude: 24, unit: "PT" },
          foregroundColor: {
            color: { rgbColor: { red: 0.039, green: 0.086, blue: 0.157 } },
          },
        },
        fields: "bold,fontSize,foregroundColor",
      },
    });
    currentIndex = titleEnd + 1;

    const templateLabel = templateType.charAt(0).toUpperCase() + templateType.slice(1);
    const dateStr = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const subtitleText = `${templateLabel} Report | ${dateStr}\n\n`;
    requests.push({
      insertText: {
        location: { index: currentIndex },
        text: subtitleText,
      },
    });
    requests.push({
      updateTextStyle: {
        range: { startIndex: currentIndex, endIndex: currentIndex + subtitleText.length },
        textStyle: {
          italic: true,
          fontSize: { magnitude: 11, unit: "PT" },
          foregroundColor: {
            color: { rgbColor: { red: 0.4, green: 0.4, blue: 0.4 } },
          },
        },
        fields: "italic,fontSize,foregroundColor",
      },
    });
    currentIndex += subtitleText.length;

    if (content.executiveSummary) {
      const summaryHeading = "Executive Summary\n";
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: summaryHeading,
        },
      });
      requests.push({
        updateParagraphStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + summaryHeading.length },
          paragraphStyle: { namedStyleType: "HEADING_2" },
          fields: "namedStyleType",
        },
      });
      requests.push({
        updateTextStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + summaryHeading.length - 1 },
          textStyle: {
            bold: true,
            foregroundColor: {
              color: { rgbColor: { red: 0.784, green: 0.651, blue: 0.38 } },
            },
          },
          fields: "bold,foregroundColor",
        },
      });
      currentIndex += summaryHeading.length;

      const summaryContent = content.executiveSummary + "\n\n";
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: summaryContent,
        },
      });
      currentIndex += summaryContent.length;
    }

    if (content.metrics && content.metrics.length > 0) {
      const metricsHeading = "Key Metrics\n";
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: metricsHeading,
        },
      });
      requests.push({
        updateParagraphStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + metricsHeading.length },
          paragraphStyle: { namedStyleType: "HEADING_2" },
          fields: "namedStyleType",
        },
      });
      requests.push({
        updateTextStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + metricsHeading.length - 1 },
          textStyle: {
            bold: true,
            foregroundColor: {
              color: { rgbColor: { red: 0.784, green: 0.651, blue: 0.38 } },
            },
          },
          fields: "bold,foregroundColor",
        },
      });
      currentIndex += metricsHeading.length;

      for (const metric of content.metrics) {
        const metricLine = `• ${metric.label}: ${metric.value}\n`;
        requests.push({
          insertText: {
            location: { index: currentIndex },
            text: metricLine,
          },
        });

        const labelEnd = currentIndex + 2 + metric.label.length + 1;
        requests.push({
          updateTextStyle: {
            range: { startIndex: currentIndex + 2, endIndex: labelEnd },
            textStyle: { bold: true },
            fields: "bold",
          },
        });
        currentIndex += metricLine.length;
      }
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: "\n",
        },
      });
      currentIndex += 1;
    }

    if (content.findings && content.findings.length > 0) {
      const findingsHeading = "Detailed Findings\n";
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: findingsHeading,
        },
      });
      requests.push({
        updateParagraphStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + findingsHeading.length },
          paragraphStyle: { namedStyleType: "HEADING_2" },
          fields: "namedStyleType",
        },
      });
      requests.push({
        updateTextStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + findingsHeading.length - 1 },
          textStyle: {
            bold: true,
            foregroundColor: {
              color: { rgbColor: { red: 0.784, green: 0.651, blue: 0.38 } },
            },
          },
          fields: "bold,foregroundColor",
        },
      });
      currentIndex += findingsHeading.length;

      for (let i = 0; i < content.findings.length; i++) {
        const findingLine = `${i + 1}. ${content.findings[i]}\n`;
        requests.push({
          insertText: {
            location: { index: currentIndex },
            text: findingLine,
          },
        });
        currentIndex += findingLine.length;
      }
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: "\n",
        },
      });
      currentIndex += 1;
    }

    if (content.sections && content.sections.length > 0) {
      for (const section of content.sections) {
        const sectionHeading = section.heading + "\n";
        requests.push({
          insertText: {
            location: { index: currentIndex },
            text: sectionHeading,
          },
        });
        requests.push({
          updateParagraphStyle: {
            range: { startIndex: currentIndex, endIndex: currentIndex + sectionHeading.length },
            paragraphStyle: { namedStyleType: "HEADING_3" },
            fields: "namedStyleType",
          },
        });
        requests.push({
          updateTextStyle: {
            range: { startIndex: currentIndex, endIndex: currentIndex + sectionHeading.length - 1 },
            textStyle: { bold: true },
            fields: "bold",
          },
        });
        currentIndex += sectionHeading.length;

        const sectionContent = section.content + "\n\n";
        requests.push({
          insertText: {
            location: { index: currentIndex },
            text: sectionContent,
          },
        });
        currentIndex += sectionContent.length;
      }
    }

    if (content.rawData && Object.keys(content.rawData).length > 0) {
      const dataHeading = "Raw Data\n";
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: dataHeading,
        },
      });
      requests.push({
        updateParagraphStyle: {
          range: { startIndex: currentIndex, endIndex: currentIndex + dataHeading.length },
          paragraphStyle: { namedStyleType: "HEADING_2" },
          fields: "namedStyleType",
        },
      });
      currentIndex += dataHeading.length;

      for (const [key, value] of Object.entries(content.rawData)) {
        const formattedKey = key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());
        const formattedValue = typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
        const dataLine = `${formattedKey}: ${formattedValue}\n`;
        requests.push({
          insertText: {
            location: { index: currentIndex },
            text: dataLine,
          },
        });
        currentIndex += dataLine.length;
      }
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: "\n",
        },
      });
      currentIndex += 1;
    }

    const dividerLine = "─".repeat(50) + "\n";
    requests.push({
      insertText: {
        location: { index: currentIndex },
        text: dividerLine,
      },
    });
    currentIndex += dividerLine.length;

    const footerText = `Generated by WashBizHub.com\nYour Laundromat Business Intelligence Platform\n${new Date().toLocaleString()}`;
    requests.push({
      insertText: {
        location: { index: currentIndex },
        text: footerText,
      },
    });
    requests.push({
      updateTextStyle: {
        range: { startIndex: currentIndex, endIndex: currentIndex + footerText.length },
        textStyle: {
          italic: true,
          fontSize: { magnitude: 9, unit: "PT" },
          foregroundColor: {
            color: { rgbColor: { red: 0.5, green: 0.5, blue: 0.5 } },
          },
        },
        fields: "italic,fontSize,foregroundColor",
      },
    });
    requests.push({
      updateParagraphStyle: {
        range: { startIndex: currentIndex, endIndex: currentIndex + footerText.length },
        paragraphStyle: { alignment: "CENTER" },
        fields: "alignment",
      },
    });

    await docs.documents.batchUpdate({
      documentId,
      requestBody: { requests },
    });

    const documentUrl = `https://docs.google.com/document/d/${documentId}/edit`;


    return res.json({
      success: true,
      documentUrl,
      documentId,
      templateType,
    });
  } catch (error: unknown) {
    console.error("Google Docs export error:", error);
    return res.status(500).json({
      success: false,
      error: getErrorMessage(error) || "Failed to export to Google Docs",
    });
  }
});

router.get("/auth-status", async (req, res) => {
  try {
    const hasGoogleClientId = !!process.env.GOOGLE_CLIENT_ID;
    const hasGoogleClientSecret = !!process.env.GOOGLE_CLIENT_SECRET;

    const accessToken = await getAccessToken();
    const isConnected = !!accessToken;

    return res.json({
      success: true,
      configured: hasGoogleClientId && hasGoogleClientSecret,
      connected: isConnected,
      authUrl: "/sign-in",
      features: {
        sheets: isConnected,
        docs: isConnected,
        drive: isConnected,
      },
    });
  } catch (error: unknown) {
    console.error("Google auth status check error:", error);
    return res.json({
      success: false,
      configured: false,
      connected: false,
      error: getErrorMessage(error),
    });
  }
});

const bulkExportProgress: Record<string, {
  status: "idle" | "running" | "complete" | "error";
  total: number;
  processed: number;
  folderId?: string;
  folderUrl?: string;
  spreadsheetUrl?: string;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}> = {};

router.get("/bulk-export/preview", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const posts = await db.select({
      id: blogPosts.id,
      title: blogPosts.title,
      category: blogPosts.category,
      status: blogPosts.status,
    }).from(blogPosts);

    const categories: Record<string, number> = {};
    let published = 0, draft = 0, archived = 0;
    posts.forEach(p => {
      categories[p.category || "uncategorized"] = (categories[p.category || "uncategorized"] || 0) + 1;
      if (p.status === "published") published++;
      else if (p.status === "draft") draft++;
      else archived++;
    });

    return res.json({
      success: true,
      summary: {
        totalPosts: posts.length,
        published,
        draft,
        archived,
        categories: Object.entries(categories)
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => ({ name, count })),
      },
    });
  } catch (error: unknown) {
    return res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

router.get("/bulk-export/progress", isAuthenticated, isAdmin, async (req, res) => {
  const userId = (req as any).user?.id || "default";
  return res.json({ success: true, progress: bulkExportProgress[userId] || { status: "idle", total: 0, processed: 0 } });
});

router.post("/bulk-export/to-sheets", isAuthenticated, isAdmin, rateLimitMiddleware(2, 300000, "bulkexport-sheets"), async (req, res) => {
  const userId = (req as any).user?.id || "default";

  try {
    const sheets = await getGoogleSheetsClient();
    if (!sheets) {
      return res.status(401).json({ success: false, error: "Google Sheets not connected" });
    }

    bulkExportProgress[userId] = { status: "running", total: 0, processed: 0, startedAt: new Date().toISOString() };

    const posts = await db.select().from(blogPosts).orderBy(desc(blogPosts.datePublished));
    bulkExportProgress[userId].total = posts.length;

    const headers = [
      "Title", "Slug", "Status", "Category", "Subcategory", "Author",
      "Date Published", "Meta Title", "Meta Description", "Excerpt",
      "Tags", "Views", "Featured", "URL", "Content (first 5000 chars)",
    ];

    const rows = posts.map((p, i) => {
      bulkExportProgress[userId].processed = i + 1;
      return [
        p.title || "",
        p.slug || "",
        p.status || "",
        p.category || "",
        p.subcategory || "",
        p.authorName || "",
        p.datePublished ? new Date(p.datePublished).toISOString().split("T")[0] : "",
        p.metaTitle || "",
        p.metaDescription || "",
        p.excerpt || "",
        Array.isArray(p.tags) ? (p.tags as string[]).join(", ") : "",
        String(p.views || 0),
        p.featured ? "Yes" : "No",
        `https://washbizhub.com/blog/${p.slug}`,
        (p.content || "").substring(0, 5000),
      ];
    });

    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: {
        properties: { title: `WashBizHub — All Blog Posts Export (${new Date().toLocaleDateString()})` },
        sheets: [{
          properties: {
            sheetId: 0,
            title: "Blog Posts",
            gridProperties: {
              rowCount: Math.max(100, rows.length + 10),
              columnCount: headers.length + 2,
              frozenRowCount: 1,
            },
          },
        }],
      },
    });

    const spreadsheetId = spreadsheet.data.spreadsheetId!;

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "'Blog Posts'!A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [headers, ...rows] },
    });

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            repeatCell: {
              range: { sheetId: 0, startRowIndex: 0, endRowIndex: 1 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.04, green: 0.09, blue: 0.16 },
                  textFormat: { bold: true, foregroundColor: { red: 0.78, green: 0.65, blue: 0.38 }, fontSize: 11 },
                },
              },
              fields: "userEnteredFormat(backgroundColor,textFormat)",
            },
          },
          {
            autoResizeDimensions: {
              dimensions: { sheetId: 0, dimension: "COLUMNS", startIndex: 0, endIndex: Math.min(headers.length, 14) },
            },
          },
        ],
      },
    });

    const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    bulkExportProgress[userId] = {
      status: "complete",
      total: posts.length,
      processed: posts.length,
      spreadsheetUrl,
      completedAt: new Date().toISOString(),
      startedAt: bulkExportProgress[userId].startedAt,
    };

    return res.json({ success: true, spreadsheetUrl, totalExported: posts.length });
  } catch (error: unknown) {
    console.error("Bulk export to sheets error:", error);
    bulkExportProgress[userId] = { status: "error", total: 0, processed: 0, error: getErrorMessage(error) };
    return res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

router.post("/bulk-export/to-drive", isAuthenticated, isAdmin, rateLimitMiddleware(1, 600000, "bulkexport-drive"), async (req, res) => {
  const userId = (req as any).user?.id || "default";

  try {
    const drive = await getGoogleDriveClient();
    if (!drive) {
      return res.status(401).json({ success: false, error: "Google Drive not connected" });
    }

    const { categories: selectedCategories, includeContent = true } = req.body || {};

    const posts = await db.select().from(blogPosts).orderBy(desc(blogPosts.datePublished));
    const filteredPosts = selectedCategories?.length
      ? posts.filter(p => selectedCategories.includes(p.category))
      : posts;

    bulkExportProgress[userId] = { status: "running", total: filteredPosts.length, processed: 0, startedAt: new Date().toISOString() };

    res.json({ success: true, message: "Export started", total: filteredPosts.length });

    const rootFolder = await drive.files.create({
      requestBody: {
        name: `WashBizHub Export — ${new Date().toLocaleDateString()}`,
        mimeType: "application/vnd.google-apps.folder",
      },
      fields: "id, webViewLink",
    });
    const rootFolderId = rootFolder.data.id!;
    bulkExportProgress[userId].folderId = rootFolderId;
    bulkExportProgress[userId].folderUrl = rootFolder.data.webViewLink || `https://drive.google.com/drive/folders/${rootFolderId}`;

    const categoryFolders: Record<string, string> = {};

    for (let i = 0; i < filteredPosts.length; i++) {
      const post = filteredPosts[i];
      const cat = post.category || "uncategorized";

      try {
        if (!categoryFolders[cat]) {
          const catFolder = await drive.files.create({
            requestBody: {
              name: cat.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
              mimeType: "application/vnd.google-apps.folder",
              parents: [rootFolderId],
            },
            fields: "id",
          });
          categoryFolders[cat] = catFolder.data.id!;
        }

        if (includeContent) {
          const htmlContent = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${post.title}</title>
<style>body{font-family:Georgia,serif;max-width:800px;margin:40px auto;padding:0 20px;color:#333;line-height:1.7}
h1{color:#0A1628;border-bottom:2px solid #C8A661;padding-bottom:10px}
.meta{color:#666;font-size:14px;margin-bottom:30px}
.meta span{margin-right:15px}</style></head>
<body>
<h1>${post.title}</h1>
<div class="meta">
<span>Author: ${post.authorName || "WashBizHub"}</span>
<span>Published: ${post.datePublished ? new Date(post.datePublished).toLocaleDateString() : "N/A"}</span>
<span>Category: ${cat}</span>
<span>URL: https://washbizhub.com/blog/${post.slug}</span>
</div>
${post.content || "<p>No content</p>"}
<hr>
<p style="color:#999;font-size:12px">Exported from WashBizHub.com on ${new Date().toLocaleDateString()}</p>
</body></html>`;

          const stream = new Readable();
          stream.push(htmlContent);
          stream.push(null);

          await drive.files.create({
            requestBody: {
              name: `${post.title?.substring(0, 100) || "Untitled"}`,
              mimeType: "application/vnd.google-apps.document",
              parents: [categoryFolders[cat]],
            },
            media: {
              mimeType: "text/html",
              body: stream,
            },
          });
        } else {
          const metaContent = `Title: ${post.title}\nSlug: ${post.slug}\nCategory: ${cat}\nAuthor: ${post.authorName}\nPublished: ${post.datePublished}\nURL: https://washbizhub.com/blog/${post.slug}\nExcerpt: ${post.excerpt}\nMeta Title: ${post.metaTitle}\nMeta Description: ${post.metaDescription}\nTags: ${Array.isArray(post.tags) ? (post.tags as string[]).join(", ") : ""}`;

          const stream = new Readable();
          stream.push(metaContent);
          stream.push(null);

          await drive.files.create({
            requestBody: {
              name: `${post.title?.substring(0, 100) || "Untitled"}.txt`,
              parents: [categoryFolders[cat]],
            },
            media: {
              mimeType: "text/plain",
              body: stream,
            },
          });
        }

        bulkExportProgress[userId].processed = i + 1;

        if (i % 10 === 0 && i > 0) {
          await new Promise(r => setTimeout(r, 500));
        }
      } catch (fileError: unknown) {
        console.error(`Failed to export post "${post.title}":`, getErrorMessage(fileError));
      }
    }

    bulkExportProgress[userId].status = "complete";
    bulkExportProgress[userId].completedAt = new Date().toISOString();
  } catch (error: unknown) {
    console.error("Bulk export to drive error:", error);
    bulkExportProgress[userId] = { status: "error", total: 0, processed: 0, error: getErrorMessage(error) };
  }
});

export default router;
