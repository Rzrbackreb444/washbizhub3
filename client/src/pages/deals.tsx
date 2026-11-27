/**
 * Deals — the buyer's pipeline. Every address a user has scored becomes a
 * persistent target here, with its stage and the next step at a glance.
 */
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowRight, Loader2, MapPin, Plus, Target } from "lucide-react";

interface DealShape {
  id: number;
  address: string;
  name?: string | null;
  stage: string;
  status: string;
  cleanbiScore?: number | null;
  cleanbiGrade?: string | null;
  askingPrice?: number | null;
  updatedAt?: string;
}

const STAGE_LABEL: Record<string, string> = {
  scored: "Scored",
  simulated: "Simulated",
  memo: "Memo",
  sba: "SBA Pack",
  closing: "Closing",
  owned: "Owned",
  passed: "Passed",
};

const money = (n?: number | null) => (n == null ? null : `$${Math.round(n).toLocaleString()}`);

export default function DealsPage() {
  const { data: deals, isLoading } = useQuery<DealShape[]>({
    queryKey: ["/api/deals"],
    retry: false,
  });

  const active = (deals || []).filter((d) => d.status === "active");

  return (
    <div className="min-h-screen bg-[#07101F] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              Your pipeline
            </p>
            <h1 className="mt-1 text-2xl font-bold">Deals</h1>
            <p className="mt-1 text-sm text-white/60">
              Every target you've scored — location, valuation, equipment, simulator, memo & SBA in one workup.
            </p>
          </div>
          <Link href="/cleanbi">
            <Button className="bg-[#C8A661] font-bold text-[#0A1628]" data-testid="button-new-deal">
              <Plus className="mr-2 h-4 w-4" /> Score a new address
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#C8A661]" />
          </div>
        ) : active.length === 0 ? (
          <Card className="mt-8 border-white/10 bg-[#0A1628] p-10 text-center">
            <Target className="mx-auto h-8 w-8 text-[#C8A661]" />
            <p className="mt-3 text-lg font-semibold">No targets yet</p>
            <p className="mt-1 text-sm text-white/60">
              Score an address with CLEANBI and it lands here automatically.
            </p>
            <Link href="/deals/demo">
              <Button
                variant="outline"
                className="mt-5 border-[#C8A661]/40 bg-transparent text-white hover:bg-white/5"
                data-testid="button-see-demo"
              >
                See a full deal, end to end <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {active.map((d) => (
              <Link key={d.id} href={`/deals/${d.id}`}>
                <Card
                  className="flex flex-wrap items-center justify-between gap-3 border-white/10 bg-[#0A1628] p-4 hover-elevate"
                  data-testid={`card-deal-${d.id}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#C8A661]/15 text-sm font-bold tabular-nums text-[#C8A661]">
                      {d.cleanbiScore ?? "—"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold" data-testid={`text-deal-address-${d.id}`}>
                        {d.name || d.address}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-white/50">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {money(d.askingPrice) ? `${money(d.askingPrice)} · ` : ""}
                        {d.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-white/10 text-white">
                      {STAGE_LABEL[d.stage] || d.stage}
                    </Badge>
                    <ArrowRight className="h-4 w-4 text-white/40" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
