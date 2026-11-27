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
  PROJECT_BINDER_PRICE_DOLLARS,
  PROJECT_BINDER_TURNAROUND_DAYS,
  LANDLORD_PROSPECTUS_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import {
  ShieldCheck, ArrowRight, FileCheck, Loader2, CheckCircle2, Clock,
  PenTool, Briefcase, Phone, BookOpen, Layers,
} from "lucide-react";

const INCLUDED = [
  { icon: Phone, title: "30-minute intake call with Nick", body: "Within 24 hours of purchase, a working call: your deal, your buy box, your funding plan. Sets the binder's spine." },
  { icon: Layers, title: "Acquisition Memo for this deal", body: "Full 15-section investment-grade memo — included. Underwriting, pro forma, market, risks. The same $129 deliverable, built into this binder." },
  { icon: Briefcase, title: "SBA Lender Pack for this deal", body: "Bank-ready loan packet: 5-yr proforma, DSCR, SBA 7(a) eligibility, cover memo. Same $179 deliverable, included." },
  { icon: BookOpen, title: "Strategic doctrine chapter — written for YOUR deal", body: "An original 8-12 page narrative section: why this deal fits or doesn't, what the operator's first 90 days look like, what to watch for in due diligence. Co-authored with you." },
  { icon: FileCheck, title: "Branded binder PDF + editable Google Doc", body: "Cover page with your name and the property, complete table of contents, full source citations. Plus an editable copy so you can clone it for the next deal." },
  { icon: PenTool, title: "60-minute revision call + one revision round", body: "After delivery, a call to walk through the binder together and capture any changes. One full revision round included." },
];

const FAQ = [
  { q: "Who is this for?", a: "Buyers running a serious acquisition — usually first-time owners, multi-unit operators, or family-office buyers — who want a founder-level second set of eyes on the deal AND a deliverable they can hand to lenders, partners, attorneys, and family." },
  { q: "What's the turnaround?", a: `${PROJECT_BINDER_TURNAROUND_DAYS} business days from the intake call. Nick co-authors every binder personally; he limits intake to protect quality.` },
  { q: "Can multiple people work on this with me?", a: "Yes. The Google Doc copy is shareable; bring your CPA, your attorney, or your operating partner into the revision call." },
  { q: "How is this different from the Acquisition Memo or SBA Pack?", a: `The Memo ($129) and SBA Pack ($179) are sold separately as automated deliverables. The Project Binder ($${PROJECT_BINDER_PRICE_DOLLARS}) wraps BOTH of those PLUS a founder intake call, a custom doctrine chapter, a revision call, and a co-authored deal narrative. It's the white-glove version.` },
  { q: "What if I'm not under contract yet?", a: "Even better — the binder is most useful BEFORE you sign LOI. We work through buy-box logic, target identification, and offer framework. Save it from becoming a money pit." },
];

export default function ProjectBinderPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");
  const [askPrice, setAskPrice] = useState("");
  const [leaseTerm, setLeaseTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const a = params.get("address");
    if (a && a.trim().length >= 5) setAddress(a.trim());
  }, []);

  const handleCheckout = async () => {
    if (!address.trim() || address.trim().length < 5) {
      toast({ title: "Property address required", description: "The binder is built around a specific deal.", variant: "destructive" });
      return;
    }
    if (!email.trim()) {
      toast({ title: "Email required", description: "We need an email to schedule the intake call.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest("POST", "/api/document-orders/checkout", {
        productType: "project_binder",
        address: address.trim(),
        email: email.trim(),
        dealContext: {
          askPriceDollars: askPrice ? Number(askPrice) : undefined,
          leaseTermYears: leaseTerm ? Number(leaseTerm) : undefined,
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
    <div className="min-h-screen bg-background" data-testid="page-project-binder">
      <Helmet>
        <title>Project Binder — Founder Co-Authored Deal Package | WashBizHub</title>
        <meta name="description" content={`$${PROJECT_BINDER_PRICE_DOLLARS} founder co-authored binder for serious laundromat acquisitions. Intake call, Acquisition Memo + SBA Pack included, custom doctrine chapter, revision call. ${PROJECT_BINDER_TURNAROUND_DAYS}-day turnaround.`} />
        <meta property="og:title" content="Project Binder — Founder Co-Authored Deal Package" />
      </Helmet>

      <section className="relative overflow-hidden bg-[#0A1628] text-white">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, #C8A661 0%, transparent 40%), radial-gradient(circle at 70% 80%, #2BB5B2 0%, transparent 40%)" }} />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#C8A661]/15 border border-[#C8A661]/30 text-[#C8A661] text-xs font-semibold tracking-wide mb-5">
              <PenTool className="h-3.5 w-3.5" /> FOUNDER CO-AUTHORED · WHITE GLOVE
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Project Binder
            </h1>
            <p className="text-xl sm:text-2xl text-white/85 max-w-3xl mb-3 font-light">
              The complete deal package — co-authored by a 3rd-generation laundromat owner.
            </p>
            <p className="text-base text-white/65 max-w-3xl mb-8">
              Intake call. Acquisition Memo. SBA Lender Pack. Custom doctrine chapter for YOUR deal. Revision call. Branded binder PDF + editable Google Doc. Built in {PROJECT_BINDER_TURNAROUND_DAYS} business days.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70 mb-8">
              <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#2BB5B2]" /> {PROJECT_BINDER_TURNAROUND_DAYS}-business-day turnaround</span>
              <span className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#2BB5B2]" /> Intake + revision calls included</span>
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#2BB5B2]" /> Memo + SBA Pack built in</span>
            </div>

            <Card className="max-w-2xl bg-white/5 backdrop-blur border-white/15">
              <CardContent className="p-5 sm:p-6 space-y-4">
                <div>
                  <Label htmlFor="pb-address" className="text-white text-sm font-semibold mb-1.5 block">Property address (or "TBD" if buy-box stage)</Label>
                  <Input id="pb-address" type="text" placeholder="123 Main St, Springfield, IL 62701" value={address} onChange={(e) => setAddress(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-pb-address" />
                </div>
                <div>
                  <Label htmlFor="pb-email" className="text-white text-sm font-semibold mb-1.5 block">Your email (for intake-call scheduling)</Label>
                  <Input id="pb-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-pb-email" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="pb-ask" className="text-white text-sm font-semibold mb-1.5 block">Ask price ($)</Label>
                    <Input id="pb-ask" type="number" placeholder="450000" value={askPrice} onChange={(e) => setAskPrice(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-pb-ask" />
                  </div>
                  <div>
                    <Label htmlFor="pb-lease" className="text-white text-sm font-semibold mb-1.5 block">Lease term remaining (yrs)</Label>
                    <Input id="pb-lease" type="number" placeholder="8" value={leaseTerm} onChange={(e) => setLeaseTerm(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" data-testid="input-pb-lease" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="pb-goal" className="text-white text-sm font-semibold mb-1.5 block">What's your goal?</Label>
                  <Textarea id="pb-goal" placeholder="e.g. First acquisition — need full underwriting + SBA prep. Or: 3rd unit, want a partner-grade narrative for capital raise…" value={goal} onChange={(e) => setGoal(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-white/40 resize-none" rows={3} data-testid="input-pb-goal" />
                </div>
                <Button onClick={handleCheckout} disabled={isSubmitting} size="lg" className="w-full font-semibold text-base" style={{ backgroundColor: "#C8A661", color: "#09152B" }} data-testid="button-pb-checkout">
                  {isSubmitting ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading checkout…</>) : (<>Reserve Your Binder — ${PROJECT_BINDER_PRICE_DOLLARS.toLocaleString()}</>)}
                </Button>
                <p className="text-xs text-white/50 text-center">Stripe checkout. Nick reaches out within 24 hours to schedule your intake call.</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>What's in the Binder</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Everything WashBizHub sells separately — plus the human layer that the algorithms can't deliver.</p>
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold mb-6 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>Why this exists</h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground">
            <p><strong className="text-foreground">Most laundromat acquisitions die on dumb mistakes.</strong> Bad lease term. Equipment about to die. Demographic shift the seller hid. Wrong financing structure. Each one alone won't kill you. Stacked, they're a money pit.</p>
            <p><strong className="text-foreground">The Project Binder is the doctrine + the data + a human who's lived this.</strong> Nick is a 3rd-generation owner. He's underwritten hundreds of these. He'll work through YOUR deal with you and ship a binder you can hand to a lender, an attorney, a partner, or your spouse and have everyone aligned.</p>
            <p><strong className="text-foreground">For most buyers, ${PROJECT_BINDER_PRICE_DOLLARS.toLocaleString()} pays for itself the first time it kills a bad deal</strong> — or strengthens the offer on a good one by enough basis points to cover it.</p>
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
          <Link href="/landlord-prospectus">
            <Button variant="outline" data-testid="button-see-landlord-prospectus">
              Just need a lease-negotiation packet? See the Landlord Prospectus — ${LANDLORD_PROSPECTUS_PRICE_DOLLARS} <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
