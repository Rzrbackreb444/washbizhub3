import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";
import { ArrowLeft, Check, Coins, FileText, Wrench, Sparkles } from "lucide-react";

type Pack = {
  id: string;
  name: string;
  credits: number;
  price: number;
  perCredit: number;
  badge: string | null;
};

type PacksResponse = { packs: Pack[]; tools: string[] };
import type { CreditBalance as BalanceResponse } from "@/lib/credit-balance";

const TOOL_INFO = [
  { icon: FileText, label: "CLEANBI Reports", desc: "Full 17-factor location scoring + PDF" },
  { icon: Wrench, label: "Equipment Vault", desc: "OCR machine appraisal across 71 models" },
  { icon: Sparkles, label: "Listing Analyzer", desc: "Deal-type-aware listing breakdown" },
];

export default function Credits() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState((user as any)?.email || "");
  const [loadingPack, setLoadingPack] = useState<string | null>(null);

  const { data: packsData, isLoading: packsLoading } = useQuery<PacksResponse>({
    queryKey: ["/api/credit-packs"],
  });
  const { data: balance } = useQuery<BalanceResponse>({
    queryKey: ["/api/credits/balance"],
    enabled: !!user,
  });

  const buyPack = async (packId: string) => {
    if (!email || !email.includes("@")) {
      toast({
        title: "Email required",
        description: "Enter the email where you want your credits delivered.",
        variant: "destructive",
      });
      return;
    }
    setLoadingPack(packId);
    try {
      const res = await apiRequest("POST", "/api/credit-checkout", {
        packType: packId,
        email,
      });
      const data = await res.json();
      if (data.url || data.checkoutUrl) {
        window.location.href = data.url || data.checkoutUrl;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({
        title: "Couldn't start checkout",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingPack(null);
    }
  };

  const packs = packsData?.packs || [];

  return (
    <>
      <SEO
        title="Buy Credits — CLEANBI, Equipment Vault, Listing Analyzer | WashBizHub"
        description="Purchase report credits that work across CLEANBI, Equipment Vault, and Listing Analysis. Credits never expire. Single reports from $79, 10-pack at $19.90 per report."
      />
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <Link href="/pricing">
            <Button variant="ghost" size="sm" className="text-muted-foreground mb-4" data-testid="link-back-pricing">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back to pricing
            </Button>
          </Link>

          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <Coins className="h-6 w-6 text-[#C8A661]" />
              <h1 className="text-3xl sm:text-4xl font-bold" data-testid="heading-credits">Buy Report Credits</h1>
            </div>
            <p className="text-lg text-muted-foreground max-w-2xl">
              One credit = one full report. Credits never expire and work across every paid report tool.
              Skip the subscription if you only need a few deals analyzed.
            </p>
          </div>

          {balance?.isAuthenticated && (
            <Card className="mb-6 border-[#C8A661]/30 bg-[#C8A661]/5">
              <CardContent className="py-4 flex items-center justify-between flex-wrap gap-2">
                <div className="text-sm">
                  <span className="text-muted-foreground">Your balance: </span>
                  <span className="font-bold text-foreground" data-testid="text-credit-balance">
                    {balance.total} credit{balance.total === 1 ? "" : "s"}
                  </span>
                </div>
                <Link href="/cleanbi-explorer">
                  <Button variant="outline" size="sm" data-testid="button-spend-credits">
                    Use a credit →
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          <div className="mb-6">
            <Label htmlFor="email" className="text-sm font-semibold mb-1.5 block">
              Email for delivery
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="max-w-md"
              data-testid="input-credit-email"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Credits are auto-claimed to your account when you sign in with this email.
            </p>
          </div>

          {packsLoading ? (
            <div className="grid sm:grid-cols-3 gap-4 mb-10">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="h-64 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-3 gap-4 mb-10">
              {packs.map((pack) => {
                const isPopular = pack.id === "explorer";
                const isBest = pack.id === "investor";
                return (
                  <Card
                    key={pack.id}
                    className={`relative ${isBest ? "border-[#C8A661] shadow-md" : ""}`}
                    data-testid={`card-pack-${pack.id}`}
                  >
                    {pack.badge && (
                      <Badge
                        className={`absolute -top-2 right-4 border-0 text-xs font-bold ${
                          isBest ? "bg-[#C8A661] text-[#0A1628]" : "bg-foreground text-background"
                        }`}
                      >
                        {pack.badge}
                      </Badge>
                    )}
                    <CardContent className="py-6">
                      <div className="text-sm text-muted-foreground uppercase tracking-wider mb-2 font-semibold">
                        {pack.name}
                      </div>
                      <div className="flex items-baseline gap-1 mb-1">
                        <span className="text-4xl font-bold">${pack.price}</span>
                      </div>
                      <div className="text-sm text-muted-foreground mb-4">
                        {pack.credits} credit{pack.credits === 1 ? "" : "s"} · ${pack.perCredit.toFixed(2)} per report
                      </div>
                      <ul className="space-y-1.5 mb-5 text-sm">
                        <li className="flex items-start gap-1.5">
                          <Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" />
                          <span>Works across all 3 tools</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" />
                          <span>Never expires</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" />
                          <span>PDF export included</span>
                        </li>
                      </ul>
                      <Button
                        className={`w-full ${
                          isBest
                            ? "bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                            : isPopular
                            ? ""
                            : ""
                        }`}
                        variant={isBest ? "default" : isPopular ? "default" : "outline"}
                        onClick={() => buyPack(pack.id)}
                        disabled={loadingPack !== null}
                        data-testid={`button-buy-${pack.id}`}
                      >
                        {loadingPack === pack.id ? "Loading..." : `Buy ${pack.name}`}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="border-t border-border pt-8">
            <h2 className="text-xl font-semibold mb-4">Where credits work</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {TOOL_INFO.map((t) => (
                <div key={t.label} className="flex items-start gap-3" data-testid={`tool-${t.label.toLowerCase().replace(/\s+/g, "-")}`}>
                  <div className="bg-[#C8A661]/10 rounded-md p-2">
                    <t.icon className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <div className="font-semibold">{t.label}</div>
                    <div className="text-sm text-muted-foreground">{t.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 text-center text-sm text-muted-foreground">
            Need unlimited reports? <Link href="/pricing" className="text-[#C8A661] underline">Pro is $149/mo with everything included →</Link>
          </div>
        </div>
      </div>
    </>
  );
}
