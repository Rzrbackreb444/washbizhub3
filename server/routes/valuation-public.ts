import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import {
  calculateTotalValuation,
  calculateBusinessValue,
  calculateTotalEquipmentFMV,
  type ValuatorInput,
  type CLEANBIGrade,
  type MachineBrand,
  type MachineType,
  type MachineCapacity,
} from "../cleanbi-valuator-service";
import { db } from "../db";
import {
  ownerProperties,
  ownerFinancialSnapshots,
  ownerEquipment,
  users,
} from "@shared/schema";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { getUserId as getUnifiedUserId } from "../services/unified-auth";

const router = Router();

function getUserId(req: Request): string | null {
  return getUnifiedUserId(req) || (req as any).session?.userId || null;
}

async function getTier(userId: string | null): Promise<string> {
  if (!userId) return "free";
  try {
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const u: any = rows[0] || {};
    return u.subscriptionTier || u.tier || "free";
  } catch {
    return "free";
  }
}

const BRAND_VALUES = [
  "speed_queen", "dexter", "maytag", "lg", "electrolux", "huebsch",
  "wascomat", "continental_girbau", "ipso", "alliance", "adc", "unimac",
  "primus", "fagor", "other",
] as const;

const MACHINE_TYPE_VALUES = ["washer", "dryer", "combo", "folder", "ironer"] as const;
const CAPACITY_VALUES = ["small", "medium", "large", "extra_large", "mega"] as const;

const equipmentItemInputSchema = z.object({
  machineType: z.enum(MACHINE_TYPE_VALUES),
  brand: z.enum(BRAND_VALUES),
  model: z.string().optional().default(""),
  capacity: z.enum(CAPACITY_VALUES).optional().default("large"),
  ageYears: z.number().min(0).max(50),
  purchaseCost: z.number().min(0).max(500000),
  quantity: z.number().int().min(1).max(500),
  condition: z.enum(["excellent", "good", "fair", "poor"]).optional(),
});

const valuationInputSchema = z.object({
  address: z.string().optional().default(""),
  cleanbiScore: z.number().min(0).max(100).optional(),
  cleanbiGrade: z.string().optional(),
  financials: z.object({
    annualRevenue: z.number().min(0).max(50_000_000),
    annualExpenses: z.number().min(0).max(50_000_000),
    monthlyRent: z.number().min(0).max(500_000).optional().default(0),
    monthlyUtilities: z.number().min(0).max(500_000).optional().default(0),
    laborCosts: z.number().min(0).max(5_000_000).optional().default(0),
  }),
  equipment: z.array(equipmentItemInputSchema).max(100).optional().default([]),
  propertyValue: z.number().min(0).max(50_000_000).optional().default(0),
});

function normalizeGrade(g: string | undefined): CLEANBIGrade {
  if (!g) return "B" as CLEANBIGrade;
  const upper = g.toUpperCase().trim();
  if (["A", "B", "C", "D", "F"].includes(upper)) return upper as CLEANBIGrade;
  if (g === "Needs Work") return "C" as CLEANBIGrade;
  return "B" as CLEANBIGrade;
}

// When the caller didn't actually score the address, we still need to pick a
// baseline so the engine can compute *something*. We use a B-grade / 70 as a
// neutral midpoint — but the route below explicitly downgrades the confidence
// label and tags the methodology so the result is never sold as calibrated.
function buildValuatorInput(input: z.infer<typeof valuationInputSchema>): ValuatorInput {
  const cleanbiScore = input.cleanbiScore ?? 70;
  const cleanbiGrade = normalizeGrade(input.cleanbiGrade);

  return {
    equipment: (input.equipment ?? []).map((e, i) => ({
      id: `eq-${i}`,
      machineType: e.machineType as MachineType,
      brand: e.brand as MachineBrand,
      model: e.model || "",
      capacity: (e.capacity || "large") as MachineCapacity,
      ageYears: e.ageYears,
      purchaseCost: e.purchaseCost,
      quantity: e.quantity,
      condition: e.condition,
    })),
    financials: {
      annualRevenue: input.financials.annualRevenue,
      annualExpenses: input.financials.annualExpenses,
      monthlyRent: input.financials.monthlyRent || 0,
      monthlyUtilities: input.financials.monthlyUtilities || 0,
      laborCosts: input.financials.laborCosts || 0,
    },
    propertyValue: input.propertyValue || 0,
    cleanbiScore,
    cleanbiGrade,
  };
}

function computeSbaFinancing(totalDealValue: number, sde: number) {
  const apr = 0.08;
  const termYears = 10;
  const downPayment = totalDealValue * 0.10;
  const loanAmount = Math.max(0, totalDealValue - downPayment);
  const monthlyRate = apr / 12;
  const numPayments = termYears * 12;
  const monthlyPayment = loanAmount > 0
    ? (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
      (Math.pow(1 + monthlyRate, numPayments) - 1)
    : 0;
  const annualDebtService = monthlyPayment * 12;
  const dscr = annualDebtService > 0 ? sde / annualDebtService : 0;
  const cashOnCash = downPayment > 0 ? ((sde - annualDebtService) / downPayment) * 100 : 0;

  return {
    totalDealValue: Math.round(totalDealValue),
    downPayment: Math.round(downPayment),
    loanAmount: Math.round(loanAmount),
    monthlyPayment: Math.round(monthlyPayment),
    annualDebtService: Math.round(annualDebtService),
    dscr: Number(dscr.toFixed(2)),
    cashOnCashReturn: Number(cashOnCash.toFixed(1)),
    apr: 8.0,
    termYears: 10,
  };
}

/**
 * POST /api/valuation/public-estimate
 *
 * Anonymous-friendly. Returns headline valuation range for everyone.
 * Pro/Enterprise users also get the full breakdown (equipment FMV, business
 * value, SBA financing, adjustments). Uses the same engine that powers
 * /api/cleanbi-explorer/valuator and the My Laundromat dashboard.
 */
router.post(
  "/api/valuation/public-estimate",
  rateLimitMiddleware(15, 60 * 60 * 1000, "valuation-public-est"),
  async (req: Request, res: Response) => {
    try {
      const parsed = valuationInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          error: "Invalid input",
          details: parsed.error.errors,
        });
      }

      const input = parsed.data;
      const userId = getUserId(req);
      const tier = await getTier(userId);
      const isPro = tier === "pro" || tier === "enterprise" || tier === "business";

      // DEMO-ADDRESS GATE (May 2026 monetization pivot). For non-Pro callers
      // we only run the engine on the CANONICAL demo address (740 Myrtle Ave,
      // Brooklyn). Strict normalization + token-set match — substring/include
      // would let "123 Main, also 740 myrtle" trivially bypass the gate.
      const normalizeAddr = (a: string) =>
        a.toLowerCase()
          .replace(/[.,#]/g, " ")
          .replace(/\b(ave|avenue|street|st|road|rd|blvd|boulevard|brooklyn|ny|nyc|new york|usa|united states)\b/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      const addrNorm = normalizeAddr(input.address || "");
      const DEMO_TOKENS = ["740", "myrtle"];
      const isDemoAddress =
        DEMO_TOKENS.every((t) => addrNorm.split(" ").includes(t)) &&
        addrNorm.split(" ").filter(Boolean).length <= 4; // demo address is short — rejects "740 Myrtle stuffed into a long address"
      if (!isPro && !isDemoAddress) {
        return res.status(402).json({
          success: false,
          paywall: true,
          tier,
          error:
            "Live valuations on your address are a paid feature. Try the demo on 740 Myrtle Ave, Brooklyn, or unlock yours.",
          demoAddress: "740 Myrtle Ave, Brooklyn, NY",
          demoUrl: "/valuation-calculator?demo=1",
          checkoutUrl: `/pricing?intent=valuation&address=${encodeURIComponent(input.address || "")}`,
          upgradeUrl: "/pricing",
        });
      }

      const valuatorInput = buildValuatorInput(input);
      const valuation = calculateTotalValuation(valuatorInput);
      const business = calculateBusinessValue(
        input.financials.annualRevenue,
        input.financials.annualExpenses,
        valuatorInput.cleanbiScore,
        valuatorInput.cleanbiGrade,
      );
      const equipmentBreakdown = calculateTotalEquipmentFMV(valuatorInput.equipment);

      const sde = business.ebitda + input.financials.annualRevenue * 0.05;
      const sbaFinancing = computeSbaFinancing(valuation.totalAssetValue, sde);

      // Legitimacy guard: if the caller never scored the address, the EBITDA
      // multiple is being interpolated against a fabricated B/70 baseline.
      // Surface this honestly rather than returning a confident-looking number.
      const calibratedToAddress = input.cleanbiScore != null && !!input.cleanbiGrade;
      const confidence = calibratedToAddress ? business.confidenceLevel : "low";
      const methodology = calibratedToAddress
        ? valuation.methodology
        : `${valuation.methodology} (uncalibrated baseline — score the address for a location-adjusted estimate)`;

      const response: any = {
        success: true,
        tier,
        gated: !isPro,
        calibratedToAddress,
        cleanbi: {
          score: valuatorInput.cleanbiScore,
          grade: valuatorInput.cleanbiGrade,
          address: input.address || null,
          calibrated: calibratedToAddress,
        },
        preview: {
          valuationRange: valuation.valuationRange,
          midpoint: Math.round(
            (valuation.valuationRange.min + valuation.valuationRange.max) / 2,
          ),
          methodology,
          confidence,
          ebitda: Math.round(business.ebitda),
          ebitdaMultiple: Number(business.ebitdaMultiple.toFixed(2)),
        },
      };

      if (isPro) {
        response.full = {
          equipment: {
            totalFMV: equipmentBreakdown.totalFMV,
            totalOriginalCost: equipmentBreakdown.totalOriginalCost,
            weightedAge: Number(equipmentBreakdown.weightedAge.toFixed(1)),
            items: equipmentBreakdown.valuations.map((v) => ({
              machineType: v.item.machineType,
              brand: v.item.brand,
              quantity: v.item.quantity,
              ageYears: v.item.ageYears,
              currentValue: Math.round(v.currentValue),
              fairMarketValue: Math.round(v.fairMarketValue),
              depreciationRate: Number(v.depreciationRate.toFixed(3)),
              remainingLifeYears: Number(v.remainingLifeYears.toFixed(1)),
            })),
          },
          business: {
            annualRevenue: business.annualRevenue,
            annualExpenses: business.annualExpenses,
            ebitda: Math.round(business.ebitda),
            ebitdaMultiple: Number(business.ebitdaMultiple.toFixed(2)),
            ebitdaMultipleRange: business.ebitdaMultipleRange,
            businessValue: business.businessValue,
            businessValueRange: business.businessValueRange,
            cleanbiGrade: business.cleanbiGrade,
            confidenceLevel: business.confidenceLevel,
          },
          property: valuation.propertyValue,
          totalAssetValue: valuation.totalAssetValue,
          adjustments: valuation.adjustments,
          sbaFinancing,
        };
      }

      return res.json(response);
    } catch (err: any) {
      console.error("[valuation-public-estimate] error", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Calculation failed",
      });
    }
  },
);

/**
 * POST /api/valuation/save-as-property
 *
 * Auth required. Converts the public-estimator form into a tracked
 * `ownerProperties` row, plus a first month financial snapshot and equipment
 * inventory. Returns redirect URL to /my-laundromat for the new property.
 */
router.post("/api/valuation/save-as-property", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({
      success: false,
      requiresAuth: true,
      message: "Sign in to save this valuation and track it monthly.",
      loginUrl: `/sign-in?redirect_url=%2Fvaluation-calculator`,
    });
  }

  try {
    const saveSchema = valuationInputSchema.extend({
      name: z.string().min(1).max(120).optional(),
      address: z.string().min(5).max(500),
    });
    const parsed = saveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid input",
        details: parsed.error.errors,
      });
    }

    const input = parsed.data;
    const propertyName =
      input.name || `Valuation: ${(input.address.split(",")[0] || "").slice(0, 80)}`;

    const totalMachines = (input.equipment ?? []).reduce(
      (sum, e) => sum + e.quantity,
      0,
    );

    const now = new Date();
    const month = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRev = Math.round((input.financials.annualRevenue || 0) / 12);
    const monthlyExp = Math.round((input.financials.annualExpenses || 0) / 12);

    // Wrap all writes in a transaction so a mid-flight failure doesn't leave
    // an orphaned property without snapshots / equipment.
    const propertyId = await db.transaction(async (tx) => {
      const [property] = await tx
        .insert(ownerProperties)
        .values({
          userId,
          name: propertyName,
          address: input.address,
          cleanbiScore: input.cleanbiScore ?? null,
          cleanbiGrade: input.cleanbiGrade ?? null,
          monthlyRent: input.financials.monthlyRent || null,
          machineCount: totalMachines || null,
        })
        .returning();

      if (monthlyRev > 0 || monthlyExp > 0) {
        await tx.insert(ownerFinancialSnapshots).values({
          propertyId: property.id,
          month,
          grossRevenue: monthlyRev,
          utilities: input.financials.monthlyUtilities || 0,
          rent: input.financials.monthlyRent || 0,
          labor: Math.round((input.financials.laborCosts || 0) / 12),
          netIncome: monthlyRev - monthlyExp,
        });
      }

      // ownerEquipment has no `quantity` column — insert one row per unit so
      // downstream sums (My Laundromat valuation, Equipment Vault) match the
      // estimate we just showed the user. Cap per save at 200 rows to bound
      // the transaction; UI side already validates quantity ≤ 500 per line.
      if (input.equipment && input.equipment.length > 0) {
        const equipmentRows: any[] = [];
        for (const eq of input.equipment) {
          const purchaseDate = new Date(now);
          purchaseDate.setFullYear(now.getFullYear() - Math.round(eq.ageYears));
          const unitPrice = Math.round(eq.purchaseCost);
          const qty = Math.min(Math.max(1, eq.quantity), 200);
          for (let i = 0; i < qty; i++) {
            equipmentRows.push({
              propertyId: property.id,
              brand: eq.brand,
              machineType: eq.machineType,
              capacity: eq.capacity || "large",
              purchaseDate,
              purchasePrice: unitPrice,
              condition: eq.condition || "good",
            });
          }
          if (equipmentRows.length >= 1000) break;
        }
        if (equipmentRows.length > 0) {
          await tx.insert(ownerEquipment).values(equipmentRows);
        }
      }

      return property.id;
    });

    return res.json({
      success: true,
      propertyId,
      redirectUrl: `/my-laundromat?propertyId=${propertyId}`,
      message: "Valuation saved. Track it monthly with weekly competitor alerts.",
    });
  } catch (err: any) {
    console.error("[valuation-save-as-property] error", err);
    return res.status(500).json({
      success: false,
      error: err.message || "Save failed",
    });
  }
});

export default router;
