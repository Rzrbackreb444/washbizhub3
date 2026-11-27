/**
 * Vertical Expert Pack — Interface Contract
 *
 * Architectural pattern: SiteScore is the HORIZONTAL engine (8 universal
 * subscores any vertical can use — demographics, daytime, competition,
 * walkability, risk, lease, energy, visibility). A Vertical Expert Pack adds
 * 8-15 industry-specific factors (operations + finance + equipment) layered
 * on top, producing a unified A / B / C / Needs Work grade.
 *
 * The reference implementation is the LAUNDROMAT pack (CLEANBI's 17-factor
 * master formula). Other verticals (coffee, gym, restaurant, ...) implement
 * this same interface to reach laundromat-equivalent depth in their domain.
 *
 * NEVER fabricate benchmarks. Every range/threshold here must be sourced from
 * a citeable industry report (SCA, IBISWorld, NRA, BLS QCEW, BizBuySell, etc.)
 * — see `sources` field on each factor.
 */
import type { UseCaseId } from "../sitescore-use-cases";
import type { SiteScoreReport } from "../sitescore-engine";
import type { CLEANBIGrade } from "../../shared/cleanbi-grades";

export type FactorDirection = "linear" | "inverse" | "bell" | "boolean" | "passthrough";

export interface VerticalFactor {
  /** stable id used in API responses (snake_case) */
  id: string;
  /** human-readable label */
  label: string;
  /** weight 0..1 — pack's vertical factors must sum to (1 - horizontalWeight) */
  weight: number;
  /** direction of normalization */
  direction: FactorDirection;
  /** optimal range for this vertical (e.g. prime cost 50-55%) */
  optimal?: { min: number; max: number };
  /** outer bounds for normalization (anything outside scores 0) */
  bounds?: { min: number; max: number };
  /** unit (%, $, count, sqft, etc.) — for display */
  unit?: string;
  /** short benchmark explainer ("Optimal <60% per SCA 2025 report") */
  benchmark: string;
  /** citeable sources — required for honesty */
  sources: string[];
}

export interface VerticalExpertPack {
  /** matches SiteScore UseCaseId — pack reuses that vertical's horizontal config */
  vertical: UseCaseId;
  /** display name ("CLEANBI", "CoffeeBI", "GymBI") */
  brandName: string;
  /** one-line positioning */
  tagline: string;
  /** version string for the pack itself (e.g. "CoffeeBI v1.0") */
  packVersion: string;
  /**
   * Share of total weight given to the SiteScore HORIZONTAL subscores
   * (e.g. 0.45 = horizontal contributes 45%, vertical factors contribute 55%).
   * Per the Universal Framework: horizontal 40-50%, vertical 50-60%.
   */
  horizontalWeight: number;
  /**
   * Vertical-specific factors. Sum of weights must equal (1 - horizontalWeight).
   * Order matters for display (most important first).
   */
  factors: VerticalFactor[];
  /** Top operator pain points for this vertical (used in narrative + UI) */
  painPoints: string[];
  /** Killer KPIs to surface at the top of any report */
  headlineKpis: string[];
  /**
   * Score one factor given an input value. Returns 0-100.
   * Pack implementations override this to apply vertical-specific scoring rules.
   */
  scoreFactor(factorId: string, value: number | boolean | null | undefined): number;
}

export interface VerticalScoreSubscoreBreakdown {
  factorId: string;
  label: string;
  weight: number;
  rawValue: number | boolean | null;
  score: number; // 0-100
  weightedContribution: number; // score * weight
  benchmark: string;
  hasInput: boolean; // false = no data provided, used neutral default
}

export interface VerticalBIResult {
  vertical: UseCaseId;
  brandName: string;
  packVersion: string;
  address: string;
  formattedAddress: string;
  /** Final blended 0-100 score */
  overallScore: number;
  /** A / B / C / Needs Work — uses shared CLEANBI thresholds */
  grade: CLEANBIGrade;
  /** Horizontal SiteScore subscores (the 8 universal) */
  horizontal: SiteScoreReport["subscores"];
  /** Combined horizontal score 0-100 (using SiteScore's vertical weights) */
  horizontalScore: number;
  /** Vertical Expert Pack factor breakdown */
  verticalFactors: VerticalScoreSubscoreBreakdown[];
  /** Combined vertical pack score 0-100 */
  verticalScore: number;
  /** Honest list of which inputs were missing — pack used neutral defaults */
  inputGaps: string[];
  /** From SiteScore — which data sources were unavailable */
  dataGaps: string[];
  hardRuleFlags: string[];
  painPoints: string[];
  headlineKpis: string[];
  poweredBy: "WashBizHub";
  generatedAt: string;
}

/** Optional caller-supplied operational/financial inputs (any subset). */
export type VerticalInputs = Record<string, number | boolean | null | undefined>;
