/**
 * SiteScore AI Narrative Service
 *
 * Generates use-case-aware investor-grade narrative explaining
 * why an address scored what it did. Falls back gracefully if
 * the AI provider is unavailable.
 */

import { aiProviderService } from "./ai-providers";
import type { UseCaseConfig } from "./sitescore-use-cases";

export interface SiteScoreNarrative {
  summary: string; // 1-paragraph investor summary
  strengths: string[]; // top 3
  watchOuts: string[]; // top 3
  validateOnSite: string[]; // 3 concrete things to check before signing
}

interface NarrativeInput {
  address: string;
  useCase: UseCaseConfig;
  overallScore: number;
  grade: string;
  subscores: Record<string, number>;
  facts: {
    population?: number;
    medianIncome?: number;
    daytimePopulation?: number;
    daytimeBoostRatio?: number;
    competitorsWithin1Mi?: number;
    competitorsWithin3Mi?: number;
    avgCompetitorRating?: number;
    walkScore?: number;
    transitScore?: number;
    floodRiskLabel?: string;
    overallRiskLabel?: string;
    fairMarketRent2BR?: number;
    utilityRatePerKwh?: number;
    sunshineHours?: number;
  };
}

export async function generateNarrative(input: NarrativeInput): Promise<SiteScoreNarrative> {
  const factsBlock = formatFactsBlock(input.facts);

  const prompt = `You are an investor-grade site-selection analyst for SiteScore (powered by WashBizHub).

Subject site: "${input.address}"
Business use case: ${input.useCase.label} — ${input.useCase.description}
SiteScore: ${input.overallScore.toFixed(1)} / 100  (Grade ${input.grade})
Narrative focus for this vertical: ${input.useCase.narrativeFocus}

DATA AVAILABLE:
${factsBlock}

SUBSCORES (0-100):
${Object.entries(input.subscores).map(([k, v]) => `  ${k}: ${v.toFixed(1)}`).join("\n")}

Return STRICT JSON with this exact shape:
{
  "summary": "<one paragraph, 60-90 words, investor-grade. State whether the site is a buy / pass / conditional and why, grounded in the data.>",
  "strengths": ["<3 specific data-driven strengths, ≤22 words each>"],
  "watchOuts": ["<3 specific risks or gaps, ≤22 words each>"],
  "validateOnSite": ["<3 concrete things to verify in person before signing a lease, ≤18 words each>"]
}

Rules:
- Be specific. Cite numbers from the DATA AVAILABLE block. No fluff.
- No emojis. No markdown. JSON only.
- Use grades A, B, C, or "Needs Work" — never D or F.
- If data is missing for a factor, say so honestly rather than inventing.`;

  try {
    const resp = await aiProviderService.generateWithFallback("anthropic", [{ role: "user", content: prompt }]);
    const text = (resp.content || "").trim();
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in AI response");
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
    return {
      summary: String(parsed.summary || fallbackSummary(input)),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3).map(String) : fallbackStrengths(input),
      watchOuts: Array.isArray(parsed.watchOuts) ? parsed.watchOuts.slice(0, 3).map(String) : fallbackWatchOuts(input),
      validateOnSite: Array.isArray(parsed.validateOnSite)
        ? parsed.validateOnSite.slice(0, 3).map(String)
        : fallbackValidate(input),
    };
  } catch (e: any) {
    console.error("[sitescore-narrative] AI fallback:", e?.message || e);
    return {
      summary: fallbackSummary(input),
      strengths: fallbackStrengths(input),
      watchOuts: fallbackWatchOuts(input),
      validateOnSite: fallbackValidate(input),
    };
  }
}

function formatFactsBlock(f: NarrativeInput["facts"]): string {
  const lines: string[] = [];
  if (f.population != null) lines.push(`  Residential population (tract): ${f.population.toLocaleString()}`);
  if (f.medianIncome != null) lines.push(`  Median household income: $${f.medianIncome.toLocaleString()}`);
  if (f.daytimePopulation != null) lines.push(`  Daytime population: ${f.daytimePopulation.toLocaleString()}`);
  if (f.daytimeBoostRatio != null)
    lines.push(`  Daytime / residential ratio: ${f.daytimeBoostRatio.toFixed(2)}x`);
  if (f.competitorsWithin1Mi != null) lines.push(`  Competitors within 1 mi: ${f.competitorsWithin1Mi}`);
  if (f.competitorsWithin3Mi != null) lines.push(`  Competitors within 3 mi: ${f.competitorsWithin3Mi}`);
  if (f.avgCompetitorRating != null) lines.push(`  Avg competitor Google rating: ${f.avgCompetitorRating.toFixed(1)}/5`);
  if (f.walkScore != null) lines.push(`  Walk score: ${f.walkScore}/100`);
  if (f.transitScore != null) lines.push(`  Transit score: ${f.transitScore}/100`);
  if (f.floodRiskLabel) lines.push(`  Flood risk: ${f.floodRiskLabel}`);
  if (f.overallRiskLabel) lines.push(`  FEMA overall hazard: ${f.overallRiskLabel}`);
  if (f.fairMarketRent2BR != null) lines.push(`  HUD 2BR Fair Market Rent: $${f.fairMarketRent2BR}/mo`);
  if (f.utilityRatePerKwh != null)
    lines.push(`  Electricity rate: $${f.utilityRatePerKwh.toFixed(3)}/kWh`);
  if (f.sunshineHours != null) lines.push(`  Annual sunshine hours: ${f.sunshineHours}`);
  return lines.join("\n") || "  (limited data available)";
}

function fallbackSummary(input: NarrativeInput): string {
  const verdict =
    input.overallScore >= 70
      ? "Strong opportunity"
      : input.overallScore >= 55
      ? "Conditional — review watch-outs before committing"
      : "Significant headwinds — proceed with caution";
  return `${verdict}. SiteScore of ${input.overallScore.toFixed(
    1
  )} (Grade ${input.grade}) for a ${input.useCase.label.toLowerCase()} at this address. Data coverage was sufficient to generate a directional read; verify the on-site items below before committing capital.`;
}

function fallbackStrengths(input: NarrativeInput): string[] {
  const out: string[] = [];
  const top = Object.entries(input.subscores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  for (const [name, val] of top) {
    out.push(`${humanize(name)} scores ${val.toFixed(0)}/100 — above-average signal for this vertical.`);
  }
  return out;
}

function fallbackWatchOuts(input: NarrativeInput): string[] {
  const out: string[] = [];
  const bottom = Object.entries(input.subscores)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3);
  for (const [name, val] of bottom) {
    out.push(`${humanize(name)} only ${val.toFixed(0)}/100 — material drag on the overall score.`);
  }
  return out;
}

function fallbackValidate(input: NarrativeInput): string[] {
  return [
    "Drive the area at peak hours for the vertical — confirm real foot/car traffic.",
    "Verify lease terms, NNN exposure, and any anchor-tenant departures.",
    "Walk competitor sites within 1 mi; assess their actual customer flow.",
  ];
}

function humanize(key: string): string {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}
