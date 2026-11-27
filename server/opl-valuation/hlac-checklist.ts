/**
 * HLAC / TRSA Hygienically Clean Healthcare gap analysis.
 * Sources: HLAC Accreditation Standards 2025, TRSA Hygienically Clean
 * Healthcare program manual, CDC Guidelines for Laundry in Healthcare
 * Facilities, ASHE PD-7. Costs and timelines are typical mid-market plant
 * estimates from accreditation consultants — actual varies.
 */
import type { OplHlacAssessment, OplHlacGap, OplIntake } from "./types";

const HLAC_GAP_AREAS = [
  {
    area: "Soiled / Clean Separation",
    required: "Physical barrier separating soiled-handling and clean-folding zones; negative pressure on soiled side; one-way workflow.",
    cost: 35000,
    weeks: 4,
  },
  {
    area: "Microbial Sampling Program",
    required: "Quarterly microbial testing of finished textiles via accredited lab; documented corrective-action SOP; retained results 3+ yrs.",
    cost: 6000,
    weeks: 2,
  },
  {
    area: "Wash Process Validation",
    required: "Documented wash formulas with time/temp/chemistry/dilution per HLAC matrix; pH and oxidation strips logged per load class.",
    cost: 12000,
    weeks: 3,
  },
  {
    area: "PPE + Worker Health Program",
    required: "Documented bloodborne-pathogen plan (29 CFR 1910.1030); fit-tested PPE for soiled-side staff; Hep B vaccination policy.",
    cost: 8000,
    weeks: 3,
  },
  {
    area: "Cart + Vehicle Sanitization",
    required: "Documented cart and delivery-vehicle disinfection cycle, log retained; physical barrier between soiled and clean cart parking.",
    cost: 14000,
    weeks: 2,
  },
  {
    area: "Quality Management System",
    required: "Documented QMS: training records, deviation log, recall procedure, customer complaint log, internal audit cadence.",
    cost: 9000,
    weeks: 4,
  },
  {
    area: "Steam Capacity + Wash Temperature Adequacy",
    required: "Boiler load engineering letter showing peak steam = peak wash + 15% buffer; wash temps log ≥160°F or low-temp + chem matrix.",
    cost: 22000,
    weeks: 5,
  },
];

export function assessHlacReadiness(intake: OplIntake, isHealthcareSegment: boolean): OplHlacAssessment {
  const gaps: OplHlacGap[] = [];

  // Always evaluate the seven gates if healthcare-relevant. Even non-healthcare
  // plants get a "shadow" assessment because TRSA Hygienically Clean Food &
  // Beverage / Food Safety relies on the same gates.
  for (const g of HLAC_GAP_AREAS) {
    const isSteam = g.area.includes("Steam");
    const status: OplHlacGap["status"] = isSteam
      ? (intake.steamCapacityAdequate ? "PASS" : "GAP")
      : intake.hlacAccredited || intake.trsaHygienicallyCleanHC
      ? "PASS"
      : "UNKNOWN";

    gaps.push({
      area: g.area,
      required: g.required,
      status,
      remediationCost: status === "PASS" ? 0 : g.cost,
      remediationWeeks: status === "PASS" ? 0 : g.weeks,
      guidance: status === "PASS"
        ? "Existing program meets the standard — maintain documentation."
        : status === "GAP"
        ? `Active gap. Estimated remediation: $${g.cost.toLocaleString()} over ${g.weeks} weeks.`
        : `Status unknown — request documentation from operator. If absent, estimated remediation: $${g.cost.toLocaleString()} over ${g.weeks} weeks.`,
    });
  }

  const totalGapCost = gaps.reduce((s, g) => s + g.remediationCost, 0);
  const totalGapWeeks = gaps.reduce((m, g) => Math.max(m, g.remediationWeeks), 0); // parallel weeks, not serial
  const hlacReady = intake.hlacAccredited && totalGapCost === 0;
  const trsaHcReady = intake.trsaHygienicallyCleanHC && totalGapCost === 0;

  let summary: string;
  if (hlacReady || trsaHcReady) {
    summary = "Plant holds active HLAC or TRSA Hygienically Clean Healthcare accreditation and meets all seven hygienic-process gates. Eligible to bid healthcare RFPs without remediation.";
  } else if (isHealthcareSegment) {
    summary = `Plant is NOT currently hospital-RFP-eligible. ${gaps.filter(g => g.status !== "PASS").length} gates open with estimated remediation cost ≈ $${totalGapCost.toLocaleString()} over ~${totalGapWeeks} weeks (parallel work). HLAC application + audit cycle adds an additional 4-6 months. Factor remediation into your offer or condition the deal on accreditation timeline.`;
  } else {
    summary = `Plant is not currently HLAC accredited. For non-healthcare operations this is acceptable — but if growth strategy includes healthcare contracts, plan for the gap remediation (≈ $${totalGapCost.toLocaleString()}, ~${totalGapWeeks} parallel weeks of work + 4-6 month HLAC audit cycle).`;
  }

  return { hlacReady, trsaHcReady, totalGapCost, totalGapWeeks, gaps, summary };
}
