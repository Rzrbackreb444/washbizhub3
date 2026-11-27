/**
 * Type-aware JSON-LD schema validator — Enterprise Grade Hardened
 *
 * Checks each node in a @graph array against the required and recommended
 * fields defined by schema.org for that @type. Returns per-node pass/fail
 * with field-level detail so the admin can see exactly what's missing,
 * fully protected against malformed tags or parsing injections.
 */

export interface SchemaNodeResult {
  type: string | string[];
  id?: string;
  pass: boolean;
  missing: string[];
  warnings: string[];
}

export interface SchemaValidationResult {
  path: string;
  nodeCount: number;
  passCount: number;
  failCount: number;
  warnCount: number;
  results: SchemaNodeResult[];
  rawGraph: any[];
}

const REQUIRED_FIELDS: Record<string, string[]> = {
  Article:               ["headline", "author", "datePublished", "image"],
  BlogPosting:           ["headline", "author", "datePublished", "image"],
  NewsArticle:           ["headline", "author", "datePublished", "image"],
  VideoObject:           ["name", "description", "thumbnailUrl", "uploadDate"],
  HowTo:                 ["name", "step"],
  FAQPage:               ["mainEntity"],
  Product:               ["name"],
  SoftwareApplication:   ["name", "applicationCategory"],
  Service:               ["name"],
  LocalBusiness:         ["name", "address"],
  BreadcrumbList:        ["itemListElement"],
  WebPage:               ["name", "url"],
  WebSite:               ["name", "url"],
  Organization:          ["name", "url"],
  Person:                ["name"],
  RealEstateListing:     ["name", "description"],
  ItemList:              ["itemListElement"],
  Event:                 ["name", "startDate", "location"],
  Recipe:                ["name", "recipeIngredient", "recipeInstructions"],
};

const RECOMMENDED_FIELDS: Record<string, string[]> = {
  Article:             ["description", "dateModified", "wordCount"],
  BlogPosting:         ["description", "dateModified"],
  VideoObject:         ["contentUrl", "duration"],
  HowTo:               ["description", "totalTime"],
  Product:             ["description", "offers"],
  SoftwareApplication: ["offers", "operatingSystem"],
  Organization:        ["logo", "contactPoint"],
  LocalBusiness:       ["telephone"],
  WebPage:             ["description", "breadcrumb"],
};

function normalize(type: unknown): string[] {
  if (Array.isArray(type)) return type.filter((t) => typeof t === "string");
  if (typeof type === "string") return [type];
  return [];
}

function hasField(node: Record<string, unknown>, field: string): boolean {
  try {
    const parts = field.split(".");
    let cursor: unknown = node;
    for (const part of parts) {
      if (cursor == null || typeof cursor !== "object") return false;
      cursor = (cursor as Record<string, unknown>)[part];
    }
    if (cursor == null) return false;
    if (typeof cursor === "string" && cursor.trim() === "") return false;
    if (Array.isArray(cursor) && cursor.length === 0) return false;
    return true;
  } catch {
    return false;
  }
}

export function validateSchemaGraph(graph: any[]): SchemaNodeResult[] {
  if (!Array.isArray(graph)) return [];
  const results: SchemaNodeResult[] = [];

  for (const node of graph) {
    if (!node || typeof node !== "object" || Array.isArray(node)) continue;
    const types = normalize(node["@type"]);
    if (types.length === 0) continue;

    const missingSet = new Set<string>();
    const warnSet = new Set<string>();

    for (const type of types) {
      for (const field of REQUIRED_FIELDS[type] ?? []) {
        if (!hasField(node, field)) missingSet.add(field);
      }
      for (const field of RECOMMENDED_FIELDS[type] ?? []) {
        if (!hasField(node, field) && !missingSet.has(field)) warnSet.add(field);
      }
    }

    results.push({
      type: types.length === 1 ? types[0] : types,
      id: typeof node["@id"] === "string" ? node["@id"] : undefined,
      pass: missingSet.size === 0,
      missing: [...missingSet],
      warnings: [...warnSet],
    });
  }

  return results;
}

export function parseSchemaScriptTag(html: string): any[] {
  if (!html || typeof html !== "string") {
    throw new Error("Invalid or empty schema HTML input");
  }

  const cleaned = html
    .replace(/<script[^>]*>/gi, "")
    .replace(/<\/script>/gi, "")
    .replace(/\\u003c/g, "<")
    .trim();

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("Invalid JSON in schema block");
  }

  if (parsed && Array.isArray(parsed["@graph"])) {
    return parsed["@graph"];
  }
  if (Array.isArray(parsed)) {
    const flat: any[] = [];
    for (const p of parsed) {
      if (p && Array.isArray(p["@graph"])) flat.push(...p["@graph"]);
      else flat.push(p);
    }
    return flat;
  }
  return [parsed];
}

export function validateSchemaBundle(
  path: string,
  schemaHtml: string,
): SchemaValidationResult {
  let rawGraph: any[];
  try {
    rawGraph = parseSchemaScriptTag(schemaHtml);
  } catch (err: any) {
    return {
      path: path || "/",
      nodeCount: 0,
      passCount: 0,
      failCount: 1,
      warnCount: 0,
      results: [
        {
          type: "parse-error",
          pass: false,
          missing: [err?.message ?? "JSON parse error"],
          warnings: [],
        },
      ],
      rawGraph: [],
    };
  }

  const results = validateSchemaGraph(rawGraph);
  const passCount = results.filter((r) => r.pass).length;
  const failCount = results.filter((r) => !r.pass).length;
  const warnCount = results.reduce((n, r) => n + r.warnings.length, 0);

  return { path: path || "/", nodeCount: rawGraph.length, passCount, failCount, warnCount, results, rawGraph };
}