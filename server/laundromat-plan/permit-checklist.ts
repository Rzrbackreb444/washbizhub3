/**
 * Deterministic state-by-state permit checklist baseline for the New Build Plan.
 *
 * Returns the 8-15 items every laundromat operator needs to file in their
 * jurisdiction. Sourced from state department of health + state department
 * of revenue + city building department public guidance (verified Q4 2025).
 *
 * We intentionally use a deterministic baseline (not AI) for permits because:
 *   1. Permit names + issuing authorities are factual, not judgment calls.
 *   2. AI hallucinates permit names that don't exist in some states.
 *   3. The checklist is the highest-trust artifact in the deliverable —
 *      a banker / city inspector reads it first.
 *
 * Returns the universal baseline (federal + universally-applicable items)
 * plus state-specific overlays. If state is unknown, returns universal only
 * with a note to verify locally.
 */

import type { PermitChecklistItem } from "./types";

// ---------- Universal items (every state) ----------

const UNIVERSAL_BASELINE: PermitChecklistItem[] = [
  {
    authority: "IRS (Federal)",
    permit: "Federal Employer Identification Number (EIN)",
    why: "Required to open a business bank account, file payroll, and issue 1099s for contractors during build-out.",
    timeline: "Same day (online application)",
    estCost: "$0",
  },
  {
    authority: "Secretary of State",
    permit: "Business Entity Registration (LLC or S-Corp)",
    why: "Liability shield. Required before signing the lease or any vendor contract.",
    timeline: "1-2 weeks",
    estCost: "$50-$500 (state-dependent filing fee)",
  },
  {
    authority: "City Building Department",
    permit: "Tenant Improvement (TI) / Building Permit",
    why: "Triggered by any plumbing, electrical, or partition change. Plans must be stamped by a licensed architect or engineer in most jurisdictions.",
    timeline: "4-12 weeks",
    estCost: "$1,500-$8,000 + plan-review fee (1-3% of construction value)",
  },
  {
    authority: "City Building Department",
    permit: "Mechanical / Plumbing / Electrical Sub-Permits",
    why: "Issued under the TI permit. MEP sub-trades pull their own permits; required for inspections at rough-in and final.",
    timeline: "Concurrent with TI",
    estCost: "$300-$1,500 each",
  },
  {
    authority: "Local Water/Sewer Utility",
    permit: "Backflow Prevention Device Test & Permit",
    why: "Commercial laundry water service requires a tested RPZ (reduced-pressure-zone) backflow preventer. Annual recertification.",
    timeline: "1-2 weeks (after install)",
    estCost: "$300-$700 device + $150/yr testing",
  },
  {
    authority: "Local Gas Utility",
    permit: "Commercial Gas Service Application",
    why: "If installing gas dryers, the utility must size the meter to your peak BTU/hr load. Submit your peak gas demand from this plan.",
    timeline: "4-8 weeks (meter install can gate opening)",
    estCost: "$0-$2,500 (varies by service-line work required)",
  },
  {
    authority: "Local Electrical Utility",
    permit: "Commercial Electrical Service Application",
    why: "Required if existing service is undersized for your peak amperage demand. Submit peak amps from this plan.",
    timeline: "4-12 weeks (transformer upgrade possible)",
    estCost: "$0-$15,000 (transformer + service drop work)",
  },
  {
    authority: "Fire Marshal",
    permit: "Fire & Life Safety Inspection",
    why: "Required for occupancy. Covers exits, extinguishers, dryer-vent fire suppression, sprinklers if required.",
    timeline: "1-2 weeks (after construction final)",
    estCost: "$150-$500",
  },
  {
    authority: "City Building Department",
    permit: "Certificate of Occupancy (CO)",
    why: "Final issued after all inspections pass. You cannot legally open without a CO.",
    timeline: "1-3 weeks after final inspections",
    estCost: "$50-$300",
  },
  {
    authority: "City / County Business Licensing",
    permit: "General Business License",
    why: "Annual license to operate. Often coupled with a sales-tax registration for ancillary retail (vending, soap).",
    timeline: "1-2 weeks",
    estCost: "$50-$500/yr",
  },
  {
    authority: "State Department of Revenue",
    permit: "Sales Tax Permit",
    why: "Required if selling soap, snacks, beverages, or operating arcade games. Most coin-op wash transactions are exempt; verify in your state.",
    timeline: "1-2 weeks",
    estCost: "$0-$50",
  },
  {
    authority: "ADA Compliance Review",
    permit: "Accessibility Plan Review",
    why: "2010 ADA standards apply: 67% of front-load washers must be in the 30-48\" reach range, 36\" min aisles, accessible restroom. Builder + architect carry liability if missed.",
    timeline: "Concurrent with TI plan review",
    estCost: "$0 (rolled into architect fee)",
  },
];

// ---------- State-specific overlays ----------
// Only items genuinely unique to the state. State-by-state coverage is
// intentionally biased toward states with material laundromat operator
// populations + non-obvious local requirements.

const STATE_OVERLAYS: Record<string, PermitChecklistItem[]> = {
  CA: [
    {
      authority: "CA State Water Resources Control Board",
      permit: "Industrial General Permit (if applicable) / Stormwater",
      why: "Larger sites with paved parking + linen service may trigger stormwater coverage. Verify with your civil engineer.",
      timeline: "4-8 weeks if required",
      estCost: "$1,000-$3,000",
    },
    {
      authority: "CA Title 24 (Energy Code) Review",
      permit: "Title 24 Energy Compliance",
      why: "California's commercial energy code mandates high-efficiency water heaters, LED lighting, and HVAC. Plan-review trigger.",
      timeline: "Concurrent with TI",
      estCost: "Rolled into architect / MEP fee",
    },
    {
      authority: "Local Air Quality Management District",
      permit: "Air Quality Permit (gas dryer installations)",
      why: "Several CA AQMDs require permits for combustion equipment over a threshold (often 1M BTU/hr aggregate).",
      timeline: "6-12 weeks",
      estCost: "$500-$3,000",
    },
  ],
  TX: [
    {
      authority: "Texas Comptroller",
      permit: "Texas Sales & Use Tax Permit",
      why: "Coin-op laundry is sales-tax exempt in TX, but ancillary retail + WDF service is not. Required if either applies.",
      timeline: "2-3 weeks",
      estCost: "$0",
    },
    {
      authority: "Texas Department of Licensing & Regulation",
      permit: "Plumber & Electrician Licensing Verification",
      why: "TX requires master-plumber and master-electrician sign-off on commercial work. Verify your contractor's license before signing.",
      timeline: "Same day verification",
      estCost: "$0",
    },
  ],
  NY: [
    {
      authority: "NYC Dept of Buildings (NYC only)",
      permit: "DOB Alteration Type 2 (Alt-2) Application",
      why: "NYC commercial TIs require an Alt-2 filing. Plans must be filed by an NYC-registered architect or engineer.",
      timeline: "8-16 weeks",
      estCost: "$3,000-$15,000",
    },
    {
      authority: "NYC Dept of Environmental Protection",
      permit: "DEP Plumbing Permit & House Connection Proposal",
      why: "Required for any new sewer connection or backflow device in NYC.",
      timeline: "4-8 weeks",
      estCost: "$1,000-$3,000",
    },
    {
      authority: "NY State Department of Labor",
      permit: "Boiler Permit (if installing a commercial water heater >200K BTU)",
      why: "NY State requires registration for higher-output gas water heaters.",
      timeline: "4-6 weeks",
      estCost: "$200-$500",
    },
  ],
  FL: [
    {
      authority: "Florida Department of Revenue",
      permit: "Florida Annual Resale Certificate",
      why: "Required for retail tax-exempt purchases (soap, supplies for resale). Free with sales-tax registration.",
      timeline: "1-2 weeks",
      estCost: "$0",
    },
    {
      authority: "Local County Health Department",
      permit: "Wastewater Discharge Permit (some counties)",
      why: "Some FL counties require wastewater permits for high-volume commercial laundries on septic; not applicable in most municipal areas.",
      timeline: "4-8 weeks if required",
      estCost: "$200-$1,000",
    },
  ],
  IL: [
    {
      authority: "IL State Department of Revenue",
      permit: "Illinois Business Authorization (REG-1)",
      why: "State business registration. Required before opening a Chicago laundromat.",
      timeline: "2-3 weeks",
      estCost: "$75",
    },
    {
      authority: "Chicago Dept of Business Affairs (Chicago only)",
      permit: "Chicago Limited Business License",
      why: "Chicago's umbrella commercial license. Coin-op laundry is a defined activity category.",
      timeline: "4-8 weeks",
      estCost: "$250/2-yr cycle",
    },
  ],
  GA: [
    {
      authority: "Georgia Department of Revenue",
      permit: "Sales & Use Tax Number",
      why: "Coin-op laundry exempt from GA sales tax, but WDF and retail not. Register if applicable.",
      timeline: "1-2 weeks",
      estCost: "$0",
    },
  ],
  // Catch-all: when state is unknown, the universal baseline alone is returned.
};

/**
 * Get the permit checklist for a given US state (2-letter postal code).
 * Returns the universal baseline plus any state-specific overlays. If
 * state is unknown or unsupported, returns universal only with a note
 * appended.
 */
export function getPermitChecklist(state?: string | null): PermitChecklistItem[] {
  const stateUpper = (state ?? "").toUpperCase();
  const overlay = STATE_OVERLAYS[stateUpper] ?? [];
  const items = [...UNIVERSAL_BASELINE, ...overlay];
  if (!stateUpper || !STATE_OVERLAYS[stateUpper]) {
    items.push({
      authority: "Local Verification Required",
      permit: `Verify state-specific requirements for ${stateUpper || "your state"}`,
      why: "This baseline covers federal + universal local requirements. Some states have unique permits (air quality, stormwater, boiler) not enumerated here. Contact your state's Small Business Development Center for the complete list.",
      timeline: "1 phone call",
      estCost: "$0",
    });
  }
  return items;
}
