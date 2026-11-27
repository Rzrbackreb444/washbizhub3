/**
 * OPL Valuation generator — orchestrates intake → score → DCF → comps →
 * HLAC → equipment ITV → PDF + email. Fire-and-forget pattern: caller
 * receives slug immediately; heavy work runs async.
 */
import { db } from "../db";
import { oplValuations } from "@shared/schema";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { OPL_PACK } from "../expert-packs/opl";
import { runOplDcf } from "./dcf-model";
import { computeOplCompValuation } from "./comp-multiples";
import { assessHlacReadiness } from "./hlac-checklist";
import { lookupOplEquipment, depreciatedValue } from "./equipment-catalog";
import { buildOplValuationPDF } from "./pdf-builder";
import { sendOplValuationReadyEmail } from "../email/opl-valuation-ready";
import type { OplIntake, OplReportSections, OplFactorScore, OplTier } from "./types";

function gradeFromScore(score: number): string {
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 65) return "C";
  if (score >= 50) return "D";
  return "F";
}

function slugify(plantName: string): string {
  const base = (plantName || "opl-plant")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 40);
  return `${base}-${randomBytes(4).toString("hex")}`;
}

/**
 * Create an empty awaiting_intake row immediately after Stripe checkout.
 * Returns slug + intakeToken so the receipt email can link the buyer to
 * the intake form.
 */
export async function createOplValuationOrder(args: {
  email: string;
  tier: OplTier;
  userId?: string | null;
  stripeSessionId?: string | null;
  preparedFor?: string | null;
}): Promise<{ id: number; slug: string; intakeToken: string }> {
  const slug = slugify(args.preparedFor || `${args.tier}-order`);
  const intakeToken = randomBytes(32).toString("hex");
  const shareToken = randomBytes(24).toString("hex");

  const [created] = await db.insert(oplValuations).values({
    slug,
    userId: args.userId || null,
    email: args.email,
    tier: args.tier,
    status: "awaiting_intake",
    purchaseSource: args.stripeSessionId ? "stripe" : "admin",
    stripeSessionId: args.stripeSessionId || null,
    preparedFor: args.preparedFor || "Confidential",
    intakeToken,
    shareToken,
  }).returning();

  return { id: created.id, slug: created.slug, intakeToken };
}

/**
 * Submit intake and trigger async generation. Idempotent: if intake already
 * submitted, returns the existing slug.
 */
export async function submitOplIntake(args: {
  intakeToken: string;
  intake: OplIntake;
}): Promise<{ slug: string; status: string } | null> {
  const [order] = await db.select().from(oplValuations)
    .where(eq(oplValuations.intakeToken, args.intakeToken)).limit(1);
  if (!order) return null;
  if (order.status !== "awaiting_intake" && order.status !== "failed") {
    return { slug: order.slug, status: order.status };
  }

  await db.update(oplValuations).set({
    status: "generating",
    intake: args.intake as any,
    plantName: args.intake.plantName,
    plantAddress: args.intake.plantAddress,
    contactName: args.intake.contactName,
    contactPhone: args.intake.contactPhone,
    intakeSubmittedAt: new Date(),
  }).where(eq(oplValuations.id, order.id));

  void buildOplValuationAsync(order.id).catch(err => {
    console.error(`[opl-valuation] async build failed for id=${order.id}:`, err?.message || err);
    db.update(oplValuations).set({
      status: "failed",
      errorMessage: String(err?.message || err).slice(0, 500),
    }).where(eq(oplValuations.id, order.id)).catch(() => {});
  });

  return { slug: order.slug, status: "generating" };
}

async function buildOplValuationAsync(id: number): Promise<void> {
  const [order] = await db.select().from(oplValuations).where(eq(oplValuations.id, id)).limit(1);
  if (!order || !order.intake) return;
  const intake = order.intake as OplIntake;
  const tier = order.tier as OplTier;

  console.log(`[opl-valuation] building id=${id} slug=${order.slug} tier=${tier}`);

  const composed = composeOplSections(intake, tier, order.preparedFor || "Confidential");
  const { sections, oplScore, grade, valueLow, valueMid, valueHigh } = composed;

  // Build PDF + persist + email
  const pdfBuffer = buildOplValuationPDF(sections);
  await db.update(oplValuations).set({
    status: "ready",
    sections: sections as any,
    oplScore,
    grade,
    estimatedValueLow: valueLow,
    estimatedValueMid: valueMid,
    estimatedValueHigh: valueHigh,
    generatedAt: new Date(),
  }).where(eq(oplValuations.id, id));

  if (order.email) {
    try {
      await sendOplValuationReadyEmail({
        to: order.email,
        tier,
        plantName: intake.plantName,
        slug: order.slug,
        shareToken: order.shareToken,
        oplScore,
        grade,
        valueLow, valueMid, valueHigh,
        pdfBuffer,
      });
    } catch (err: any) {
      console.error(`[opl-valuation] email send failed:`, err?.message || err);
    }
  }

  // Admin notify
  try {
    const { sendEmail } = await import("../resend-client");
    await sendEmail({
      to: "info@washbizhub.com",
      subject: `[OPL ${tier.toUpperCase()}] ${intake.plantName} delivered — score ${oplScore} value $${valueMid.toLocaleString()}`,
      html: `<p>OPL ${tier} for ${intake.plantName} (${intake.contactName} · ${order.email}) delivered. Score ${oplScore}/${grade}. Value $${valueLow.toLocaleString()} - $${valueHigh.toLocaleString()}.</p><p>View: <a href="https://washbizhub.com/oplbi/${order.slug}">/oplbi/${order.slug}</a></p>`,
      source: "opl_valuation_admin_notify",
    });
  } catch {}

  console.log(`[opl-valuation] DONE id=${id} slug=${order.slug} score=${oplScore} value=$${valueMid.toLocaleString()}`);
}

/**
 * Pure section composer — reusable by the live pipeline AND the sample-PDF
 * endpoint. No DB writes, no email, no async I/O.
 */
export function composeOplSections(
  intake: OplIntake,
  tier: OplTier,
  preparedFor: string,
): { sections: OplReportSections; oplScore: number; grade: string; valueLow: number; valueMid: number; valueHigh: number } {

  // 1. Score the 12 OPL_PACK factors
  const factorValues: Record<string, number | boolean | null> = {
    labor_cost_per_lb: intake.laborCostPerLb,
    ppoh_pounds_per_op_hour: intake.ppoh,
    daily_throughput_lbs_per_unit: intake.annualPoundsProcessed > 0 ? intake.annualPoundsProcessed / 365 / Math.max(1, intake.numActiveAccounts * 50) : null,
    water_gal_per_lb: intake.waterGalPerLb,
    water_reclaim_pct: intake.waterReclaimPct,
    chemical_cost_per_lb: intake.chemicalCostPerLb,
    customer_concentration_pct: intake.topCustomerPctRevenue,
    hlac_or_trsa_hc_accredited: intake.hlacAccredited || intake.trsaHygienicallyCleanHC,
    reject_rewash_rate_pct: intake.rejectRewashPct,
    energy_pct_revenue: intake.energyPctRevenue,
    equipment_modernization_score: intake.equipmentModernizationScore,
    steam_capacity_adequate: intake.steamCapacityAdequate,
  };

  const factorScores: OplFactorScore[] = OPL_PACK.factors.map(f => {
    const value = factorValues[f.id];
    let score = 50;
    if (f.direction === "boolean") {
      score = value === true ? 100 : value === false ? 0 : 50;
    } else if (typeof value === "number") {
      score = OPL_PACK.scoreFactor(f.id, value);
    }
    const commentary = describeFactor(f.id, value, score);
    return {
      id: f.id,
      label: f.label,
      score: Math.round(score),
      weight: f.weight,
      value: value as any,
      unit: f.unit || "",
      benchmark: f.benchmark,
      commentary,
    };
  });

  // Weighted score normalized to 100 (factors sum to 0.55 of horizontal)
  const weightedSum = factorScores.reduce((s, f) => s + f.score * f.weight, 0);
  const totalWeight = factorScores.reduce((s, f) => s + f.weight, 0);
  const oplScore = Math.round(weightedSum / Math.max(0.01, totalWeight));
  const grade = gradeFromScore(oplScore);

  // 2. DCF
  const dcf = runOplDcf({
    ttmRevenue: intake.annualRevenue,
    ttmEbitda: intake.ttmEbitda,
    growthRate: 0.035,
    discountRate: 0.12,
    exitMultiple: 4.5,
  });

  // 3. Comp multiples
  const comps = computeOplCompValuation({
    segment: intake.segment,
    ttmEbitda: intake.ttmEbitda,
    ttmRevenue: intake.annualRevenue,
    topCustomerPct: intake.topCustomerPctRevenue,
    hlacAccredited: intake.hlacAccredited || intake.trsaHygienicallyCleanHC,
  });

  // 4. HLAC
  const hlac = assessHlacReadiness(intake, intake.segment === "healthcare" || intake.segment === "mixed");

  // 5. Equipment ITV
  const eqLines: OplReportSections["equipmentValue"]["lineItems"] = [];
  let eqNew = 0, eqDep = 0, ageWeighted = 0, ageWeight = 0;
  const currentYear = new Date().getFullYear();
  const eqNotes: string[] = [];
  for (const item of intake.equipmentList || []) {
    const spec = lookupOplEquipment(item.brand, item.model);
    if (!spec) {
      eqNotes.push(`Could not match "${item.brand} ${item.model}" against catalog — excluded from ITV.`);
      continue;
    }
    const age = Math.max(0, currentYear - item.yearInstalled);
    const { newTotal, depreciatedTotal } = depreciatedValue(spec, age, item.qty);
    eqNew += newTotal;
    eqDep += depreciatedTotal;
    ageWeighted += age * (spec.newPriceLow + spec.newPriceHigh) / 2 * item.qty;
    ageWeight += (spec.newPriceLow + spec.newPriceHigh) / 2 * item.qty;
    eqLines.push({
      brand: spec.brand,
      model: spec.model,
      qty: item.qty,
      yearInstalled: item.yearInstalled,
      ageYears: age,
      capacityLb: spec.capacityLb,
      estimatedNew: Math.round(newTotal),
      estimatedDepreciated: depreciatedTotal,
      methodology: `${spec.usefulLifeYears}-yr useful life, ${(spec.salvageValuePct*100).toFixed(0)}% salvage, straight-line.`,
    });
  }
  const equipmentValue: OplReportSections["equipmentValue"] = {
    totalNew: Math.round(eqNew),
    totalDepreciated: Math.round(eqDep),
    weightedAvgAgeYears: ageWeight > 0 ? Math.round((ageWeighted / ageWeight) * 10) / 10 : 0,
    lineItems: eqLines,
    notes: eqNotes,
  };

  // 6. Customer concentration
  const ccRisk: OplReportSections["customerConcentration"]["riskLevel"] =
    intake.topCustomerPctRevenue < 25 ? "LOW" :
    intake.topCustomerPctRevenue < 40 ? "MEDIUM" :
    intake.topCustomerPctRevenue < 60 ? "HIGH" : "CRITICAL";
  const ccDrag =
    intake.topCustomerPctRevenue < 25 ? 0 :
    intake.topCustomerPctRevenue < 40 ? 0.5 :
    intake.topCustomerPctRevenue < 60 ? 1.2 : 2.0;
  const customerConcentration: OplReportSections["customerConcentration"] = {
    topCustomerPct: intake.topCustomerPctRevenue,
    riskLevel: ccRisk,
    valuationDrag: ccDrag,
    commentary: ccRisk === "LOW"
      ? `Customer concentration is healthy (top customer ${intake.topCustomerPctRevenue}% of revenue). Lender-friendly profile, supports premium multiple.`
      : ccRisk === "MEDIUM"
      ? `Moderate concentration risk: top customer ${intake.topCustomerPctRevenue}%. Expect roughly -0.5× EBITDA multiple drag and increased lender scrutiny on contract terms.`
      : ccRisk === "HIGH"
      ? `HIGH concentration risk: top customer ${intake.topCustomerPctRevenue}% of revenue. Expect ~-1.2× EBITDA multiple drag. SBA lenders require contract assignability + 3+ yrs term remaining.`
      : `CRITICAL concentration: top customer ${intake.topCustomerPctRevenue}% of revenue. Most institutional buyers/lenders walk. Diversify before sale or expect -2.0× multiple discount.`,
  };

  // 7. Benchmarks
  const benchmarks: OplReportSections["benchmarks"] = {
    laborCostPerLb: { yours: intake.laborCostPerLb, bestInClass: "$0.19-0.28/lb (TRSA)", verdict: intake.laborCostPerLb <= 0.28 ? "AT/BELOW INDUSTRY" : intake.laborCostPerLb <= 0.35 ? "ABOVE BENCHMARK" : "RED FLAG" },
    ppoh: { yours: intake.ppoh, bestInClass: "115-160 lbs/op-hr (TRSA)", verdict: intake.ppoh >= 115 ? "AT/ABOVE BENCHMARK" : intake.ppoh >= 90 ? "BELOW BENCHMARK" : "RED FLAG" },
    waterGalPerLb: { yours: intake.waterGalPerLb, bestInClass: "1.3-2.0 gal/lb w/ reclaim (EnergyStar)", verdict: intake.waterGalPerLb <= 2.0 ? "AT/BELOW BENCHMARK" : intake.waterGalPerLb <= 3.0 ? "ABOVE BENCHMARK" : "RED FLAG" },
    energyPctRevenue: { yours: intake.energyPctRevenue, bestInClass: "8-15% of revenue (TRSA)", verdict: intake.energyPctRevenue <= 15 ? "AT/BELOW BENCHMARK" : intake.energyPctRevenue <= 18 ? "ABOVE BENCHMARK" : "RED FLAG" },
    rejectRewashPct: { yours: intake.rejectRewashPct, bestInClass: "<2% target (TRSA)", verdict: intake.rejectRewashPct <= 2 ? "AT/BELOW BENCHMARK" : intake.rejectRewashPct <= 4 ? "ABOVE BENCHMARK" : "RED FLAG" },
  };

  // 8. Recommended valuation = blend (DCF, blended comps, equipment-floor)
  const dcfEv = dcf.enterpriseValue;
  const blended = (dcfEv * 0.4 + comps.blendedMid * 0.6);
  const equipmentFloor = equipmentValue.totalDepreciated * 1.1; // equipment + minor goodwill
  const valueLow = Math.round(Math.max(equipmentFloor, comps.blendedLow * 0.9));
  const valueMid = Math.round(blended);
  const valueHigh = Math.round(comps.blendedHigh);
  const walkAway = Math.round(valueLow * 1.05);

  const recommendation: OplReportSections["recommendation"] = {
    valueLow, valueMid, valueHigh,
    rationale: `Recommended valuation range $${valueLow.toLocaleString()} - $${valueHigh.toLocaleString()} (mid $${valueMid.toLocaleString()}) based on a 60/40 blend of comparable transaction multiples and 5-year discounted cash flow. Equipment in-place value ($${equipmentValue.totalDepreciated.toLocaleString()}) sets the realistic floor. Customer concentration (${intake.topCustomerPctRevenue}%) and HLAC status (${hlac.hlacReady || hlac.trsaHcReady ? "ACCREDITED" : "NOT ACCREDITED"}) are baked into the multiple band.`,
    walkAwayPrice: walkAway,
    nextSteps: [
      tier === "scoping"
        ? "Upgrade to the $2,500 Full OPL Valuation for line-by-line equipment ITV, sensitivity analysis, and recommended max-offer cap."
        : "Verify TTM revenue + EBITDA against tax returns and 12 months of customer billing.",
      "Request top-10 customer contracts to confirm assignability + remaining term.",
      hlac.hlacReady || hlac.trsaHcReady
        ? "Confirm HLAC/TRSA HC accreditation expiry date and renewal status."
        : `Budget $${hlac.totalGapCost.toLocaleString()} + ~${hlac.totalGapWeeks} weeks parallel work + 4-6 mo audit cycle if pursuing healthcare contracts.`,
      tier === "lender_pack"
        ? "Submit included SBA 7(a) loan packet to your preferred lender. Schedule the 60-min lender Q&A call."
        : "If pursuing SBA financing, upgrade to the $5,000 Lender Pack for the bank-ready 7(a) packet.",
    ],
  };

  // 9. Risk register (deterministic, deal-grade)
  const riskRegister: OplReportSections["riskRegister"] = [
    { category: "Customer Concentration", severity: ccRisk === "CRITICAL" ? "H" : ccRisk === "HIGH" ? "H" : ccRisk === "MEDIUM" ? "M" : "L",
      description: customerConcentration.commentary,
      mitigation: "Require 3+ year contract terms with assignability clause; build pipeline to dilute top customer to <30% within 24 months." },
    { category: "Labor / Productivity", severity: intake.laborCostPerLb > 0.35 || intake.ppoh < 90 ? "H" : intake.ppoh < 115 ? "M" : "L",
      description: `Labor $${intake.laborCostPerLb.toFixed(2)}/lb at ${intake.ppoh} PPOH vs TRSA target $0.19-0.28 / 115-160+ PPOH.`,
      mitigation: intake.ppoh < 115 ? "Layout audit + soil-sort discipline + tunnel-washer or wash-aisle automation can lift PPOH 15-30%." : "Maintain PPOH discipline; track weekly." },
    { category: "Utilities", severity: intake.energyPctRevenue > 18 || intake.waterGalPerLb > 3 ? "H" : intake.energyPctRevenue > 15 || intake.waterGalPerLb > 2 ? "M" : "L",
      description: `Energy ${intake.energyPctRevenue}% of revenue, water ${intake.waterGalPerLb} gal/lb (${intake.waterReclaimPct}% reclaim).`,
      mitigation: "Boiler efficiency audit, steam-trap survey, heat-recovery + water-reclaim payback typically 2-4 yrs." },
    { category: "HLAC / Compliance", severity: intake.segment === "healthcare" && !hlac.hlacReady ? "H" : !hlac.hlacReady && intake.segment === "mixed" ? "M" : "L",
      description: hlac.summary,
      mitigation: hlac.hlacReady ? "Maintain documentation; re-audit on schedule." : `Plan ~$${hlac.totalGapCost.toLocaleString()} remediation + 4-6 mo HLAC audit cycle.` },
    { category: "Equipment", severity: equipmentValue.weightedAvgAgeYears > 12 ? "H" : equipmentValue.weightedAvgAgeYears > 8 ? "M" : "L",
      description: `Equipment fleet weighted avg age ${equipmentValue.weightedAvgAgeYears} yrs. Depreciated ITV $${equipmentValue.totalDepreciated.toLocaleString()} vs replacement-new $${equipmentValue.totalNew.toLocaleString()}.`,
      mitigation: equipmentValue.weightedAvgAgeYears > 10 ? "Plan refresh capex within 24 months — large washer-extractor and tunnel rebuilds often pay back in 36-48 months on labor + utilities." : "Routine maintenance + 12-yr replacement schedule." },
    { category: "Reject / Rewash", severity: intake.rejectRewashPct > 4 ? "H" : intake.rejectRewashPct > 2 ? "M" : "L",
      description: `Reject/rewash ${intake.rejectRewashPct}% vs <2% target. Each point above 2% silently doubles labor + chem + utility on the affected loads.`,
      mitigation: "Soil-sort discipline + chemistry audit + operator coaching typically halves rate within 90 days." },
  ];

  // 10. Compose final sections object
  const sections: OplReportSections = {
    cover: {
      plantName: intake.plantName,
      plantAddress: intake.plantAddress,
      segment: intake.segment,
      tier,
      preparedFor: intake.preparedFor || preparedFor || "Confidential",
      generatedAt: new Date().toISOString(),
      score: oplScore,
      grade,
      valueLow, valueMid, valueHigh,
    },
    executiveSummary: {
      headline: `OPL Score ${oplScore}/100 (${grade}) — Recommended Value $${valueLow.toLocaleString()} - $${valueHigh.toLocaleString()}`,
      bullets: [
        `Plant processes ${intake.annualPoundsProcessed.toLocaleString()} lbs/yr at $${intake.laborCostPerLb.toFixed(2)}/lb labor and ${intake.ppoh} PPOH.`,
        `${intake.numActiveAccounts} active accounts; top customer = ${intake.topCustomerPctRevenue}% of revenue (${ccRisk}).`,
        `HLAC: ${hlac.hlacReady ? "ACCREDITED" : hlac.trsaHcReady ? "TRSA HC accredited" : "NOT ACCREDITED"}; estimated remediation if pursued: $${hlac.totalGapCost.toLocaleString()}.`,
        `Equipment fleet: ${eqLines.length} line items, weighted avg age ${equipmentValue.weightedAvgAgeYears} yrs, depreciated ITV $${equipmentValue.totalDepreciated.toLocaleString()}.`,
        `5-yr DCF (12% WACC, 4.5× exit) = $${dcf.enterpriseValue.toLocaleString()}; comp blend = $${comps.blendedMid.toLocaleString()}.`,
      ],
      bottomLine: recommendation.rationale,
    },
    scoreBreakdown: factorScores,
    benchmarks,
    customerConcentration,
    hlac,
    equipmentValue,
    dcf,
    comps,
    riskRegister,
    recommendation,
    sourcesAppendix: {
      sources: [
        "TRSA Industry Productivity Report 2025",
        "TRSA Hygienically Clean Healthcare Program Manual",
        "HLAC Accreditation Standards 2025",
        "CDC Guidelines for Laundry in Healthcare Facilities",
        "ASHE PD-7 Healthcare Laundry Design",
        "EnergyStar Commercial Laundry Benchmarks 2024",
        "BizBuySell OPL/Linen Service Comparable Transaction Data 2024-2025",
        "Pratt's Stats Private Company Transaction Database",
        "BLS Laundry & Dry-Cleaning Wage Data 2025",
        "Pellerin Milnor + Kannegiesser + Jensen + Lavatec OEM Plant Engineering Data",
      ],
      methodology: "OPL Valuation combines (a) the WashBizHub OPL_PACK 12-factor scoring engine grounded in TRSA / HLAC / EnergyStar / CDC standards, (b) a 5-year discounted cash flow with sensitivity grid, (c) comparable transaction multiples segmented by hospitality / healthcare / industrial / mixed with customer-concentration haircuts, (d) HLAC / TRSA Hygienically Clean Healthcare gate-by-gate gap analysis with remediation cost estimates, and (e) equipment in-place value by line item with straight-line depreciation against published OEM useful-life standards. Recommended valuation range = max(equipment floor × 1.1, comp low × 0.9) → DCF×0.4 + comp mid × 0.6 → comp high. Educational use only — verify all numbers against seller-provided documentation; not financial, legal, or investment advice.",
    },
  };

  return { sections, oplScore, grade, valueLow, valueMid, valueHigh };
}

function describeFactor(id: string, value: number | boolean | null, score: number): string {
  if (value === null || value === undefined) return "Not provided in intake — request from operator.";
  const verdict = score >= 80 ? "Best-in-class" : score >= 60 ? "Healthy" : score >= 40 ? "Below benchmark" : "Red flag";
  switch (id) {
    case "labor_cost_per_lb": return `${verdict}: $${(value as number).toFixed(2)}/lb vs TRSA target $0.19-0.28/lb.`;
    case "ppoh_pounds_per_op_hour": return `${verdict}: ${value} lbs/op-hr vs TRSA 115-160+ target.`;
    case "water_gal_per_lb": return `${verdict}: ${value} gal/lb vs EnergyStar 1.3-2.0 (with reclaim) benchmark.`;
    case "water_reclaim_pct": return `${verdict}: ${value}% reclaim vs 60-85% best practice.`;
    case "chemical_cost_per_lb": return `${verdict}: $${(value as number).toFixed(2)}/lb vs $0.04-0.08 industry standard.`;
    case "customer_concentration_pct": return `${verdict}: top customer ${value}% of revenue (target <25-30%).`;
    case "hlac_or_trsa_hc_accredited": return value ? "ACCREDITED — eligible for healthcare RFPs." : "NOT ACCREDITED — gates healthcare contract eligibility.";
    case "reject_rewash_rate_pct": return `${verdict}: ${value}% reject/rewash vs <2% target.`;
    case "energy_pct_revenue": return `${verdict}: ${value}% utilities-of-revenue vs 8-15% healthy band.`;
    case "equipment_modernization_score": return `${verdict}: modernization score ${value}/10 (8-10 = tunnels + automation).`;
    case "steam_capacity_adequate": return value ? "Steam capacity adequate for peak load." : "Inadequate steam capacity — caps grade and forces overtime/rework.";
    default: return `${verdict}.`;
  }
}
