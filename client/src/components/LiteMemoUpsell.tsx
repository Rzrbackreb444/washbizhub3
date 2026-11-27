import * as React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useNextCTA } from "@/hooks/useNextCTA";

interface LiteMemoConfig {
  enabled: boolean;
  priceCents: number;
  priceDollars: number;
}

interface Props {
  defaultAddress?: string;
  defaultEmail?: string;
}

// Half-price entry to the Acquisition Memo. Auto-hides when the server
// config endpoint reports disabled (env STRIPE_PRICE_LITE_MEMO not set).
// Mounted on /acquisition-memo above the $129 hero CTA so the price
// ladder reads $0 (free CLEANBI letter) → $49 (lite memo) → $249 (full).
// `defaultAddress` / `defaultEmail` are passed from the landing page hero
// state so the buyer never has to retype what they already entered above.
export function LiteMemoUpsell({ defaultAddress = "", defaultEmail = "" }: Props) {
  const { toast } = useToast();
  const [address, setAddress] = useState(defaultAddress);
  const [email, setEmail] = useState(defaultEmail);

  // Parent state can change after mount (user typing in hero). Mirror it
  // into our local state so prefill always reflects the latest typed value.
  // Local edits still win — we only sync when the parent value is non-empty
  // and our local field is still empty.
  React.useEffect(() => {
    if (defaultAddress && !address) setAddress(defaultAddress);
  }, [defaultAddress]);
  React.useEffect(() => {
    if (defaultEmail && !email) setEmail(defaultEmail);
  }, [defaultEmail]);

  const { data: config } = useQuery<LiteMemoConfig>({
    queryKey: ["/api/lite-memo/config"],
    staleTime: 5 * 60 * 1000,
  });

  // One-ask doctrine: if the funnel helper says this user is already past the
  // memo stage (owns one, or has bundle, or is Pro+), don't pitch the Lite
  // half-price entry-point. They've moved on. See shared/next-cta.ts.
  const { cta: nextCta, isLoading: ctaLoading } = useNextCTA();

  const checkout = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/lite-memo/checkout", { email, address });
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        toast({ title: "Checkout failed", description: data?.error || "No checkout URL returned", variant: "destructive" });
      }
    },
    onError: (err: any) => {
      toast({ title: "Checkout failed", description: err?.message || "Try again", variant: "destructive" });
    },
  });

  // Hide entirely when not configured — no "coming soon" noise
  if (!config?.enabled) return null;
  // One-ask doctrine: only show when the funnel says "memo" is the next ask.
  // - Loading: keep hidden (don't flash an offer we may immediately retract).
  // - nextCta === null (paid Pro, academy owner, etc.): hide.
  // - nextCta.id !== "memo": user is past or before memo stage → hide.
  if (ctaLoading) return null;
  if (!nextCta || nextCta.id !== "memo") return null;

  const price = config.priceDollars;

  return (
    <section className="px-4 sm:px-6 py-6 sm:py-8 bg-gradient-to-br from-amber-50 to-amber-100/40 dark:from-amber-950/20 dark:to-amber-900/10 border-y border-amber-200/60 dark:border-amber-900/40" data-testid="section-lite-memo-upsell">
      <div className="max-w-4xl mx-auto">
        <Card className="border-2 border-[#C8A661] shadow-md">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
              <div className="flex items-center gap-2 flex-1">
                <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] font-bold">
                  <Sparkles className="h-3 w-3 mr-1" /> NEW · ${price}
                </Badge>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Acquisition Memo Lite — try the verdict for ${price}
                </h3>
              </div>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-4 leading-relaxed">
              Not ready for the full $129 memo? Get the <strong>three sections that actually drive the buy decision</strong>:
              the BUY/PASS/NEGOTIATE verdict, the maximum offer cap, and the risk register. Upgrade to the full 15-section
              memo anytime within 14 days for the difference.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              <Input
                placeholder="Property address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                data-testid="input-lite-memo-address"
              />
              <Input
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-lite-memo-email"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Stripe checkout · PDF + web viewer · 30-day money-back · upgradeable to the full $129 memo
              </p>
              <Button
                onClick={() => checkout.mutate()}
                disabled={!email || !address || checkout.isPending}
                className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white"
                data-testid="button-lite-memo-checkout"
              >
                {checkout.isPending ? "Loading…" : `Get the Lite Memo — $${price}`}
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
