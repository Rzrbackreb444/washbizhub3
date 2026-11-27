/**
 * Client-side interpretation of /api/report-access responses for CLEANBI.
 *
 * SECURITY: the full-report UI must ONLY unlock for an explicit full
 * entitlement. A Quick Look purchase (accessType *_quick_look or
 * entitlement "quick_look") gets its own limited state — never "full".
 * Anything ambiguous fails closed to the weakest state consistent with
 * hasAccess.
 */
export type CleanbiAccessLevel = "none" | "quick_look" | "full";

export interface ReportAccessResponseLike {
  hasAccess?: boolean;
  accessType?: string | null;
  entitlement?: string | null;
}

export function resolveCleanbiAccessLevel(
  data: ReportAccessResponseLike | null | undefined,
): CleanbiAccessLevel {
  if (!data || data.hasAccess !== true) return "none";
  const accessType = String(data.accessType || "");
  const entitlement = data.entitlement ? String(data.entitlement) : null;
  // Any quick-look marker wins — a Quick Look purchase can never be "full".
  if (entitlement === "quick_look" || accessType.includes("quick_look")) {
    return "quick_look";
  }
  // Full unlock requires a recognized full-grade access type or entitlement.
  if (
    entitlement === "full_report" ||
    ["admin", "pro_subscription", "purchased", "token"].includes(accessType)
  ) {
    return "full";
  }
  // Unknown accessType with hasAccess=true: fail closed to the limited state.
  return "quick_look";
}
