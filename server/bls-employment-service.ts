/**
 * BLS QCEW EMPLOYMENT SERVICE
 *
 * Free Bureau of Labor Statistics Quarterly Census of Employment and Wages
 * (QCEW) data — no API key, no rate limit issues at our volume.
 *
 * Strengthens the CLEANBI Growth & Stability factor with real local
 * employment trends instead of static defaults.
 *
 * Endpoint (CSV — BLS does not publish a JSON endpoint for QCEW):
 *   https://data.bls.gov/cew/data/api/{year}/{quarter}/area/{areaCode}.csv
 *
 * Area code = 5-digit county FIPS (e.g. "48201" for Harris County, TX).
 *
 * © 2025 WashBizHub. All Rights Reserved.
 */

import { cacheGet, cacheSet, generateCacheKey } from "./cleanbi-cache-layer";

export interface BLSEmploymentData {
  countyFips: string;
  totalEmployment: number;
  avgWeeklyWage: number;
  totalEstablishments: number;
  employmentChangeYoY: number | null; // percent, e.g. 2.4 means +2.4%
  wageChangeYoY: number | null;
  dataYear: number;
  dataQuarter: number;
  source: "bls_qcew";
}

const CACHE_TTL = 7 * 24 * 60 * 60; // 7 days

interface QCEWRow {
  area_fips: string;
  own_code: string;
  industry_code: string;
  agglvl_code: string;
  year: string;
  qtr: string;
  qtrly_estabs: number;
  month1_emplvl: number;
  month2_emplvl: number;
  month3_emplvl: number;
  avg_wkly_wage: number;
}

// Required column names — looked up from the CSV header row at parse time
// (rather than hard-coded indexes) so a future BLS column addition doesn't
// silently shift our reads.
const REQUIRED_COLS = [
  "area_fips",
  "own_code",
  "industry_code",
  "agglvl_code",
  "year",
  "qtr",
  "qtrly_estabs",
  "month1_emplvl",
  "month2_emplvl",
  "month3_emplvl",
  "avg_wkly_wage",
] as const;
type RequiredCol = (typeof REQUIRED_COLS)[number];

// In-memory cache of the most recently confirmed-good quarter. Lets us skip
// the walk-back loop entirely on subsequent counties in the same process.
let lastKnownGoodQuarter: { year: number; quarter: number } | null = null;

/**
 * Walk backwards from the most likely-published quarter. BLS publishes QCEW
 * with a ~6-9 month lag, so we try the inferred-recent quarter and step back
 * up to 5 quarters total.
 */
function getRecentQuarters(): Array<{ year: number; quarter: number }> {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12

  // Most recently published quarter is typically 2-3 quarters behind.
  let mostRecentYear = currentYear;
  let mostRecentQ = Math.ceil(currentMonth / 3) - 3;
  while (mostRecentQ <= 0) {
    mostRecentQ += 4;
    mostRecentYear -= 1;
  }

  const candidates: Array<{ year: number; quarter: number }> = [];
  let y = mostRecentYear;
  let q = mostRecentQ;
  for (let i = 0; i < 5; i++) {
    candidates.push({ year: y, quarter: q });
    q -= 1;
    if (q === 0) {
      q = 4;
      y -= 1;
    }
  }
  return candidates;
}

/**
 * Tiny CSV-line splitter for BLS QCEW. Fields are either quoted strings
 * ("36047") or bare numbers (74603) — no embedded commas inside fields.
 */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === '"') {
      const end = line.indexOf('"', i + 1);
      if (end === -1) {
        out.push(line.slice(i + 1));
        break;
      }
      out.push(line.slice(i + 1, end));
      i = end + 2; // skip past closing quote and following comma
    } else {
      const end = line.indexOf(",", i);
      if (end === -1) {
        out.push(line.slice(i));
        break;
      }
      out.push(line.slice(i, end));
      i = end + 1;
    }
  }
  return out;
}

function num(s: string | undefined): number {
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Build a column-name → index map from the CSV header row. Returns null if
 * any required column is missing (defensive against future BLS schema changes).
 */
function indexHeader(headerLine: string): Record<RequiredCol, number> | null {
  const cells = splitCsvLine(headerLine);
  const map = {} as Record<RequiredCol, number>;
  for (const col of REQUIRED_COLS) {
    const idx = cells.indexOf(col);
    if (idx === -1) {
      console.warn(`[BLS] Required column "${col}" not found in QCEW CSV header`);
      return null;
    }
    map[col] = idx;
  }
  return map;
}

/**
 * Fetch one quarter of QCEW data and return only the county-total row
 * (agglvl_code=70, own_code=0, industry_code=10). Returns null on miss.
 */
async function fetchCountyTotal(
  countyFips: string,
  year: number,
  quarter: number,
): Promise<QCEWRow | null> {
  const url = `https://data.bls.gov/cew/data/api/${year}/${quarter}/area/${countyFips}.csv`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": "WashBizHub-CLEANBI/1.0 (+https://washbizhub.com)",
      },
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;

  const text = await response.text();
  const lines = text.split(/\r?\n/);
  if (lines.length < 2) return null;

  const headerIdx = indexHeader(lines[0]);
  if (!headerIdx) return null;

  // Scan for the all-industries county-total row.
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cells = splitCsvLine(line);
    if (cells.length <= headerIdx.avg_wkly_wage) continue;
    if (
      cells[headerIdx.area_fips] === countyFips &&
      cells[headerIdx.agglvl_code] === "70" &&
      cells[headerIdx.own_code] === "0" &&
      cells[headerIdx.industry_code] === "10"
    ) {
      return {
        area_fips: cells[headerIdx.area_fips],
        own_code: cells[headerIdx.own_code],
        industry_code: cells[headerIdx.industry_code],
        agglvl_code: cells[headerIdx.agglvl_code],
        year: cells[headerIdx.year],
        qtr: cells[headerIdx.qtr],
        qtrly_estabs: num(cells[headerIdx.qtrly_estabs]),
        month1_emplvl: num(cells[headerIdx.month1_emplvl]),
        month2_emplvl: num(cells[headerIdx.month2_emplvl]),
        month3_emplvl: num(cells[headerIdx.month3_emplvl]),
        avg_wkly_wage: num(cells[headerIdx.avg_wkly_wage]),
      };
    }
  }
  return null;
}

function avgEmployment(row: QCEWRow): number {
  const months = [row.month1_emplvl, row.month2_emplvl, row.month3_emplvl].filter(
    (v) => v > 0,
  );
  if (months.length === 0) return 0;
  return Math.round(months.reduce((a, b) => a + b, 0) / months.length);
}

/**
 * Get employment data for a US county. Returns null if BLS has no data
 * (e.g. invalid FIPS, brand new county, or BLS site is down).
 */
export async function getEmploymentData(
  countyFips: string,
): Promise<BLSEmploymentData | null> {
  if (!countyFips || countyFips.length < 5) return null;
  const fips = countyFips.padStart(5, "0").slice(0, 5);

  const cacheKey = generateCacheKey("bls_qcew_v2", fips);
  const cached = await cacheGet<BLSEmploymentData>(cacheKey);
  if (cached) {
    console.log(`✅ BLS cache hit for ${fips}: ${cached.totalEmployment.toLocaleString()} jobs`);
    return cached;
  }

  // Walk backwards through recent quarters until we find data. After the first
  // successful fetch in this process, remember the quarter so subsequent county
  // lookups go straight there instead of repeating 5 likely-404 fetches.
  let candidates = getRecentQuarters();
  if (lastKnownGoodQuarter) {
    candidates = [lastKnownGoodQuarter, ...candidates.filter(
      (c) => c.year !== lastKnownGoodQuarter!.year || c.quarter !== lastKnownGoodQuarter!.quarter,
    )];
  }
  let current: QCEWRow | null = null;
  for (const { year, quarter } of candidates) {
    current = await fetchCountyTotal(fips, year, quarter);
    if (current) {
      lastKnownGoodQuarter = { year, quarter };
      break;
    }
  }

  if (!current) {
    console.warn(`[BLS] No QCEW data found for FIPS ${fips}`);
    return null;
  }

  const totalEmployment = avgEmployment(current);
  const avgWeeklyWage = current.avg_wkly_wage || 0;
  const totalEstablishments = current.qtrly_estabs || 0;
  const dataYear = parseInt(current.year, 10);
  const dataQuarter = parseInt(current.qtr, 10);

  // Year-over-year comparison: same quarter, one year earlier.
  let employmentChangeYoY: number | null = null;
  let wageChangeYoY: number | null = null;
  const yoy = await fetchCountyTotal(fips, dataYear - 1, dataQuarter);
  if (yoy) {
    const prevEmp = avgEmployment(yoy);
    if (prevEmp > 0 && totalEmployment > 0) {
      employmentChangeYoY = Math.round(((totalEmployment - prevEmp) / prevEmp) * 1000) / 10;
    }
    const prevWage = yoy.avg_wkly_wage || 0;
    if (prevWage > 0 && avgWeeklyWage > 0) {
      wageChangeYoY = Math.round(((avgWeeklyWage - prevWage) / prevWage) * 1000) / 10;
    }
  }

  const result: BLSEmploymentData = {
    countyFips: fips,
    totalEmployment,
    avgWeeklyWage,
    totalEstablishments,
    employmentChangeYoY,
    wageChangeYoY,
    dataYear,
    dataQuarter,
    source: "bls_qcew",
  };

  await cacheSet(cacheKey, result, CACHE_TTL);
  console.log(
    `✅ BLS QCEW for ${fips}: ${totalEmployment.toLocaleString()} jobs, ` +
      `$${avgWeeklyWage}/wk, YoY ${employmentChangeYoY ?? "n/a"}% ` +
      `(${dataYear}Q${dataQuarter})`,
  );
  return result;
}

/**
 * Map BLS employment trend to a 0-100 sub-score for the Growth factor.
 *
 * Calibration: county-wide all-industries QCEW employment typically moves
 * within ±2% YoY in established markets. We use a ×7 multiplier so that a
 * truly strong +3% YoY lands at ~71 (B grade) and a great +5% lands at ~85
 * (A grade) — without saturating the score on every modest growth quarter.
 */
export function employmentTrendToScore(employmentChangeYoY: number | null): number {
  if (employmentChangeYoY === null) return 50; // neutral when unknown
  const score = 50 + employmentChangeYoY * 7;
  return Math.max(0, Math.min(100, Math.round(score)));
}
