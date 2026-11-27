/**
 * Browser-independent helpers for persisting CLEANBI recent grades.
 *
 * Extracted from RecentGradesStrip so the core storage logic can be imported
 * and tested in Node without any React/browser deps.  The component and hook
 * wrap these with the real `window.localStorage`.
 */

export const RECENT_GRADES_KEY = "cleanbi_recent_grades";

export interface StoredRecentGrade {
  address: string;
  businessName?: string;
  grade: string;
  score: number;
  timestamp: number;
}

/** Minimal storage interface — satisfied by window.localStorage or any test double. */
export interface GradeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function getRecentGradesFrom(storage: GradeStorage): StoredRecentGrade[] {
  try {
    return JSON.parse(storage.getItem(RECENT_GRADES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveRecentGradeTo(
  storage: GradeStorage,
  result: { address: string; grade: string; cleanbiScore: number },
  businessName?: string,
): void {
  const grades = getRecentGradesFrom(storage);
  const existing = grades.findIndex((g) => g.address === result.address);
  if (existing >= 0) grades.splice(existing, 1);
  grades.unshift({
    address: result.address,
    businessName: businessName || undefined,
    grade: result.grade,
    score: result.cleanbiScore,
    timestamp: Date.now(),
  });
  storage.setItem(RECENT_GRADES_KEY, JSON.stringify(grades.slice(0, 8)));
}
