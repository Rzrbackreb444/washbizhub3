/**
 * CLEANBI™ Grading System - Single Source of Truth
 *
 * MANDATORY: Chrome Web Store Style - ONLY A, B, C, Needs Work
 * NEVER use D or F grades!
 *
 * Grade thresholds:
 * - A = 85+ (Excellent opportunity)
 * - B = 70-84 (Good opportunity)
 * - C = 55-69 (Fair opportunity)
 * - Needs Work = Below 55 (Requires strategic improvements)
 *
 * Colors:
 * - A = #22C55E (green)
 * - B = #A3E635 (lime)
 * - C = #FBBF24 (amber)
 * - Needs Work = #C8A661 (brand gold)
 *
 * Brand palette:
 * - Navy = #0A1628
 * - Gold = #C8A661
 * - Teal = #2BB5B2
 */

export type CLEANBIGrade = 'A' | 'B' | 'C' | 'Needs Work';

export type OpportunityLevel =
  | 'goldmine'
  | 'promising'
  | 'moderate'
  | 'saturated'
  | 'oversaturated';

export interface GradeInfo {
  grade: CLEANBIGrade;
  label: string;
  color: string;
  background: string;
  opportunity: string;
  description: string;
  ebitdaRange: string;
  display: string;
}

/** Brand palette — use these for accents, never raw Tailwind colors. */
export const BRAND = {
  navy: '#0A1628',
  gold: '#C8A661',
  teal: '#2BB5B2',
} as const;

export const GRADE_THRESHOLDS = {
  A: 85,
  B: 70,
  C: 55,
} as const;

export const GRADE_COLORS: Record<CLEANBIGrade, string> = {
  'A': '#22C55E',
  'B': '#A3E635',
  'C': '#FBBF24',
  'Needs Work': '#C8A661',
};

/** Tinted backgrounds for grade badges and pill backgrounds. */
export const GRADE_BG: Record<CLEANBIGrade, string> = {
  'A': 'rgba(34,197,94,0.12)',
  'B': 'rgba(163,230,53,0.12)',
  'C': 'rgba(251,191,36,0.12)',
  'Needs Work': 'rgba(200,166,97,0.12)',
};

/** Short label shown next to the grade letter. */
export const GRADE_LABELS: Record<CLEANBIGrade, string> = {
  'A': 'Excellent Opportunity',
  'B': 'Good Opportunity',
  'C': 'Fair Opportunity',
  'Needs Work': 'Needs Improvement',
};

/** Opportunity-level mapping ("vibe" of the location, separate from raw score). */
export const GRADE_OPPORTUNITIES: Record<CLEANBIGrade, string> = {
  'A': 'Gold Mine Zone',
  'B': 'High Opportunity',
  'C': 'Good Potential',
  'Needs Work': 'Room to Grow',
};

export const GRADE_DESCRIPTIONS: Record<CLEANBIGrade, string> = {
  'A': 'Excellent location with high growth potential',
  'B': 'Strong fundamentals with good opportunity',
  'C': 'Moderate potential with room for optimization',
  'Needs Work': 'Strategic improvements recommended',
};

/** Typical EBITDA multiple range for the grade — used in valuation summaries. */
export const GRADE_EBITDA_RANGE: Record<CLEANBIGrade, string> = {
  'A': '4.0x – 5.5x EBITDA',
  'B': '3.0x – 4.0x EBITDA',
  'C': '2.0x – 3.0x EBITDA',
  'Needs Work': '1.5x – 2.0x EBITDA',
};

/** Opportunity-level → display label + color. Single source of truth. */
export const OPPORTUNITY_LEVELS: Record<OpportunityLevel, { label: string; color: string }> = {
  goldmine: { label: 'Gold Mine Zone', color: GRADE_COLORS['A'] },
  promising: { label: 'High Opportunity', color: GRADE_COLORS['B'] },
  moderate: { label: 'Good Potential', color: GRADE_COLORS['C'] },
  saturated: { label: 'Room to Grow', color: BRAND.gold },
  oversaturated: { label: 'Strategic Location', color: BRAND.gold },
};

/** Get the CLEANBI grade for a given score. ONLY A, B, C, Needs Work. */
export function getGrade(score: number): CLEANBIGrade {
  if (score >= GRADE_THRESHOLDS.A) return 'A';
  if (score >= GRADE_THRESHOLDS.B) return 'B';
  if (score >= GRADE_THRESHOLDS.C) return 'C';
  return 'Needs Work';
}

/** Compact display: "A" / "B" / "C" / "NW" — for tight badges. */
export function formatGradeDisplay(grade: CLEANBIGrade | string): string {
  return grade === 'Needs Work' ? 'NW' : String(grade);
}

/** Full grade information for a given score. */
export function getGradeInfo(score: number): GradeInfo {
  const grade = getGrade(score);
  return {
    grade,
    label: GRADE_LABELS[grade],
    color: GRADE_COLORS[grade],
    background: GRADE_BG[grade],
    opportunity: GRADE_OPPORTUNITIES[grade],
    description: GRADE_DESCRIPTIONS[grade],
    ebitdaRange: GRADE_EBITDA_RANGE[grade],
    display: formatGradeDisplay(grade),
  };
}

/** Look up an opportunity-level entry safely (falls back to 'moderate'). */
export function getOpportunityLevel(level: string | null | undefined) {
  if (!level) return OPPORTUNITY_LEVELS.moderate;
  return (OPPORTUNITY_LEVELS as Record<string, { label: string; color: string }>)[level]
    ?? OPPORTUNITY_LEVELS.moderate;
}

/** Validate that a grade string is valid (no D or F!). */
export function isValidGrade(grade: string): grade is CLEANBIGrade {
  return ['A', 'B', 'C', 'Needs Work'].includes(grade);
}

/** Convert legacy grades (D, F) to proper CLEANBI grades. */
export function normalizeGrade(grade: string): CLEANBIGrade {
  const upper = grade.toUpperCase();
  if (upper === 'A' || upper === 'A+' || upper === 'A-') return 'A';
  if (upper === 'B' || upper === 'B+' || upper === 'B-') return 'B';
  if (upper === 'C' || upper === 'C+' || upper === 'C-') return 'C';
  return 'Needs Work';
}
