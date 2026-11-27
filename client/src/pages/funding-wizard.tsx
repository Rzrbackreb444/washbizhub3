import { useState } from "react";
import {
  Building2, Hammer, Settings, Wallet, HelpCircle,
  Landmark, CreditCard, Zap, Package, ArrowLeft,
  ExternalLink, Loader2, CheckCircle2, Star, Clock,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SEO } from "@/components/SEO";
import { Link } from "wouter";

// ─── Partners ────────────────────────────────────────────────────────────────

const PARTNERS = {
  aadvantage: {
    id: "aadvantage",
    name: "AAdvantage Laundry Systems",
    tagline: "Factory-direct Dexter equipment + financing in one package",
    why: "They combine machines and financing so you deal with one partner from contract to keys. Best for equipment purchases, new store buildouts, and startup packages.",
    link: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
    badge: "Equipment Specialist",
    badgeColor: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
    accent: "#C8A661",
    accentBg: "from-[#C8A661]/10 to-transparent",
    products: ["Factory-direct Dexter machines", "Startup store packages", "Complete buildouts", "Flexible financing terms"],
  },
  southend: {
    id: "southend",
    name: "South End Capital",
    tagline: "$3.2B direct lender — SBA 7(a) up to $5M",
    why: "Direct lender (not a broker) means faster closes and fewer layers. Best for SBA acquisition loans, commercial real estate, and general laundromat financing.",
    link: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat",
    badge: "SBA Preferred Lender",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    accent: "#51B37F",
    accentBg: "from-emerald-500/10 to-transparent",
    products: ["SBA 7(a) up to $5M", "Commercial real estate", "Equipment financing", "Business lines of credit"],
  },
  pfg: {
    id: "pfg",
    name: "Preferred Funding Group",
    tagline: "Startup capital using your personal credit — no business history required",
    why: "Designed for first-time buyers. They leverage your personal credit score to unlock $50K–$500K+ in startup capital without needing an established business.",
    link: "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/",
    badge: "First-Time Buyer Specialist",
    badgeColor: "bg-violet-500/20 text-violet-400 border-violet-500/30",
    accent: "#8B5CF6",
    accentBg: "from-violet-500/10 to-transparent",
    products: ["$50K–$500K+ startup capital", "No business history needed", "Personal credit programs", "First-time buyer packages"],
  },
  rok: {
    id: "rok",
    name: "ROK Financial",
    tagline: "75+ lenders, fast capital, 15-second application",
    why: "When you need speed or don't fit a traditional SBA box. They route you through 75+ commercial lenders and can get pre-approval the same day.",
    link: "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1",
    badge: "Fast Capital",
    badgeColor: "bg-red-500/20 text-red-400 border-red-500/30",
    accent: "#EC2027",
    accentBg: "from-red-500/10 to-transparent",
    products: ["Working capital & lines of credit", "Bridge & fast loans", "Equipment financing", "No minimum FICO"],
  },
} as const;

type PartnerId = keyof typeof PARTNERS;

// ─── Question flows ──────────────────────────────────────────────────────────

type Q1Value = "buy" | "build" | "equipment" | "cash" | "unsure";
type Q2Value = string;

const Q1 = [
  { value: "buy" as Q1Value, label: "Buy a laundromat", desc: "Acquisition financing", icon: Building2 },
  { value: "build" as Q1Value, label: "Build from scratch", desc: "New store construction", icon: Hammer },
  { value: "equipment" as Q1Value, label: "Buy / upgrade equipment", desc: "Washers, dryers, systems", icon: Settings },
  { value: "cash" as Q1Value, label: "Cash for my store", desc: "Working capital or fast capital", icon: Wallet },
  { value: "unsure" as Q1Value, label: "Not sure yet", desc: "Help me figure it out", icon: HelpCircle },
];

const Q2: Record<Q1Value, { label: string; options: { value: string; label: string; desc: string; icon: any }[] } | null> = {
  buy: {
    label: "What kind of financing do you need?",
    options: [
      { value: "sba", label: "SBA loan (7a / 504)", desc: "Bank-backed, lowest rates", icon: Landmark },
      { value: "personal_credit", label: "First-time buyer, personal credit", desc: "No business history needed", icon: CreditCard },
      { value: "bridge", label: "Fast / bridge financing", desc: "Need it in days, not months", icon: Zap },
      { value: "unsure_buy", label: "Not sure — help me decide", desc: "I'll take the best option", icon: HelpCircle },
    ],
  },
  build: {
    label: "What are you financing?",
    options: [
      { value: "equipment_buildout", label: "Equipment + buildout together", desc: "Full turnkey package", icon: Package },
      { value: "construction_loan", label: "Construction / real estate loan", desc: "Building the space itself", icon: Building2 },
    ],
  },
  equipment: null, // direct result
  cash: {
    label: "What kind of cash do you need?",
    options: [
      { value: "working_capital", label: "Working capital / line of credit", desc: "Operations, payroll, cash flow", icon: Wallet },
      { value: "equipment_upgrade", label: "Equipment upgrade", desc: "Replacing or adding machines", icon: Settings },
    ],
  },
  unsure: {
    label: "What describes you best?",
    options: [
      { value: "credit_good", label: "My credit is 680+", desc: "Good score, need best rates", icon: Star },
      { value: "credit_low", label: "Credit under 680 or unsure", desc: "May need a different path", icon: CreditCard },
      { value: "need_fast", label: "I need money fast", desc: "Days, not weeks", icon: Clock },
    ],
  },
};

// ─── Routing logic ───────────────────────────────────────────────────────────

function route(q1: Q1Value, q2: Q2Value | null): PartnerId {
  if (q1 === "equipment") return "aadvantage";
  if (q1 === "buy") {
    if (q2 === "sba" || q2 === "unsure_buy") return "southend";
    if (q2 === "personal_credit") return "pfg";
    if (q2 === "bridge") return "rok";
    return "southend";
  }
  if (q1 === "build") {
    if (q2 === "construction_loan") return "southend";
    return "aadvantage";
  }
  if (q1 === "cash") {
    if (q2 === "equipment_upgrade") return "aadvantage";
    return "rok";
  }
  if (q1 === "unsure") {
    if (q2 === "credit_good") return "southend";
    if (q2 === "need_fast") return "rok";
    return "pfg";
  }
  return "southend";
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function OptionCard({
  icon: Icon,
  label,
  desc,
  selected,
  onClick,
}: {
  icon: any;
  label: string;
  desc: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      data-testid={`card-option-${label.toLowerCase().replace(/\s+/g, "-")}`}
      className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-150 flex items-start gap-3 group ${
        selected
          ? "border-[#C8A661] bg-[#C8A661]/10"
          : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
      }`}
    >
      <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${selected ? "bg-[#C8A661]/20" : "bg-white/5"}`}>
        <Icon className={`w-5 h-5 ${selected ? "text-[#C8A661]" : "text-white/50"}`} />
      </div>
      <div className="min-w-0">
        <p className={`font-semibold text-sm sm:text-base leading-snug ${selected ? "text-white" : "text-white/85"}`}>{label}</p>
        <p className={`text-xs sm:text-sm mt-0.5 ${selected ? "text-[#C8A661]/70" : "text-white/40"}`}>{desc}</p>
      </div>
      {selected && <CheckCircle2 className="w-4 h-4 text-[#C8A661] shrink-0 ml-auto mt-1" />}
    </button>
  );
}

function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all ${
            i < current ? "w-6 h-2 bg-[#C8A661]" : i === current ? "w-6 h-2 bg-[#C8A661]/60" : "w-2 h-2 bg-white/15"
          }`}
        />
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function FundingWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [q1, setQ1] = useState<Q1Value | null>(null);
  const [q2, setQ2] = useState<Q2Value | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [introSent, setIntroSent] = useState(false);

  const q2Config = q1 ? Q2[q1] : null;
  const totalSteps = q1 && Q2[q1] ? 3 : 2;
  const matchedPartner = q1 ? PARTNERS[route(q1, q2)] : null;

  const introMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/lead-qualifier/submit", {
        mainNeed: "funding",
        name,
        email,
        consent: true,
        fundingType: q1 ?? "unsure",
        fundingDetails: q2 ?? "",
        source: "funding-wizard",
        additionalNotes: `Routed to: ${matchedPartner?.name ?? "unknown"}`,
      });
      return res.json();
    },
    onSuccess: () => setIntroSent(true),
    onError: () => toast({ title: "Something went wrong", description: "Try again or go directly to the partner.", variant: "destructive" }),
  });

  function handleQ1(val: Q1Value) {
    setQ1(val);
    setQ2(null);
    if (!Q2[val]) {
      setStep(3);
    } else {
      setStep(2);
    }
  }

  function handleQ2(val: Q2Value) {
    setQ2(val);
    setStep(3);
  }

  function reset() {
    setStep(1);
    setQ1(null);
    setQ2(null);
    setName("");
    setEmail("");
    setIntroSent(false);
  }

  return (
    <>
      <SEO
        title="Laundromat Funding Wizard — Find Your Lender in 60 Seconds"
        description="Answer 2 quick questions and get matched with the right laundromat lender. SBA loans, equipment financing, startup capital, and fast working capital."
        canonicalUrl="https://washbizhub.com/funding-wizard"
        keywords={["laundromat funding", "SBA loan laundromat", "laundromat equipment financing", "laundromat startup capital", "laundromat working capital"]}
      />

      <div className="min-h-screen bg-[#09152B]">
        {/* Minimal header */}
        <div className="border-b border-white/5">
          <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/">
              <span className="text-[#C8A661] font-black text-lg tracking-tight cursor-pointer">WASHBIZHUB</span>
            </Link>
            <Link href="/funding">
              <span className="text-white/40 text-sm hover:text-white/60 cursor-pointer transition-colors flex items-center gap-1">
                All funding options <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">

          {/* ── Step 1: Q1 ─────────────────────────────────────────── */}
          {step === 1 && (
            <div>
              <ProgressDots total={2} current={0} />
              <div className="text-center mb-8">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">What are you trying to finance?</h1>
                <p className="text-white/50 text-sm sm:text-base">Tap your answer — we'll route you to the right lender.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Q1.map(opt => (
                  <OptionCard
                    key={opt.value}
                    icon={opt.icon}
                    label={opt.label}
                    desc={opt.desc}
                    selected={q1 === opt.value}
                    onClick={() => handleQ1(opt.value)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Step 2: Q2 ─────────────────────────────────────────── */}
          {step === 2 && q2Config && (
            <div>
              <ProgressDots total={3} current={1} />
              <div className="text-center mb-8">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">{q2Config.label}</h2>
                <p className="text-white/50 text-sm">One more and you're routed.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q2Config.options.map(opt => (
                  <OptionCard
                    key={opt.value}
                    icon={opt.icon}
                    label={opt.label}
                    desc={opt.desc}
                    selected={q2 === opt.value}
                    onClick={() => handleQ2(opt.value)}
                  />
                ))}
              </div>
              <div className="mt-5 text-center">
                <button
                  onClick={() => { setStep(1); setQ1(null); setQ2(null); }}
                  className="text-white/30 hover:text-white/50 text-sm flex items-center gap-1 mx-auto transition-colors"
                  data-testid="button-back-q1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Result ──────────────────────────────────────── */}
          {step === 3 && matchedPartner && (
            <div>
              <ProgressDots total={totalSteps} current={totalSteps} />

              {/* Match card */}
              <div className={`rounded-2xl border border-white/10 bg-gradient-to-br ${matchedPartner.accentBg} p-6 sm:p-8 mb-6`}
                data-testid="card-partner-result"
              >
                <Badge className={`${matchedPartner.badgeColor} text-xs font-bold mb-4 no-default-active-elevate`}>
                  {matchedPartner.badge}
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-1">{matchedPartner.name}</h2>
                <p className="text-white/60 text-sm sm:text-base mb-5">{matchedPartner.tagline}</p>

                <div className="bg-white/[0.04] rounded-xl p-4 mb-6 border border-white/5">
                  <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mb-1">Why this match</p>
                  <p className="text-white/85 text-sm leading-relaxed">{matchedPartner.why}</p>
                </div>

                <ul className="grid grid-cols-2 gap-2 mb-6">
                  {matchedPartner.products.map(p => (
                    <li key={p} className="flex items-center gap-2 text-sm text-white/60">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: matchedPartner.accent }} />
                      {p}
                    </li>
                  ))}
                </ul>

                <a href={matchedPartner.link} target="_blank" rel="noopener noreferrer" data-testid="link-partner-cta">
                  <Button
                    size="lg"
                    className="w-full font-bold text-base gap-2"
                    style={{ backgroundColor: matchedPartner.accent, color: "#09152B" }}
                  >
                    Go to {matchedPartner.name} <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
              </div>

              {/* Optional intro capture */}
              {!introSent ? (
                <div className="bg-white/[0.03] rounded-xl border border-white/8 p-5 sm:p-6">
                  <p className="text-white font-semibold mb-1 text-sm sm:text-base">Want Nick's personal intro?</p>
                  <p className="text-white/45 text-xs sm:text-sm mb-4">
                    Drop your name and email. Nick will personally introduce you to the right contact at {matchedPartner.name}.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Your name"
                      className="bg-white/5 border-white/15 text-white placeholder:text-white/30 flex-1"
                      data-testid="input-wizard-name"
                    />
                    <Input
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="Email address"
                      type="email"
                      className="bg-white/5 border-white/15 text-white placeholder:text-white/30 flex-1"
                      data-testid="input-wizard-email"
                    />
                    <Button
                      onClick={() => introMutation.mutate()}
                      disabled={!name.trim() || !email.trim() || introMutation.isPending}
                      className="bg-white/10 text-white border border-white/15 hover:bg-white/15 shrink-0"
                      data-testid="button-wizard-intro"
                    >
                      {introMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Get Intro"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-500/10 rounded-xl border border-emerald-500/20 p-5 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-white font-semibold mb-1">You're on Nick's list</p>
                  <p className="text-white/50 text-sm">Expect a personal intro within 1 business day.</p>
                </div>
              )}

              {/* Start over */}
              <div className="text-center mt-6">
                <button
                  onClick={reset}
                  className="text-white/25 hover:text-white/45 text-sm transition-colors"
                  data-testid="button-wizard-reset"
                >
                  Start over
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Trust footer */}
        <div className="border-t border-white/5 py-6">
          <div className="max-w-2xl mx-auto px-4 text-center">
            <p className="text-white/25 text-xs">
              WashBizHub connects laundromat buyers with pre-vetted lenders. We never sell your info.
              All partner links are affiliate/referral links — using them costs you nothing.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
