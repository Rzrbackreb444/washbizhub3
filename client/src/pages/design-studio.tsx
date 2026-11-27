import { equipmentLibrary } from "@shared/schema";
import { EquipmentItem2025, PricingTier } from "@/lib/equipment-database-2025";

export type PricingTierKey = keyof PricingTier;

export interface PlacedEquipment {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  rotation: number;
  equipment: typeof equipmentLibrary[number] & {
    brand?: string;
    model?: string;
    pricing?: PricingTier;
    roiMonthly?: number;
    gForce?: number;
    notes?: string;
  };
}

export interface HistoryState {
  equipment: PlacedEquipment[];
  dimensions: { width: number; depth: number };
}

export interface StarterTemplate {
  id: string;
  name: string;
  description: string;
  sqft: number;
  icon: any;
  dimensions: { width: number; depth: number };
  equipment: Array<{
    equipmentId: string;
    x: number;
    y: number;
    rotation: number;
  }>;
}

export interface AISuggestion {
  roomSize: 'small' | 'medium' | 'large';
  sqft: number;
  recommendedWashers: number;
  recommendedDryers: number;
  projectedMonthlyRevenue: number;
  projectedAnnualRevenue: number;
  cleanbiScore: number;
  equipmentCost: number;
  washerPlacement: string;
  dryerPlacement: string;
  additionalTips: string[];
}

export interface LocationContext {
  address: string;
  cleanbiScore: number;
  grade: string;
  medianIncome: number;
  populationDensity: number;
  competitorCount: number;
  trafficScore: number;
  opportunityLevel: string;
  revenueMultiplier: number;
  notes: string;
}

export interface RevenueBreakdown {
  washers: number;
  dryers: number;
  vending: number;
  atm: number;
  dogwash: number;
  changer: number;
  arcade: number;
}