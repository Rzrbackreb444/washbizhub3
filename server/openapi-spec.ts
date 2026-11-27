/**
 * OpenAPI 3.0 spec for the WashBizHub public API surface, plus a Scalar
 * documentation page served at /api/docs.
 *
 * The spec is generated statically (no runtime introspection) so it's safe
 * to expose without leaking internal route info.
 */

import type { Express, Request, Response } from "express";

const PUBLIC_BASE = process.env.PUBLIC_API_BASE_URL || "https://washbizhub.com";

const VERTICALS = [
  "restaurant", "retail", "coffee", "gym", "daycare",
  "dispensary", "real_estate", "salon", "laundromat", "general",
];

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "WashBizHub SiteScore + CLEANBI API",
    version: "1.0.0",
    description: [
      "Score any US address for any business vertical, or perform full",
      "laundromat-specific CLEANBI analysis.",
      "",
      "**Authentication:** all `/v1/*` endpoints require `Authorization: Bearer <api_key>`.",
      "Get a key at https://washbizhub.com/widget (free demo) or",
      "https://washbizhub.com/api/pricing (paid tiers).",
      "",
      "**Free embeddable widget:** `GET /api/widget/cleanbi` — no `Authorization` header,",
      "use the `key` query param. Demo key is rate-limited to 50 req / IP / day.",
    ].join("\n"),
    contact: { name: "WashBizHub Support", email: "support@washbizhub.com", url: "https://washbizhub.com" },
    license: { name: "Commercial", url: "https://washbizhub.com/terms" },
  },
  servers: [{ url: PUBLIC_BASE, description: "Production" }],
  tags: [
    { name: "SiteScore", description: "Horizontal site-scoring for any vertical" },
    { name: "CLEANBI", description: "Laundromat-specific intelligence" },
    { name: "Widget", description: "Free embeddable score card (no auth)" },
    { name: "Checkout", description: "Self-service API key purchase" },
    { name: "Meta", description: "Health, discovery, and pricing" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "API Key" },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["error", "message"],
        properties: {
          error: { type: "string", example: "validation_error" },
          message: { type: "string" },
          details: { type: "array", items: { type: "object" } },
        },
      },
      Grade: { type: "string", enum: ["A", "B", "C", "Needs Work"] },
      UseCase: { type: "string", enum: VERTICALS },
      SiteScoreInput: {
        type: "object",
        required: ["address"],
        properties: {
          address: { type: "string", example: "3400 N Lincoln Ave, Chicago, IL 60657" },
          useCase: { $ref: "#/components/schemas/UseCase", default: "general" },
        },
      },
      SiteScoreSubscores: {
        type: "object",
        properties: {
          demographics: { type: "number" },
          daytimePopulation: { type: "number" },
          competition: { type: "number" },
          walkability: { type: "number" },
          risk: { type: "number" },
          leaseAffordability: { type: "number" },
          energyCost: { type: "number" },
          visibilityAccess: { type: "number" },
        },
      },
      SiteScoreScoreResponse: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          data: {
            type: "object",
            properties: {
              address: { type: "string" },
              coordinates: {
                type: "object",
                properties: { lat: { type: "number" }, lng: { type: "number" } },
              },
              useCase: { $ref: "#/components/schemas/UseCase" },
              useCaseLabel: { type: "string" },
              score: { type: "number", minimum: 0, maximum: 100 },
              grade: { $ref: "#/components/schemas/Grade" },
              gradeColor: { type: "string", example: "#22C55E" },
              confidence: { type: "string", enum: ["high", "medium", "low"] },
              confidenceInterval: {
                type: "object",
                properties: {
                  low: { type: "number" },
                  high: { type: "number" },
                  confidence: { type: "string" },
                },
              },
              dataCoverage: { type: "number", minimum: 0, maximum: 100 },
              subscores: { $ref: "#/components/schemas/SiteScoreSubscores" },
            },
          },
          credits: { type: "object", properties: { used: { type: "integer" } } },
          poweredBy: { type: "string", example: "SiteScore by WashBizHub" },
          generatedAt: { type: "string", format: "date-time" },
          cached: { type: "boolean" },
        },
      },
      WidgetResponse: {
        type: "object",
        properties: {
          grade: { $ref: "#/components/schemas/Grade" },
          score: { type: "number" },
          gradeColor: { type: "string" },
          opportunityLevel: { type: "string", example: "Good Potential" },
          address: { type: "string" },
          strengths: {
            type: "array",
            items: { type: "object", properties: { label: { type: "string" } } },
          },
          useCase: { $ref: "#/components/schemas/UseCase" },
          subscores: { $ref: "#/components/schemas/SiteScoreSubscores" },
          confidenceLevel: { type: "string" },
          dataCoverage: { type: "number" },
          narrativeHeadline: { type: "string" },
          cached: { type: "boolean" },
          poweredBy: { type: "string", example: "SiteScore by WashBizHub" },
          generatedAt: { type: "string", format: "date-time" },
        },
      },
      CheckoutRequest: {
        type: "object",
        required: ["tier", "email"],
        properties: {
          tier: { type: "string", enum: ["starter", "professional", "enterprise"] },
          email: { type: "string", format: "email" },
          businessName: { type: "string" },
        },
      },
      CheckoutResponse: {
        type: "object",
        properties: {
          checkoutUrl: { type: "string", format: "uri" },
          sessionId: { type: "string" },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/v1/healthcheck": {
      get: {
        tags: ["Meta"],
        summary: "Service health",
        security: [],
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    version: { type: "string" },
                    timestamp: { type: "string", format: "date-time" },
                    service: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/v1/sitescore/use-cases": {
      get: {
        tags: ["SiteScore", "Meta"],
        summary: "List supported business verticals",
        security: [],
        responses: {
          200: {
            description: "Use case list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    useCases: {
                      type: "array",
                      items: { type: "object", properties: { id: { $ref: "#/components/schemas/UseCase" } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/v1/sitescore/score": {
      post: {
        tags: ["SiteScore"],
        summary: "Lightweight site score (1 credit)",
        description:
          "Returns the headline grade, 0-100 score, 8-axis subscores, and confidence interval for any US address × vertical. 24h Redis cache.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SiteScoreInput" },
              example: { address: "3400 N Lincoln Ave, Chicago, IL 60657", useCase: "laundromat" },
            },
          },
        },
        responses: {
          200: {
            description: "Score computed",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SiteScoreScoreResponse" } } },
          },
          400: { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          401: { description: "Missing/invalid API key", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          403: { description: "Permission denied", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          422: { description: "Address not geocodable", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          429: { description: "Rate limit exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/sitescore/analyze": {
      post: {
        tags: ["SiteScore"],
        summary: "Full SiteScore report (3 credits)",
        description:
          "Returns the complete report — every fact (demographics, competition, walkability, risk, lease, energy, visibility), AI narrative, anchor tenants, data gaps, and hard-rule flags. 24h Redis cache.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SiteScoreInput" },
              example: { address: "3400 N Lincoln Ave, Chicago, IL 60657", useCase: "coffee" },
            },
          },
        },
        responses: {
          200: { description: "Full report" },
          400: { description: "Validation error" },
          401: { description: "Missing/invalid API key" },
          403: { description: "Permission denied" },
          422: { description: "Address not geocodable" },
          429: { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/v1/cleanbi/score": {
      post: {
        tags: ["CLEANBI"],
        summary: "Quick CLEANBI score for a laundromat location (1 credit)",
        description: "Location-only score from demographics + competition. For full 17-factor analysis with operating inputs, use /cleanbi/analyze.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SiteScoreInput" },
              example: { address: "200 30th Street, Newport Beach, CA" },
            },
          },
        },
        responses: { 200: { description: "Score computed" }, 401: { description: "Auth" }, 422: { description: "Bad address" } },
      },
    },
    "/api/v1/cleanbi/analyze": {
      post: {
        tags: ["CLEANBI"],
        summary: "Full 17-factor CLEANBI analysis (5 credits)",
        description: "Accepts optional financial / lease / equipment / utilities inputs to produce the complete weighted score. inputCompleteness in the response tells you which sections were estimated vs verified.",
        responses: { 200: { description: "Full analysis" }, 401: { description: "Auth" }, 422: { description: "Bad address" } },
      },
    },
    "/api/v1/cleanbi/competitors": {
      get: {
        tags: ["CLEANBI"],
        summary: "Nearby laundromat competitors (2 credits)",
        parameters: [
          { name: "address", in: "query", schema: { type: "string" } },
          { name: "lat", in: "query", schema: { type: "number" } },
          { name: "lng", in: "query", schema: { type: "number" } },
        ],
        responses: { 200: { description: "Competitor list" } },
      },
    },
    "/api/v1/cleanbi/demographics": {
      get: {
        tags: ["CLEANBI"],
        summary: "Census demographics for an address (2 credits)",
        parameters: [{ name: "address", in: "query", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "Demographics" } },
      },
    },
    "/api/widget/cleanbi": {
      get: {
        tags: ["Widget"],
        summary: "Free embeddable score card",
        description:
          "No `Authorization` header — use `key` query param. Demo key (`key=demo`) is limited to 50 / IP / day and 1000 global / day. Designed for iframe embedding (320×420px).",
        security: [],
        parameters: [
          { name: "address", in: "query", required: true, schema: { type: "string" } },
          { name: "key", in: "query", required: true, schema: { type: "string", default: "demo" } },
          { name: "useCase", in: "query", schema: { $ref: "#/components/schemas/UseCase" } },
        ],
        responses: {
          200: { description: "Score card", content: { "application/json": { schema: { $ref: "#/components/schemas/WidgetResponse" } } } },
          401: { description: "Bad API key" },
          422: { description: "Bad address" },
          429: { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/v1/sitescore/checkout": {
      post: {
        tags: ["Checkout"],
        summary: "Self-serve Stripe checkout for an API key plan",
        security: [],
        description:
          "Creates a Stripe Checkout session for one of three monthly plans. On success, a tenant + active API key are auto-provisioned and emailed to the buyer.\n\n• starter $149/mo — 1k req/day, 10k/mo, sitescore:* permissions\n• professional $249/mo — 5k/day, 50k/mo, + cleanbi:score + cleanbi:demographics\n• enterprise $699/mo — 20k/day, 200k/mo, all permissions",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CheckoutRequest" },
              example: { tier: "starter", email: "broker@example.com", businessName: "Acme Realty" },
            },
          },
        },
        responses: {
          200: { description: "Checkout URL", content: { "application/json": { schema: { $ref: "#/components/schemas/CheckoutResponse" } } } },
          400: { description: "Validation error" },
          500: { description: "Stripe unavailable" },
        },
      },
    },
  },
} as const;

const SCALAR_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WashBizHub API — SiteScore + CLEANBI</title>
  <meta name="description" content="Score any US address for any business vertical, or run laundromat-specific CLEANBI analysis. Bearer-token auth, atomic quotas, 24h cache." />
  <link rel="icon" href="/favicon.ico" />
  <style>body { margin: 0; }</style>
</head>
<body>
  <script id="api-reference" data-url="/api/openapi.json"></script>
  <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
</body>
</html>`;

export function registerOpenApiRoutes(app: Express): void {
  app.get("/api/openapi.json", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(openApiSpec);
  });

  app.get("/api/docs", (_req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.send(SCALAR_HTML);
  });

  console.log("✅ OpenAPI spec at /api/openapi.json + Scalar docs at /api/docs");
}
