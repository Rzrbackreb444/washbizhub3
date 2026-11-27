import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  X,
  Eye,
  Users,
  ShieldCheck,
  ArrowRight,
  Quote,
  Heart,
} from "lucide-react";
import {
  getTierPrice,
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  CONSULTATION_PRICE_DOLLARS,
  LANDLORD_PROSPECTUS_PRICE_DOLLARS,
  PROJECT_BINDER_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import founderBanner from "@assets/IMG_2374_1780689732285.png";

const NAVY = "#0A1628";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";

const pro = getTierPrice("pro");

const ROWS: Array<{ feature: string; consultant: string; us: string }> = [
  {
    feature: "What it costs",
    consultant:
      "$399 for a quick look, $1,000–$2,000+ for due diligence, $5,000–$10,000+ for full site selection",
    us: `Pro is $${pro}/mo for unlimited scores. Memos $${ACQUISITION_MEMO_PRICE_DOLLARS}, SBA packs $${SBA_LENDER_PACK_PRICE_DOLLARS} — or a self-service Consultation for $${CONSULTATION_PRICE_DOLLARS}`,
  },
  {
    feature: "How long it takes",
    consultant: "Days to weeks per location",
    us: "60–90 seconds",
  },
  {
    feature: "Locations you can run",
    consultant: "One at a time — billed for each",
    us: "Unlimited on Pro — screen 50 sites in an afternoon",
  },
  {
    feature: "When you can get it",
    consultant: "Their calendar, their hours",
    us: "24/7, the moment you paste an address",
  },
  {
    feature: "Showing the work",
    consultant: "“Trust me, I’ve been doing this a while”",
    us: "17 published factors, every public-data source named",
  },
  {
    feature: "Who actually built it",
    consultant: "A generalist analyst or broker",
    us: "A 3rd-generation laundromat family that designed, built, installed and repaired the machines",
  },
  {
    feature: "Want a human in the loop?",
    consultant: "That’s the only mode they sell",
    us: `Optional — founder-reviewed Landlord Prospectus ($${LANDLORD_PROSPECTUS_PRICE_DOLLARS}) and Project Binder ($${PROJECT_BINDER_PRICE_DOLLARS}) when you want it hand-built`,
  },
];

const OBJECTIONS: Array<{
  icon: typeof Users;
  myth: string;
  truth: string;
  body: string;
}> = [
  {
    icon: Users,
    myth: "“It can’t replace a real consultant.”",
    truth: "It doesn’t replace one — it is one, at two speeds.",
    body: `Run it yourself in seconds, or have the team hand-build it: the founder-reviewed Landlord Prospectus ($${LANDLORD_PROSPECTUS_PRICE_DOLLARS}), Project Binder ($${PROJECT_BINDER_PRICE_DOLLARS}), or a one-on-one Consultation ($${CONSULTATION_PRICE_DOLLARS}). Same operator judgment — self-service or done-for-you.`,
  },
  {
    icon: Eye,
    myth: "“The numbers are just estimates.”",
    truth: "Correct — and we’re louder about it than anyone.",
    body: "Every CLEANBI factor names its public-data source, and the memo flags what’s modeled versus what you must verify against the seller’s P&L, water bills, and a real foot-traffic count. The buyers who get burned are the ones who trust a single number. We tell you which ones.",
  },
  {
    icon: ShieldCheck,
    myth: "“They earn money on referrals.”",
    truth: "Disclosed up front — and it keeps the tools cheap.",
    body: "Equipment and funding partners are the same ones a 3rd-gen equipment family already trusts. That referral revenue is a big reason the core tools stay free or near-free instead of $2,500 a report.",
  },
];

interface ConsultantComparisonProps {
  className?: string;
}

export default function ConsultantComparison({ className }: ConsultantComparisonProps) {
  return (
    <section
      className={className}
      style={{ background: NAVY }}
      data-testid="section-consultant-comparison"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        {/* Header */}
        <div className="text-center mb-10 max-w-2xl mx-auto">
          <Badge
            className="mb-4 border"
            style={{
              background: `${GOLD}26`,
              color: GOLD,
              borderColor: `${GOLD}66`,
            }}
          >
            The honest comparison
          </Badge>
          <h2 className="text-2xl sm:text-[2rem] font-extrabold text-white tracking-tight leading-tight mb-3">
            Is this really cheaper than a consultant?
          </h2>
          <p className="text-sm sm:text-base text-white/60 leading-relaxed">
            A laundromat consultant runs from $399 for a quick look to $10,000+ for full site
            selection — and you wait days or weeks for each one. Here’s the same operator
            knowledge, side by side.
          </p>
        </div>

        {/* Side-by-side comparison */}
        <Card className="overflow-hidden border-white/10 bg-white/[0.02] mb-12">
          <div className="grid grid-cols-1 sm:grid-cols-[1.1fr_1fr_1fr]">
            {/* Header row */}
            <div className="hidden sm:block p-4" />
            <div className="hidden sm:flex items-center gap-2 p-4 border-l border-white/10">
              <span className="text-sm font-bold text-white/70 uppercase tracking-wide">
                Traditional consultant
              </span>
            </div>
            <div
              className="hidden sm:flex items-center gap-2 p-4 border-l"
              style={{ background: `${GOLD}14`, borderColor: `${GOLD}33` }}
            >
              <span className="text-sm font-bold uppercase tracking-wide" style={{ color: GOLD }}>
                WashBizHub
              </span>
            </div>

            {/* Data rows */}
            {ROWS.map((row, i) => (
              <div key={row.feature} className="contents">
                <div
                  className={`p-4 sm:border-t border-white/10 ${i === 0 ? "" : "border-t"}`}
                  data-testid={`comp-feature-${i}`}
                >
                  <span className="text-sm font-bold text-white">{row.feature}</span>
                </div>
                <div className="px-4 pb-4 sm:py-4 sm:border-t border-l-0 sm:border-l border-white/10 flex items-start gap-2">
                  <X className="h-4 w-4 mt-0.5 shrink-0 text-white/30" />
                  <div>
                    <span className="sm:hidden block text-[11px] font-bold uppercase tracking-wide text-white/40 mb-0.5">
                      Traditional consultant
                    </span>
                    <span className="text-sm text-white/55 leading-relaxed">{row.consultant}</span>
                  </div>
                </div>
                <div
                  className="px-4 pb-4 sm:py-4 sm:border-t border-l-0 sm:border-l flex items-start gap-2"
                  style={{ background: `${GOLD}0A`, borderColor: `${GOLD}33` }}
                >
                  <Check className="h-4 w-4 mt-0.5 shrink-0" style={{ color: TEAL }} />
                  <div>
                    <span className="sm:hidden block text-[11px] font-bold uppercase tracking-wide mb-0.5" style={{ color: GOLD }}>
                      WashBizHub
                    </span>
                    <span className="text-sm text-white/85 leading-relaxed font-medium">{row.us}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Objection killers */}
        <div className="text-center mb-7">
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            The three things people push back on — answered
          </h3>
        </div>
        <div className="grid md:grid-cols-3 gap-4 lg:gap-5 mb-14">
          {OBJECTIONS.map((o) => (
            <div
              key={o.myth}
              className="rounded-xl p-5 lg:p-6 flex flex-col"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${GOLD}26` }}
              data-testid={`objection-${o.myth.slice(0, 12)}`}
            >
              <div
                className="w-9 h-9 rounded-md flex items-center justify-center mb-4"
                style={{ background: `${GOLD}1f`, border: `1px solid ${GOLD}55` }}
              >
                <o.icon className="w-4 h-4" style={{ color: GOLD }} />
              </div>
              <p className="text-sm text-white/45 italic mb-2 leading-snug">{o.myth}</p>
              <p className="text-base font-bold text-white mb-2 leading-snug">{o.truth}</p>
              <p className="text-sm text-white/60 leading-relaxed">{o.body}</p>
            </div>
          ))}
        </div>

        {/* Founder weapon — the stroke story, featured */}
        <Card className="overflow-hidden border-2" style={{ borderColor: `${GOLD}40` }}>
          <CardContent className="p-7 lg:p-10" style={{ background: `linear-gradient(135deg, ${GOLD}0F, transparent 70%)` }}>
            <div className="flex items-center gap-2 mb-5">
              <div
                className="w-9 h-9 rounded-md flex items-center justify-center"
                style={{ background: `${GOLD}1f`, border: `1px solid ${GOLD}55` }}
              >
                <Heart className="w-4 h-4" style={{ color: GOLD }} />
              </div>
              <span className="text-xs font-bold tracking-widest uppercase" style={{ color: GOLD }}>
                Why this exists
              </span>
            </div>

            <figure className="mb-6 rounded-md overflow-hidden border" style={{ borderColor: `${GOLD}33` }}>
              <img
                src={founderBanner}
                alt="Nick Kremers — the 'Stroked Out Sasquatch' — on his rocking-chair throne in the middle of a WashBizHub laundromat. Stroke Lyfe: Rebuild. Rewire. Rise."
                className="w-full h-auto block"
                loading="lazy"
                data-testid="img-founder-banner"
              />
              <figcaption className="px-4 py-2 text-xs text-white/45" style={{ background: `${GOLD}0A` }}>
                “Stroked Out Sasquatch” — Nick’s own name for the comeback. Stroke Lyfe: Rebuild. Rewire. Rise.
              </figcaption>
            </figure>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight mb-5">
              Built by a 3rd-generation laundromat family that knows these machines by hand — and
              rebuilt a life the same way.
            </h3>

            <div className="space-y-4 max-w-3xl">
              <p className="text-sm sm:text-base text-white/70 leading-relaxed">
                December 3, 2018: a massive hemorrhagic stroke. Nick Kremers went from benching over
                400 pounds and tossing 60-lb front-load Dexters around the showroom to a hospital bed
                in seconds — emergency craniotomy, 50 staples, then two and a half years in a
                wheelchair fighting to reclaim his independence. Today he’s 90%+ recovered.
              </p>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed">
                He came back the only way he knew how — through the family trade. Three generations
                of Kremers have sold, installed, and serviced commercial laundry; Nick had designed
                these machines, built them, and fixed them. Re-entering the industry through the
                Facebook community to help his father’s equipment business, he watched consultants
                charge thousands and take days or weeks to answer questions he could answer cold.
              </p>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed">
                So he pulled his chair into the middle of a fragmented industry and went to work —
                funding, operations, valuations, whatever operators actually needed. WashBizHub is
                that knowledge, made self-service.
              </p>
            </div>

            <blockquote
              className="mt-6 pl-4 border-l-2 max-w-3xl"
              style={{ borderColor: `${GOLD}80` }}
            >
              <Quote className="w-5 h-5 mb-2" style={{ color: `${GOLD}99` }} />
              <p className="text-base sm:text-lg text-white/85 italic leading-relaxed">
                “Washers, dryers, and laundromats are what I know best. The wheelchair’s in the past
                now — I planted two feet firmly in the fragmented chaos and got to work.”
              </p>
              <footer className="text-sm text-white/50 mt-2">— Nick Kremers, Founder</footer>
            </blockquote>

            <div className="flex flex-wrap gap-3 mt-8">
              <Button
                asChild
                className="font-bold"
                style={{ background: GOLD, color: NAVY }}
                data-testid="button-comparison-score"
              >
                <Link href="/cleanbi-explorer">
                  Run a free CLEANBI score <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-white/30 text-white bg-white/5 backdrop-blur hover:bg-white/10"
                data-testid="button-comparison-story"
              >
                <Link href="/about">Read Nick’s full story</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
