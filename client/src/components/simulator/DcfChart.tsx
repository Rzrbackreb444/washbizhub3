/**
 * 10-year DCF chart — recharts AreaChart of revenue, NOI, and free cash
 * flow over the projection horizon. Renders inside the Deal Simulator
 * results panel so the user can "see" the cash-flow ramp without
 * downloading the PDF.
 *
 * Pure presentation. Takes `cashFlows` from SimulationResult.
 */
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SimulationResult } from "@shared/simulator-types";

interface Props {
  cashFlows: SimulationResult["cashFlows"];
}

function formatShort(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${Math.round(n / 1000)}k`;
  return `$${Math.round(n)}`;
}

export default function DcfChart({ cashFlows }: Props) {
  const data = useMemo(
    () =>
      cashFlows.map((cf) => ({
        year: `Yr ${cf.year}`,
        Revenue: cf.revenue,
        NOI: cf.noi,
        "Free Cash": cf.freeCashFlow,
      })),
    [cashFlows],
  );

  if (!cashFlows || cashFlows.length === 0) return null;

  return (
    <div className="w-full" data-testid="chart-dcf-10yr">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
        10-year DCF projection
      </div>
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
            <defs>
              <linearGradient id="dcf-rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.30} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dcf-noi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.30} />
                <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dcf-fcf" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-4))" stopOpacity={0.35} />
                <stop offset="95%" stopColor="hsl(var(--chart-4))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="year" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis
              tick={{ fontSize: 11 }}
              tickFormatter={formatShort}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip
              formatter={(v: number) => formatShort(v)}
              contentStyle={{
                fontSize: 12,
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 6,
              }}
            />
            <Area type="monotone" dataKey="Revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#dcf-rev)" strokeWidth={2} />
            <Area type="monotone" dataKey="NOI" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#dcf-noi)" strokeWidth={2} />
            <Area type="monotone" dataKey="Free Cash" stroke="hsl(var(--chart-4))" fillOpacity={1} fill="url(#dcf-fcf)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground flex-wrap" data-testid="chart-dcf-legend">
        <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm" style={{ background: "hsl(var(--primary))" }} /> Revenue</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm" style={{ background: "hsl(var(--chart-2))" }} /> NOI</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm" style={{ background: "hsl(var(--chart-4))" }} /> Free cash (after debt + tax)</span>
      </div>
    </div>
  );
}
