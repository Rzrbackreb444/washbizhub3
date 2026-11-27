/**
 * Client-side CSV export for Deal Simulator results.
 *
 * Builds a 3-section CSV (Year-1 P&L, 10-yr DCF, equipment schedule) and
 * triggers a download via a Blob URL — no server round-trip, no xlsx dep.
 * The CSV mirrors what the Lender Narrative PDF prints so a banker can
 * paste it straight into their underwriting spreadsheet.
 */
import type { SimulationResult } from "@shared/simulator-types";

function escape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function row(...cells: unknown[]): string {
  return cells.map(escape).join(",");
}

export function buildSimulatorCsv(result: SimulationResult): string {
  const lines: string[] = [];
  const yt = result.yearTotals;
  const generated = new Date().toISOString().slice(0, 10);

  lines.push(row("WashBizHub Deal Simulator — Pro Forma Export"));
  lines.push(row("Address", result.meta.addressLabel));
  lines.push(row("Generated", generated));
  lines.push(row("Operating mode", result.meta.operatingMode));
  lines.push(row("Region", result.meta.region));
  lines.push(row("Sq ft", result.meta.sqFt));
  lines.push(row("CLEANBI score", result.meta.cleanbiScore));
  lines.push("");

  lines.push(row("Year-1 P&L"));
  lines.push(row("Line item", "USD"));
  lines.push(row("Revenue — vend", yt.vendRevenue));
  lines.push(row("Revenue — WDF", yt.wdfRevenue));
  lines.push(row("Revenue — contracts", yt.contractRevenue));
  lines.push(row("Revenue — total", yt.revenue));
  lines.push(row("COGS", yt.cogs));
  lines.push(row("Utilities", yt.utilitiesCost));
  lines.push(row("Supplies", yt.suppliesCost));
  lines.push(row("BOD surcharge", yt.bodSurchargeCost));
  lines.push(row("Rent", yt.rentCost));
  lines.push(row("Labor", yt.laborCost));
  lines.push(row("Insurance", yt.insuranceCost));
  lines.push(row("Card processing", yt.cardProcessingCost));
  lines.push(row("Other OpEx", yt.otherOpexCost));
  lines.push(row("Repair", yt.repairCost));
  lines.push(row("Working-capital interest", yt.workingCapitalCost));
  lines.push(row("Equipment depreciation", yt.equipmentDepreciation));
  lines.push(row("Building depreciation", yt.buildingDepreciation));
  lines.push(row("Income tax (Yr 1)", yt.taxExpense ?? 0));
  lines.push(row("EBITDA", yt.ebitda));
  lines.push(row("NOI", yt.noi));
  if (yt.sde != null) lines.push(row("SDE", yt.sde));
  lines.push("");

  lines.push(row("Underwriting"));
  lines.push(row("DSCR Yr-1", yt.dscr));
  lines.push(row("Cash-on-cash %", yt.cashOnCashPct));
  lines.push(row("10-yr DCF IRR %", yt.dcfIrrPct));
  lines.push(row("Payback (yrs)", yt.paybackYears));
  lines.push(row("SBA verdict", result.sbaVerdict.status));
  lines.push(row("Conventional verdict", result.conventionalVerdict.status));
  lines.push(row("USDA B&I verdict", result.usdaVerdict.status));
  lines.push("");

  lines.push(row("10-year DCF projection"));
  lines.push(row("Year", "Revenue", "NOI", "Free cash flow"));
  for (const cf of result.cashFlows) {
    lines.push(row(cf.year, cf.revenue, cf.noi, cf.freeCashFlow));
  }
  lines.push(row("Terminal value (end Yr 10)", "", "", result.terminalValue));
  lines.push("");

  if (result.equipmentSchedule?.machines?.length) {
    lines.push(row("Equipment schedule (per-machine book value)"));
    lines.push(row("ID", "Kind", "Brand", "Model", "Capacity lb", "Age yr", "Basis (new)", "Book value now", "End-of-life year"));
    for (const m of result.equipmentSchedule.machines) {
      lines.push(row(
        m.id, m.kind, m.brand ?? "", m.model ?? "",
        m.capacityLb, m.ageYears,
        m.basisNew, m.bookValueNow, m.endOfUsefulLifeYearFromNow,
      ));
    }
  }

  if (result.monteCarlo) {
    lines.push("");
    lines.push(row("Monte Carlo confidence bands"));
    lines.push(row("Metric", "P10 (downside)", "P50 (median)", "P90 (upside)"));
    lines.push(row("Year-1 NOI", result.monteCarlo.noi.p10, result.monteCarlo.noi.p50, result.monteCarlo.noi.p90));
    lines.push(row("Year-1 DSCR", result.monteCarlo.dscr.p10, result.monteCarlo.dscr.p50, result.monteCarlo.dscr.p90));
    lines.push(row("% iterations SBA-ready", "", `${result.monteCarlo.sbaReadyPct}%`, ""));
    lines.push(row("Iterations", "", result.monteCarlo.iterations, ""));
  }

  return lines.join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  if (typeof window === "undefined") return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 0);
}
