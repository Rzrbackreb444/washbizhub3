import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { readUtmAttribution } from "@/lib/utm";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import {
  LANDLORD_PROSPECTUS_PRICE_DOLLARS,
  LANDLORD_FOUNDER_PRICE_DOLLARS,
  LANDLORD_FOUNDER_TURNAROUND_DAYS,
  PROJECT_BINDER_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import {
  ShieldCheck,
  ArrowRight,
  FileCheck,
  Loader2,
  CheckCircle2,
  Zap,
  PenTool,
  Building2,
  Briefcase,
} from "lucide-react";

type TierId = "instant" | "founder";

const TIERS: Record<
  TierId,
  {
    id: TierId;
    productType: "landlord_prospectus" | "landlord_prospectus_founder";
    name: string;
    price: number;
    tagline: string;
    delivery: string;
    deliveryIcon: typeof Zap;
    highlight: string[];
  }
> = {
  instant: {
    id: "instant",
    productType: "landlord_prospectus",
    name: "Instant Prospectus",
    price: LANDLORD_PROSPECTUS_PRICE_DOLLARS,
    tagline: "The full packet, generated and delivered the moment you pay.",
    delivery: "Delivered instantly",
    deliveryIcon: Zap,
    highlight: [
      "Same 6-section packet, built around your property",
      "Founder-signed cover note from Nick",
      "Branded PDF emailed the second it's ready",
    ],
  },
  founder: {
    id: "founder",
    productType: "landlord_prospectus_founder",
    name: "Founder-Reviewed",
    price: LANDLORD_FOUNDER_PRICE_DOLLARS,
    tagline: "Nick personally reviews and signs off before it ships.",
    delivery: `Nick reviews · ~${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days`,
    deliveryIcon: PenTool,
    highlight: [
      "Everything in the Instant Prospectus",
      "Nick reviews every line and adjusts the framing",
      "Human capstone for high-stakes lease meetings",
    ],
  },
};

const INCLUDED = [
  { icon: Building2, title: "Anchor-tenant case for your business", body: "Why a laundromat is the best long-term tenant a strip-center landlord can have: 24/7 lights on, no late-night smells, foot traffic that feeds neighboring tenants, near-zero buildout risk." },
  { icon: FileCheck, title: "Demographic + traffic analysis for the property", body: "Population, renter share, median income, and daypart traffic patterns within 1/3/5 miles — the same federal data SBA underwriters use, framed for a landlord deciding who to lease to." },
  { icon: ShieldCheck, title: "Recession & vacancy resilience data", body: "Laundromat default rates vs other retail categories, COVID-era performance, average tenant tenure. The case for 'this tenant pays rent through every cycle.'" },
  { icon: Briefcase, title: "Lease economics framework", body: "Industry-standard rent-to-revenue ratios, typical lease structures, escalator norms — so you can have a productive conversation about terms instead of a defensive one." },
  { icon: PenTool, title: "Founder cover letter — signed", body: "A personal note from Nick, 3rd-generation laundromat owner, explaining why this category deserves landlord attention. Carries weight that a generic broker memo doesn't." },
  { icon: FileCheck, title: "Branded PDF, ready to email", body: "Cover page, your name and contact info embedded, your photo or logo on the back. Drop it in front of the landlord — no further formatting needed." },
];

const FAQ = [
  { q: "How fast do I get it?", a: `The $${LANDLORD_PROSPECTUS_PRICE_DOLLARS} Instant Prospectus is generated and emailed to you the moment your payment clears — no waiting, no queue. The $${LANDLORD_FOUNDER_PRICE_DOLLARS} Founder-Reviewed tier runs the same engine, then Nick personally reviews and signs it before it ships (~${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days).` },
  { q: "Is this AI or is it real?", a: "Both — done right. The data, analysis, and PDF are automated so you get it instantly. The framing and the cover signature are Nick's. The Founder-Reviewed tier adds his personal eyes on every line before it goes out." },
  { q: "What's actually in it?", a: "Six sections: the anchor-tenant case for your business, demographic + traffic analysis for your specific property, recession & vacancy resilience data, a lease economics framework, a signed founder cover letter, and a branded PDF ready to hand to a landlord." },
  { q: "How is this different from the Project Binder?", a: `The Landlord Prospectus is a lease-negotiation packet — one document, built around your property. The $${PROJECT_BINDER_PRICE_DOLLARS} Project Binder is a full deal package: intake call, multiple deliverables, 5-day co-author build for buyers running a serious acquisition.` },
];

export default function LandlordProspectusPage() {
  const { toast } = useToast();
  const [tier, setTier] = useState<TierId>("instant");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");
  const [leaseTerm, setLeaseTerm] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const a = params.get("address");
    if (a && a.trim().length >= 5) setAddress(a.trim());
  }, []);

  const selected = TIERS[tier];

  const handleCheckout = async () => {
    if (!address.trim() || address.trim().length < 5) {
      toast({ title: "Property address required", description: "We build the prospectus around a specific property.", variant: "destructive" });
      return;
    }
    if (!email.trim()) {
      toast({ title: "Email required", description: "We need an email to send the prospectus when it's ready.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest("POST", "/api/document-orders/checkout", {
        productType: selected.productType,
        address: address.trim(),
        email: email.trim(),
        dealContext: {
          leaseTermYears: leaseTerm ? Number(leaseTerm) : undefined,
          monthlyRentDollars: monthlyRent ? Number(monthlyRent) : undefined,
          goal: goal.trim() || undefined,
        },
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else throw new Error(data.error || "Checkout failed");
    } catch (err: any) {
      toast({ title: "Checkout error", description: err?.message || "Could not start checkout.", variant: "destructive" });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="page-landlord-prospectus">
      <Helmet>
        <title>Landlord Prospectus — Lease Negotiation Packet | WashBizHub</title>
        <meta name="description" content={`$${LANDLORD_PROSPECTUS_PRICE_DOLLARS} instant lease negotiation packet — make the case for your laundromat as the anchor tenant. Founder-signed, delivered the moment you pay. $${LANDLORD_FOUNDER_PRICE_DOLLARS} Founder-Reviewed tier adds Nick's personal sign-off.`} />
        <meta property="og:title" content="Landlord Prospectus — Lease Negotiation Packet" />
      </Helmet>

      <section className="relative overflow-hidden bg-[#0A1628] text-white">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, #C8A661 0%, transparent 40%), radial-gradient(circle at 70% 80%, #2BB5B2 0%, transparent 40%)" }} />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#C8A661]/15 border border-[#C8A661]/30 text-[#C8A661] text-xs font-semibold tracking-wide mb-5">
              <Zap className="h-3.5 w-3.5" /> INSTANT · FOUNDER-SIGNED
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Landlord Prospectus
            </h1>
            <p className="text-xl sm:text-2xl text-white/85 max-w-3xl mb-3 font-light">
              Walk into your next lease meeting with the strongest tenant pitch a landlord has ever seen.
            </p>
            <p className="text-base text-white/65 max-w-3xl mb-8">
              Federal demographic data, anchor-tenant case, recession resilience proof, and a personal cover note signed by Nick — a 3rd-generation laundromat owner. Built around YOUR property and delivered the moment you pay.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70 mb-8">
              <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-[#2BB5B2]" /> Instant delivery</span>
              <span className="flex items-center gap-2"><PenTool className="h-4 w-4 text-[#2BB5B2]" /> Founder-signed</span>
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#2BB5B2]" /> Built around your property</span>
            </div>

            <Card className="max-w-2xl bg-white/5 backdrop-blur border-white/15">
              <CardContent className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.values(TIERS)).map((t) => {
                    const Icon = t.deliveryIcon;
                    const active = tier === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTier(t.id)}
                        className={`text-left rounded-md border p-4 transition-colors ${active ? "border-[#C8A661] bg-[#C8A661]/15" : "border-white/20 bg-white/5"}`}
                        data-testid={`button-tier-${t.id}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-white">{t.name}</span>
                          {active && <CheckCircle2 className="h-4 w-4 text-[#C8A661] flex-shrink-0" />}
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">${t.price}</div>
                        <div className="flex items-center gap-1.5 text-xs text-white/70">
                          <Icon className="h-3.5 w-3.5 text-[#2BB5B2]" /> {t.delivery}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="text-sm text-white/70">{selected.tagline}</p>

                <div>
                  <Label htmlFor="lp-address" className="text-white text-sm font-semibold mb-1.5 block">Property address</Label>
                  <Input id="lp-address" type="text" placeholder="123 Main St, Springfield, IL 62701" value={address} onChange={(e) => setAddress(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-lp-address" />
                </div>
                <div>
                  <Label htmlFor="lp-email" className="text-white text-sm font-semibold mb-1.5 block">Your email</Label>
                  <Input id="lp-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-lp-email" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="lp-lease" className="text-white text-sm font-semibold mb-1.5 block">Lease term (yrs)</Label>
                    <Input id="lp-lease" type="number" placeholder="10" value={leaseTerm} onChange={(e) => setLeaseTerm(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-lp-lease" />
                  </div>
                  <div>
                    <Label htmlFor="lp-rent" className="text-white text-sm font-semibold mb-1.5 block">Monthly rent ($)</Label>
                    <Input id="lp-rent" type="number" placeholder="4500" value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-lp-rent" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="lp-goal" className="text-white text-sm font-semibold mb-1.5 block">What's your goal? <span className="text-white/50 font-normal">(optional)</span></Label>
                  <Textarea id="lp-goal" placeholder="e.g. Negotiating a new lease, renewing existing, asking for landlord buildout contribution…" value={goal} onChange={(e) => setGoal(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40 resize-none" rows={3} data-testid="input-lp-goal" />
                </div>
                <Button onClick={handleCheckout} disabled={isSubmitting} size="lg" className="w-full font-semibold text-base" style={{ backgroundColor: "#C8A661", color: "#09152B" }} data-testid="button-lp-checkout">
                  {isSubmitting ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading checkout…</>) : (<>Order {selected.name} — ${selected.price}</>)}
                </Button>
                <p className="text-xs text-white/50 text-center">
                  {tier === "instant"
                    ? "Stripe checkout. Your prospectus is generated and emailed the moment payment clears."
                    : `Stripe checkout. Nick reviews and signs your prospectus before it ships (~${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days).`}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>What's in the Prospectus</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Six sections. Built around your specific property. Same packet in both tiers.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {INCLUDED.map((item, i) => (
            <Card key={i} className="border-border/60" data-testid={`card-included-${i}`}>
              <CardContent className="p-5">
                <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center mb-3">
                  <item.icon className="h-5 w-5" style={{ color: "#C8A661" }} />
                </div>
                <h3 className="font-semibold text-base mb-1.5">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-muted/30 py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold mb-8 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>Pick your tier</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {(Object.values(TIERS)).map((t) => {
              const Icon = t.deliveryIcon;
              return (
                <Card key={t.id} className="border-border/60" data-testid={`card-tier-${t.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="h-5 w-5" style={{ color: "#C8A661" }} />
                      <h3 className="font-semibold text-lg">{t.name}</h3>
                    </div>
                    <div className="text-3xl font-bold mb-1">${t.price}</div>
                    <div className="text-sm text-muted-foreground mb-4">{t.delivery}</div>
                    <ul className="space-y-2">
                      {t.highlight.map((h, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: "#2BB5B2" }} /> {h}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <h2 className="text-3xl font-bold mb-8 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>Common Questions</h2>
        <div className="space-y-5">
          {FAQ.map((item, i) => (
            <Card key={i} className="border-border/60" data-testid={`card-faq-${i}`}>
              <CardContent className="p-5">
                <h3 className="font-semibold text-base mb-2 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: "#2BB5B2" }} /> {item.q}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed pl-6">{item.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/project-binder">
            <Button variant="outline" data-testid="button-see-project-binder">
              Running a serious acquisition? See the Project Binder <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
