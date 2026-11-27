import { Router, Request, Response } from "express";
import { z } from "zod";
import { enrichCLEANBIData } from "./cleanbi-data-enrichment";
import { calculateCLEANBIMasterScore, calculateQuickCLEANBIScore } from "./cleanbi-master-formulas";
import { authenticateApiKey, checkPermission, type AuthenticatedRequest } from "./api-auth-middleware";

const router = Router();

router.get("/healthcheck", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    service: "CLEANBI API",
  });
});

const scoreSchema = z.object({
  address: z.string().min(1, "Address is required"),
});

router.post(
  "/cleanbi/score",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;

    if (!checkPermission(apiKey, "cleanbi:score")) {
      return res.status(403).json({
        error: "forbidden",
        message:
          "API key does not have 'cleanbi:score' permission",
      });
    }

    const validation = scoreSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "validation_error",
        message: "Invalid request body",
        details: validation.error.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const { address } = validation.data;

    try {
      (req as any)._creditsUsed = 1;

      const enrichedData = await enrichCLEANBIData(address, {
        tier: "pro",
        includeCompetitors: true,
      });

      // /cleanbi/score is a lightweight location-only endpoint — it does NOT
      // accept financial/lease/equipment inputs, so we use the location-only
      // quickScore to avoid emitting a phantom score built from industry
      // defaults. API consumers needing the full 17-factor score should use
      // /cleanbi/analyze and supply real operating inputs.
      const quickScore = calculateQuickCLEANBIScore(enrichedData);
      const opportunityLevel = getOpportunityLevel(quickScore.score, enrichedData.competition.count);

      res.json({
        success: true,
        data: {
          address: enrichedData.formattedAddress,
          score: quickScore.score,
          grade: quickScore.grade,
          opportunityLevel,
          scoreType: "location_only",
          methodology: "Demographics (45%) + Competition (30%) + Business Quality (15%) + Confidence (10%). For full 17-factor score, use /cleanbi/analyze with operating inputs.",
          confidence: quickScore.confidence,
          // Backward-compat: clients on the prior contract expect `factors` keys.
          // location_only mode only computes market — financial/equipment/utilities/lease/growth
          // are returned as `null` to make "not measured" explicit (not a fake zero).
          factors: {
            market: Math.round(quickScore.score),
            financial: null,
            equipment: null,
            utilities: null,
            growth: null,
            lease: null,
          },
          competition: {
            count: enrichedData.competition.count,
            saturation: enrichedData.competition.marketSaturation,
          },
          demographics: {
            population: enrichedData.demographics.population,
            medianIncome: enrichedData.demographics.medianHouseholdIncome,
            renterPercentage: enrichedData.demographics.renterPercentage,
          },
        },
        credits: { used: 1 },
      });
    } catch (error: any) {
      if (error?.code === 'GEOCODE_FAILED') {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not geocode that address. Please verify it's a complete US address.",
        });
      }
      console.error("CLEANBI score API error:", error.message);
      res.status(500).json({
        error: "internal_error",
        message: "Failed to calculate CLEANBI score",
      });
    }
  }
);

const analyzeSchema = z.object({
  address: z.string().min(1, "Address is required"),
  includeCompetitors: z.boolean().optional().default(true),
  includeDemographics: z.boolean().optional().default(true),
  includeProperty: z.boolean().optional().default(false),
  // Optional operating inputs — when supplied, the full 17-factor score uses
  // them; when omitted, those factors fall back to industry defaults and
  // `inputCompleteness` in the response will flag which sections are estimated.
  financialInputs: z.object({
    grossRevenue: z.number().positive().optional(),
    netProfit: z.number().optional(),
    monthlyRent: z.number().positive().optional(),
    machineCount: z.number().int().positive().optional(),
    ebitda: z.number().optional(),
    annualDebtService: z.number().nonnegative().optional(),
    turnsPerDay: z.number().nonnegative().optional(),
  }).optional(),
  leaseInputs: z.object({
    yearsRemaining: z.number().nonnegative().optional(),
    annualEscalation: z.number().optional(),
    hasExclusiveUse: z.boolean().optional(),
  }).optional(),
  equipmentInputs: z.object({
    avgMachineAge: z.number().nonnegative().optional(),
    brandScores: z.array(z.number()).optional(),
    hasHighSpinExtractors: z.boolean().optional(),
    hasSingleLoadTops: z.boolean().optional(),
    hasSmartPayment: z.boolean().optional(),
    hasCashlessPayment: z.boolean().optional(),
  }).optional(),
  utilitiesInputs: z.object({
    monthlyGasBill: z.number().nonnegative().optional(),
    monthlyWaterBill: z.number().nonnegative().optional(),
    monthlyElectricBill: z.number().nonnegative().optional(),
    turnsPerDay: z.number().nonnegative().optional(),
  }).optional(),
  operationalInputs: z.object({
    trafficScore: z.number().min(0).max(100).optional(),
    parkingScore: z.number().min(0).max(100).optional(),
    wdfSpaceSqFt: z.number().nonnegative().optional(),
    hasDeliveryService: z.boolean().optional(),
    hasCurbsidePickup: z.boolean().optional(),
    householdSize: z.number().positive().optional(),
  }).optional(),
});

router.post(
  "/cleanbi/analyze",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;

    if (!checkPermission(apiKey, "cleanbi:analyze")) {
      return res.status(403).json({
        error: "forbidden",
        message:
          "API key does not have 'cleanbi:analyze' permission",
      });
    }

    const validation = analyzeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "validation_error",
        message: "Invalid request body",
        details: validation.error.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const {
      address,
      includeCompetitors,
      includeDemographics,
      includeProperty,
      financialInputs,
      leaseInputs,
      equipmentInputs,
      utilitiesInputs,
      operationalInputs,
    } = validation.data;

    try {
      (req as any)._creditsUsed = 5;

      const enrichedData = await enrichCLEANBIData(address, {
        tier: "enterprise",
        includeCompetitors,
        includeProperty,
        includeGrowth: true,
      });

      const masterScore = calculateCLEANBIMasterScore(
        enrichedData,
        financialInputs,
        leaseInputs,
        equipmentInputs,
        utilitiesInputs,
        operationalInputs,
      );
      const opportunityLevel = getOpportunityLevel(masterScore.cleanbiScore, enrichedData.competition.count);

      const response: any = {
        success: true,
        data: {
          address: enrichedData.formattedAddress,
          coordinates: enrichedData.coordinates,
          score: masterScore.cleanbiScore,
          grade: masterScore.grade,
          opportunityLevel,
          confidence: masterScore.confidence,
          // Trust signal: tells consumers which sections of the score are
          // backed by real input vs industry-default assumptions. When
          // verifiedWeight is low, the score should be treated as a preview.
          inputCompleteness: masterScore.inputCompleteness,
          subscores: masterScore.subscores,
          factors: masterScore.factors,
          recommendations: masterScore.recommendations,
          criticalFlags: masterScore.criticalFlags,
          gradeCap: masterScore.gradeCap,
          gradeCapApplied: masterScore.gradeCapApplied,
          rawScoreBeforeCap: masterScore.rawScoreBeforeCap,
          dataQuality: enrichedData.dataQuality,
          insights: enrichedData.insights,
        },
        credits: { used: 5 },
      };

      if (includeDemographics) {
        response.data.demographics = enrichedData.demographics;
      }

      if (includeCompetitors) {
        response.data.competition = enrichedData.competition;
      }

      if (includeProperty && enrichedData.property) {
        response.data.property = enrichedData.property;
      }

      if (enrichedData.growthSignals) {
        response.data.growthSignals = enrichedData.growthSignals;
      }

      if (enrichedData.placeDetails) {
        response.data.placeDetails = enrichedData.placeDetails;
      }

      res.json(response);
    } catch (error: any) {
      if (error?.code === 'GEOCODE_FAILED') {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not geocode that address. Please verify it's a complete US address.",
        });
      }
      console.error("CLEANBI analyze API error:", error.message);
      res.status(500).json({
        error: "internal_error",
        message: "Failed to perform CLEANBI analysis",
      });
    }
  }
);

router.get(
  "/cleanbi/competitors",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;

    if (!checkPermission(apiKey, "cleanbi:competitors")) {
      return res.status(403).json({
        error: "forbidden",
        message:
          "API key does not have 'cleanbi:competitors' permission",
      });
    }

    const address = req.query.address as string;
    const lat = req.query.lat as string;
    const lng = req.query.lng as string;

    if (!address && !(lat && lng)) {
      return res.status(400).json({
        error: "validation_error",
        message: "Provide either 'address' or both 'lat' and 'lng' query parameters",
      });
    }

    try {
      (req as any)._creditsUsed = 2;

      let searchAddress = address;

      if (!searchAddress && lat && lng) {
        searchAddress = `${lat},${lng}`;
      }

      const enrichedData = await enrichCLEANBIData(searchAddress, {
        tier: "enterprise",
        includeCompetitors: true,
      });

      res.json({
        success: true,
        data: {
          address: enrichedData.formattedAddress,
          coordinates: enrichedData.coordinates,
          competitors: enrichedData.competition.competitors,
          count: enrichedData.competition.count,
          saturation: enrichedData.competition.marketSaturation,
          avgRating: enrichedData.competition.avgCompetitorRating,
          nearestDistance: enrichedData.competition.nearestDistance,
        },
        credits: { used: 2 },
      });
    } catch (error: any) {
      if (error?.code === 'GEOCODE_FAILED') {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not geocode that address. Please verify it's a complete US address.",
        });
      }
      console.error("CLEANBI competitors API error:", error.message);
      res.status(500).json({
        error: "internal_error",
        message: "Failed to fetch competitor data",
      });
    }
  }
);

router.get(
  "/cleanbi/demographics",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;

    if (!checkPermission(apiKey, "cleanbi:demographics")) {
      return res.status(403).json({
        error: "forbidden",
        message:
          "API key does not have 'cleanbi:demographics' permission",
      });
    }

    const address = req.query.address as string;

    if (!address) {
      return res.status(400).json({
        error: "validation_error",
        message: "The 'address' query parameter is required",
      });
    }

    try {
      (req as any)._creditsUsed = 2;

      const enrichedData = await enrichCLEANBIData(address, {
        tier: "pro",
        includeCompetitors: false,
      });

      res.json({
        success: true,
        data: {
          address: enrichedData.formattedAddress,
          coordinates: enrichedData.coordinates,
          demographics: {
            population: enrichedData.demographics.population,
            populationDensity: enrichedData.demographics.populationDensity,
            medianHouseholdIncome: enrichedData.demographics.medianHouseholdIncome,
            renterPercentage: enrichedData.demographics.renterPercentage,
            housingUnits: enrichedData.demographics.housingUnits,
            vacancyRate: enrichedData.demographics.vacancyRate,
            medianAge: enrichedData.demographics.medianAge,
            povertyRate: enrichedData.demographics.povertyRate,
            laundryDemandIndex: enrichedData.demographics.laundryDemandIndex,
          },
          dataSource: enrichedData.demographics.dataSource,
          confidence: enrichedData.demographics.dataConfidence,
        },
        credits: { used: 2 },
      });
    } catch (error: any) {
      if (error?.code === 'GEOCODE_FAILED') {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not geocode that address. Please verify it's a complete US address.",
        });
      }
      console.error("CLEANBI demographics API error:", error.message);
      res.status(500).json({
        error: "internal_error",
        message: "Failed to fetch demographic data",
      });
    }
  }
);

function getOpportunityLevel(
  score: number,
  competitorCount: number
): "goldmine" | "promising" | "moderate" | "saturated" | "oversaturated" {
  if (score >= 85) {
    if (competitorCount <= 2) return "goldmine";
    if (competitorCount <= 5) return "promising";
    return "moderate";
  }
  if (score >= 70) {
    if (competitorCount <= 3) return "promising";
    if (competitorCount <= 6) return "moderate";
    return "saturated";
  }
  if (score >= 55) {
    if (competitorCount <= 4) return "moderate";
    if (competitorCount <= 7) return "saturated";
    return "oversaturated";
  }
  if (competitorCount <= 5) return "saturated";
  return "oversaturated";
}

export default router;
