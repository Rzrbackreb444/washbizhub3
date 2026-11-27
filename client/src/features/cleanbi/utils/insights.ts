/**
 * AI/strategic insight generators and supporting utilities extracted from
 * cleanbi-explorer.tsx. Pure data-transformation functions — no React.
 */
import type { AnalysisResult, Competitor, StrategicInsight } from "../types";
import {
  Sparkles,
  DollarSign,
  AlertTriangle,
  Flame,
  Users,
  Star,
  Building2,
  CheckCircle2,
  Footprints,
  Car,
  TrendingUp,
  MapPin,
} from "lucide-react";

// ── Utility helpers ───────────────────────────────────────────────────────────

export function getPercentile(score: number): number {
  if (score >= 85) return Math.max(1, Math.round((100 - score) * 0.5));
  if (score >= 70) return Math.round(10 + (85 - score) * 0.8);
  if (score >= 55) return Math.round(25 + (70 - score) * 1.5);
  return Math.round(50 + (55 - score) * 1.2);
}

export function generateCategoryScores(
  overallScore: number,
  data?: AnalysisResult,
): Record<string, { score: number; label: string; icon: any }> {
  const base = overallScore;
  const popFactor = data?.populationDensity
    ? Math.min(100, data.populationDensity / 50)
    : base;
  const incomeFactor = data?.medianIncome
    ? Math.min(100, data.medianIncome / 800)
    : base;
  const trafficFactor = data?.trafficScore || base;
  const compFactor =
    data?.competitorCount !== undefined
      ? Math.max(30, 100 - data.competitorCount * 8)
      : base;

  return {
    "Customer Base": {
      score: Math.round(
        Math.min(100, Math.max(0, (popFactor + incomeFactor) / 2)),
      ),
      label: "Population & income density",
      icon: Users,
    },
    "Location Quality": {
      score: Math.round(Math.min(100, Math.max(0, trafficFactor))),
      label: "Traffic, visibility & access",
      icon: MapPin,
    },
    Competition: {
      score: Math.round(Math.min(100, Math.max(0, compFactor))),
      label: "Market saturation analysis",
      icon: Building2,
    },
    "Income Level": {
      score: Math.round(Math.min(100, Math.max(0, incomeFactor))),
      label: "Area household income",
      icon: DollarSign,
    },
    "Growth Potential": {
      score: Math.round(Math.min(100, Math.max(0, base + 5))),
      label: "Future development outlook",
      icon: TrendingUp,
    },
    Walkability: {
      score:
        data?.walkScore || Math.round(Math.min(100, Math.max(0, base - 3))),
      label: "Walk, transit & bike scores",
      icon: Footprints,
    },
  };
}

/**
 * Converts the `categoryScores` record (output of generateCategoryScores) into
 * the `Factor[]` shape expected by CLEANBIRadarChart.
 */
export function categoryScoresToFactors(
  categoryScores: Record<string, { score: number; label: string; icon: any }>,
): Array<{ name: string; score: number; weight: number; category: string }> {
  return Object.entries(categoryScores).map(([name, data]) => ({
    name,
    score: data.score,
    weight: 1,
    category: name,
  }));
}

// ── HOT_MARKETS constant ──────────────────────────────────────────────────────

export const HOT_MARKETS = [
  {
    city: "Houston, TX",
    address: "4521 Westheimer Rd, Houston, TX 77027",
    tag: "High Demand",
  },
  {
    city: "Phoenix, AZ",
    address: "3401 N Central Ave, Phoenix, AZ 85012",
    tag: "Fast Growing",
  },
  {
    city: "Atlanta, GA",
    address: "688 Ponce De Leon Ave NE, Atlanta, GA 30308",
    tag: "Underserved",
  },
  {
    city: "Dallas, TX",
    address: "2817 Greenville Ave, Dallas, TX 75206",
    tag: "High Income",
  },
  {
    city: "Charlotte, NC",
    address: "1601 Central Ave, Charlotte, NC 28205",
    tag: "Emerging",
  },
  {
    city: "Tampa, FL",
    address: "2223 N Dale Mabry Hwy, Tampa, FL 33607",
    tag: "High Renter %",
  },
  {
    city: "Nashville, TN",
    address: "2413 Elliston Pl, Nashville, TN 37203",
    tag: "Booming",
  },
  {
    city: "Denver, CO",
    address: "1544 S Broadway, Denver, CO 80210",
    tag: "High Density",
  },
];

// ── generateStrategicInsights ─────────────────────────────────────────────────

export function generateStrategicInsights(
  data: AnalysisResult,
  competitors: Competitor[],
): { verdict: string; insights: StrategicInsight[] } {
  const insights: StrategicInsight[] = [];
  const verdictParts: string[] = [];

  const grade = data.grade;
  const score = data.cleanbiScore;
  const pop = data.populationDensity;
  const income = data.medianIncome;
  const compCount = data.competitorCount;
  const walk = data.walkScore ?? 0;
  const traffic = data.trafficScore;

  const locType = (data as any).locationType || "potential_site";
  const isExisting = locType === "existing_laundromat";
  const isPotential = locType === "potential_site";

  if (grade === "A") {
    if (isExisting) {
      verdictParts.push(
        `This operating laundromat scores an exceptional ${score}/100.`,
      );
      verdictParts.push(
        "Strong fundamentals across all metrics — focus on optimization, premium services, and maximizing revenue per square foot.",
      );
    } else if (isPotential) {
      verdictParts.push(
        `This location scores an exceptional ${score}/100 for laundromat potential.`,
      );
      verdictParts.push(
        "Demographics, low competition, and accessibility make this a prime site for a new laundromat.",
      );
    } else {
      verdictParts.push(
        `This is an exceptional location scoring ${score}/100.`,
      );
      verdictParts.push(
        "If converted to a laundromat, strong fundamentals across demographics, competition, and accessibility indicate high viability.",
      );
    }
  } else if (grade === "B") {
    if (isExisting) {
      verdictParts.push(
        `This operating laundromat scores a solid ${score}/100.`,
      );
      verdictParts.push(
        "Good fundamentals in place — targeted improvements could push this into A-grade territory and significantly boost profitability.",
      );
    } else if (isPotential) {
      verdictParts.push(
        `This location scores ${score}/100 for laundromat potential — a strong candidate for a new build.`,
      );
      verdictParts.push(
        "Key market indicators are favorable. A few strategic considerations could make this an even stronger opportunity.",
      );
    } else {
      verdictParts.push(
        `A solid location scoring ${score}/100 with good investment potential.`,
      );
      verdictParts.push(
        "Key metrics are favorable — a few strategic improvements could push this into A-grade territory.",
      );
    }
  } else if (grade === "C") {
    if (isExisting) {
      verdictParts.push(
        `This operating laundromat scores ${score}/100 and has room for improvement.`,
      );
      verdictParts.push(
        "Operational changes and strategic investments could significantly improve performance.",
      );
    } else if (isPotential) {
      verdictParts.push(
        `This location scores ${score}/100 for laundromat potential — viable with the right approach.`,
      );
      verdictParts.push(
        "Market conditions are workable but require careful planning and strong execution.",
      );
    } else {
      verdictParts.push(`A fair opportunity scoring ${score}/100.`);
      verdictParts.push(
        "This location has potential but will require a strong operator to maximize returns.",
      );
    }
  } else {
    if (isExisting) {
      verdictParts.push(
        `This operating laundromat scores ${score}/100 and faces some headwinds.`,
      );
      verdictParts.push(
        "Strategic repositioning, equipment upgrades, or service diversification may be needed.",
      );
    } else if (isPotential) {
      verdictParts.push(
        `This location scores ${score}/100 — challenging conditions for a new laundromat.`,
      );
      verdictParts.push(
        "Consider the specific market factors below carefully before committing capital to this site.",
      );
    } else {
      verdictParts.push(
        `This location scores ${score}/100 and needs strategic work before it becomes a strong investment.`,
      );
      verdictParts.push(
        "Consider the specific improvement areas below before committing capital.",
      );
    }
  }

  if (income >= 70000 && compCount <= 3) {
    insights.push({
      icon: Sparkles,
      title: "Premium pricing opportunity",
      detail: `High median income ($${Math.round(income / 1000)}k) with only ${compCount} competitor${compCount !== 1 ? "s" : ""} — price above market average and offer premium wash/fold services.`,
      type: "strength",
    });
  } else if (income >= 60000) {
    insights.push({
      icon: DollarSign,
      title: "Strong income demographics",
      detail: `Median household income of $${Math.round(income / 1000)}k supports consistent spending on laundry services. Target WDF and premium machines.`,
      type: "strength",
    });
  } else if (income < 45000) {
    insights.push({
      icon: AlertTriangle,
      title: "Value-conscious market",
      detail: `Lower median income ($${Math.round(income / 1000)}k) means price sensitivity. Focus on volume, keep vend prices competitive, and consider loyalty programs.`,
      type: "caution",
    });
  }

  if (pop >= 4000 && compCount <= 2) {
    insights.push({
      icon: Flame,
      title: "Underserved high-density area",
      detail: `${Math.round(pop).toLocaleString()} people/mi² with only ${compCount} competitor${compCount !== 1 ? "s" : ""} — this is a goldmine zone with unmet demand.`,
      type: "strength",
    });
  } else if (pop >= 2500) {
    insights.push({
      icon: Users,
      title: "Strong population density",
      detail: `${Math.round(pop).toLocaleString()} people/mi² provides a solid customer base. Focus on capacity and turn times to capture demand.`,
      type: "strength",
    });
  } else if (pop < 1000) {
    insights.push({
      icon: AlertTriangle,
      title: "Low population density",
      detail: `Only ${Math.round(pop).toLocaleString()} people/mi² — you'll need to draw customers from a wider radius. Consider visibility, signage, and extended hours.`,
      type: "caution",
    });
  }

  const lowRated = competitors.filter((c) => c.rating > 0 && c.rating < 3.5);
  if (lowRated.length > 0) {
    insights.push({
      icon: Star,
      title: `${lowRated.length} competitor${lowRated.length > 1 ? "s" : ""} rated below 3.5 stars`,
      detail: `${lowRated
        .map((c) => `${c.name} (${c.rating}★)`)
        .slice(0, 3)
        .join(
          ", ",
        )} — capture their dissatisfied customers with cleaner facilities and better service.`,
      type: "opportunity",
    });
  }

  if (compCount >= 6) {
    insights.push({
      icon: Building2,
      title: "Saturated competitive landscape",
      detail: `${compCount} competitors nearby creates pricing pressure. Differentiate with premium equipment, WDF services, pickup/delivery, or extended hours.`,
      type: "caution",
    });
  } else if (compCount === 0) {
    insights.push({
      icon: CheckCircle2,
      title: "No direct competitors",
      detail:
        "Zero competitors nearby — first-mover advantage. Validate demand with population and renter data before committing.",
      type: "opportunity",
    });
  }

  if (walk >= 70) {
    insights.push({
      icon: Footprints,
      title: "Excellent walkability",
      detail: `Walk score of ${walk} means strong foot traffic and walk-in customers. Prime for drop-off WDF services — customers can walk back to pick up.`,
      type: "strength",
    });
  } else if (walk >= 50) {
    insights.push({
      icon: Footprints,
      title: "Moderate walkability",
      detail: `Walk score of ${walk} — ensure adequate parking and consider visibility from main roads to compensate for moderate foot traffic.`,
      type: "opportunity",
    });
  } else if (walk > 0 && walk < 35) {
    insights.push({
      icon: Car,
      title: "Car-dependent location",
      detail: `Low walk score (${walk}) means most customers will drive. Ensure ample parking, good road visibility, and consider pickup/delivery to expand your reach.`,
      type: "caution",
    });
  }

  if (traffic >= 80) {
    insights.push({
      icon: Car,
      title: "High traffic corridor",
      detail: `Traffic score of ${traffic}/100 — excellent drive-by visibility. Invest in strong signage and a well-lit exterior to maximize conversions.`,
      type: "strength",
    });
  }

  if (income >= 55000 && walk >= 60 && compCount <= 4) {
    insights.push({
      icon: TrendingUp,
      title: "Wash-dry-fold opportunity",
      detail:
        "Income level, walkability, and moderate competition make this ideal for premium WDF services — a high-margin revenue stream.",
      type: "opportunity",
    });
  }

  return { verdict: verdictParts.join(" "), insights: insights.slice(0, 6) };
}

// ── generateExecutiveSummary ──────────────────────────────────────────────────

export function generateExecutiveSummary(
  data: AnalysisResult,
  competitors: Competitor[],
): {
  headline: string;
  bullets: {
    label: string;
    detail: string;
    sentiment: "positive" | "neutral" | "caution";
  }[];
  bottomLine: string;
} {
  const grade = data.grade;
  const score = data.cleanbiScore;
  const pop = data.populationDensity;
  const income = data.medianIncome;
  const compCount = data.competitorCount;
  const walk = data.walkScore ?? 0;
  const traffic = data.trafficScore;
  const cityName = data.address.split(",").slice(-2).join(",").trim();

  const locType = (data as any).locationType || "potential_site";
  const isExisting = locType === "existing_laundromat";
  const isPotential = locType === "potential_site";

  let headline: string;
  if (isExisting) {
    headline =
      grade === "A"
        ? `This ${cityName} laundromat scores in the top tier — a well-positioned operation with strong market fundamentals.`
        : grade === "B"
          ? `A solid operating laundromat in ${cityName} with room to optimize revenue and efficiency.`
          : grade === "C"
            ? `This ${cityName} laundromat has workable fundamentals but would benefit from strategic improvements.`
            : `This operating laundromat in ${cityName} faces market challenges — consider the operational recommendations below.`;
  } else if (isPotential) {
    headline =
      grade === "A"
        ? `This ${cityName} location is a top-tier site for a new laundromat — demographics, competition, and accessibility all align.`
        : grade === "B"
          ? `A strong candidate for a new laundromat in ${cityName} — favorable market conditions with room to capitalize.`
          : grade === "C"
            ? `This ${cityName} location shows potential for a laundromat but requires careful market entry planning.`
            : `Challenging conditions for a new laundromat in ${cityName} — review the market factors below before committing.`;
  } else {
    headline =
      grade === "A"
        ? `This ${cityName} location shows exceptional potential for a laundromat if converted from its current use.`
        : grade === "B"
          ? `A strong location in ${cityName} with solid fundamentals and room to optimize further.`
          : grade === "C"
            ? `This ${cityName} location has workable fundamentals but requires a strategic approach.`
            : `This location in ${cityName} faces headwinds — success depends on strong execution and differentiation.`;
  }

  const bullets: {
    label: string;
    detail: string;
    sentiment: "positive" | "neutral" | "caution";
  }[] = [];

  if (pop >= 3000) {
    bullets.push({
      label: "Dense customer base",
      detail: `${Math.round(pop).toLocaleString()} people/mi² — above the 2,500 threshold for strong self-service demand`,
      sentiment: "positive",
    });
  } else if (pop >= 1500) {
    bullets.push({
      label: "Moderate density",
      detail: `${Math.round(pop).toLocaleString()} people/mi² — adequate for a well-positioned laundromat`,
      sentiment: "neutral",
    });
  } else {
    bullets.push({
      label: "Low density area",
      detail: `${Math.round(pop).toLocaleString()} people/mi² — you'll need to draw from a wider catchment area`,
      sentiment: "caution",
    });
  }

  if (income >= 65000 && compCount <= 3) {
    bullets.push({
      label: "Premium pricing zone",
      detail: `$${Math.round(income / 1000)}k median income with only ${compCount} competitor${compCount !== 1 ? "s" : ""} — supports above-market vend prices`,
      sentiment: "positive",
    });
  } else if (compCount <= 2) {
    bullets.push({
      label: "Low competition",
      detail: `Only ${compCount} competitor${compCount !== 1 ? "s" : ""} nearby — significant first-mover or upgrade advantage`,
      sentiment: "positive",
    });
  } else if (compCount >= 6) {
    bullets.push({
      label: "Competitive market",
      detail: `${compCount} competitors within radius — differentiation through WDF, equipment quality, or hours is essential`,
      sentiment: "caution",
    });
  } else {
    bullets.push({
      label: "Moderate competition",
      detail: `${compCount} competitor${compCount !== 1 ? "s" : ""} nearby — manageable with the right positioning`,
      sentiment: "neutral",
    });
  }

  const weakComps = competitors.filter((c) => c.rating > 0 && c.rating < 3.5);
  if (weakComps.length > 0) {
    bullets.push({
      label: "Vulnerable competitors",
      detail: `${weakComps.length} nearby laundromat${weakComps.length > 1 ? "s" : ""} rated below 3.5 stars — dissatisfied customers ready to switch`,
      sentiment: "positive",
    });
  } else if (traffic >= 75) {
    bullets.push({
      label: "High visibility corridor",
      detail: `Traffic score of ${traffic}/100 — excellent drive-by exposure for signage and impulse visits`,
      sentiment: "positive",
    });
  } else if (walk >= 65) {
    bullets.push({
      label: "Walkable location",
      detail: `Walk score of ${walk} — strong foot traffic supports walk-in and WDF drop-off customers`,
      sentiment: "positive",
    });
  } else if (income >= 50000) {
    bullets.push({
      label: "Solid income area",
      detail: `$${Math.round(income / 1000)}k median income supports consistent spending on laundry services`,
      sentiment: "neutral",
    });
  } else {
    bullets.push({
      label: "Market positioning key",
      detail: `Focus on value pricing, clean facilities, and extended hours to build a loyal customer base in this area`,
      sentiment: "neutral",
    });
  }

  let bottomLine: string;
  if (isExisting) {
    bottomLine =
      grade === "A"
        ? "This laundromat is performing well in a strong market. Focus on maximizing revenue through premium services, WDF, and operational efficiency."
        : grade === "B"
          ? "Solid operation with clear paths to improvement. Review the category breakdown to identify high-impact optimizations."
          : grade === "C"
            ? "Room for improvement exists. Focus on the weakest categories below — even small gains can significantly impact profitability."
            : "This operation needs strategic attention. Consider equipment upgrades, service additions, or competitive repositioning.";
  } else if (isPotential) {
    bottomLine =
      grade === "A"
        ? "This is a prime site for a new laundromat. Demographics and low competition align perfectly — move quickly on due diligence."
        : grade === "B"
          ? "Strong potential for a new laundromat here. Review the breakdown to plan your market entry strategy."
          : grade === "C"
            ? "Viable site but requires careful planning. Study competition and demographics to build a differentiated concept."
            : "Challenging market conditions for a new build. Ensure you have a clear competitive advantage before committing capital.";
  } else {
    bottomLine =
      grade === "A"
        ? "Exceptional market conditions for a laundromat at this location. The area is underserved and demographics are ideal."
        : grade === "B"
          ? "Solid investment potential with identifiable upside. Review the category breakdown to see exactly where the opportunity lies."
          : grade === "C"
            ? "Viable but not a slam dunk. Study the competition analysis and score breakdown to understand the specific challenges."
            : "Proceed with caution. The detailed breakdown below will help you understand whether the challenges here are solvable.";
  }

  return { headline, bullets, bottomLine };
}

// ── generateAIInsight ─────────────────────────────────────────────────────────

export function generateAIInsight(
  data: AnalysisResult,
  competitors: Competitor[],
): string {
  const grade = data.grade;
  const score = data.cleanbiScore;
  const pop = data.populationDensity;
  const income = data.medianIncome;
  const compCount = data.competitorCount;
  const walk = data.walkScore ?? 0;
  const locType = (data as any).locationType || "potential_site";
  const weakComps = competitors.filter((c) => c.rating > 0 && c.rating < 3.5);
  const cityShort =
    data.address.split(",")[1]?.trim() || data.address.split(",")[0];

  const strengths: string[] = [];
  const concerns: string[] = [];

  if (pop >= 3000) strengths.push("strong population density");
  else if (pop < 1500) concerns.push("low population density");

  if (compCount <= 2)
    strengths.push(
      `only ${compCount} competitor${compCount !== 1 ? "s" : ""} nearby`,
    );
  else if (compCount >= 6)
    concerns.push(`${compCount} competitors in the area`);

  if (income >= 55000)
    strengths.push(`$${Math.round(income / 1000)}k median income`);
  else if (income < 35000) concerns.push("below-average income levels");

  if (walk >= 70) strengths.push("high walkability");
  if (weakComps.length > 0)
    strengths.push(
      `${weakComps.length} poorly-rated competitor${weakComps.length > 1 ? "s" : ""} to capture`,
    );

  let opener: string;
  if (locType === "existing_laundromat") {
    opener =
      grade === "A" || grade === "B"
        ? `This ${cityShort} laundromat is well-positioned`
        : `This ${cityShort} laundromat has room to improve`;
  } else {
    opener =
      grade === "A" || grade === "B"
        ? `${cityShort} looks strong for a laundromat`
        : `${cityShort} requires careful planning`;
  }

  let detail = "";
  if (strengths.length > 0) {
    detail += strengths.slice(0, 3).join(", ");
  }
  if (concerns.length > 0) {
    detail +=
      (strengths.length > 0 ? " — but watch for " : "challenges include ") +
      concerns.slice(0, 2).join(" and ");
  }

  let closer: string;
  if (grade === "A")
    closer = `A realistic path to $100k+ annual revenue with the right execution.`;
  else if (grade === "B")
    closer = `Good upside potential with focused positioning.`;
  else if (grade === "C")
    closer = `Can work with differentiation and strong operations.`;
  else closer = `Proceed carefully — review the breakdown below.`;

  if (detail) {
    return `${opener} — ${detail}. ${closer}`;
  }
  return `${opener}. ${closer}`;
}
