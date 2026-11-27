import { useState, useMemo } from "react";
import { useParams, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft, Lock, ChevronRight, Wrench, Clock, Shield,
  AlertTriangle, CheckCircle2, Zap, Droplets, Volume2,
  Thermometer, RotateCw, Coins, Vibrate, Wind, Gauge,
  Flame, Settings, Waves, Timer, CreditCard, Star,
  BookOpen, ArrowRight, ExternalLink,
} from "lucide-react";
import {
  FLOW_TEMPLATES, FLOW_CATEGORIES,
  type TroubleshootingFlowData, type FlowNode, type FlowIcon,
} from "@/data/troubleshooting-flows";
import { TroubleshootingFlowRunner } from "@/components/TroubleshootingFlow";

const FLOW_ICONS: Record<FlowIcon, typeof Zap> = {
  zap: Zap, droplets: Droplets, volume: Volume2, alert: AlertTriangle,
  thermometer: Thermometer, spin: RotateCw, coins: Coins, vibrate: Vibrate,
  lock: Lock, wind: Wind, gauge: Gauge, flame: Flame, settings: Settings,
  waves: Waves, beaker: Waves, timer: Timer, "credit-card": CreditCard,
  fire: Flame, wrench: Wrench,
};

const CATEGORY_LABELS: Record<string, string> = {
  washer: "Commercial Washer", dryer: "Commercial Dryer",
  payment: "Payment System", general: "General Equipment",
};

const FREE_STEPS_LIMIT = 3;

function getFlowStepsPreview(flow: TroubleshootingFlowData): FlowNode[] {
  const steps: FlowNode[] = [];
  let currentId: string | null = flow.startNodeId;
  const visited = new Set<string>();

  while (currentId && steps.length < 8) {
    if (visited.has(currentId)) break;
    visited.add(currentId);
    const node = flow.nodes.find(n => n.id === currentId);
    if (!node) break;
    steps.push(node);
    const nextOption = node.options.find(o => o.nextNodeId && !o.diagnosis);
    currentId = nextOption?.nextNodeId ?? null;
  }
  return steps;
}

function countDiagnoses(flow: TroubleshootingFlowData): number {
  let count = 0;
  for (const node of flow.nodes) {
    for (const opt of node.options) {
      if (opt.diagnosis) count++;
    }
  }
  return count;
}

function getEstimatedTime(flow: TroubleshootingFlowData): string {
  const diagnoses = flow.nodes.flatMap(n => n.options.filter(o => o.diagnosis).map(o => o.diagnosis!));
  if (diagnoses.length === 0) return "15-45 min";
  const times = diagnoses.map(d => {
    const match = d.estimatedRepairTime.match(/(\d+)/);
    return match ? parseInt(match[1]) : 30;
  });
  const min = Math.min(...times);
  const max = Math.max(...times);
  return `${min}-${max} min`;
}

function getAvgDifficulty(flow: TroubleshootingFlowData): number {
  const diagnoses = flow.nodes.flatMap(n => n.options.filter(o => o.diagnosis).map(o => o.diagnosis!));
  if (diagnoses.length === 0) return 2;
  return Math.round(diagnoses.reduce((s, d) => s + d.difficulty, 0) / diagnoses.length);
}

function getDirectAnswer(flow: TroubleshootingFlowData): string {
  const categoryLabel = CATEGORY_LABELS[flow.category] || "commercial laundry equipment";
  const firstStep = flow.nodes.find(n => n.id === flow.startNodeId);
  const diagCount = countDiagnoses(flow);

  return `When your ${categoryLabel.toLowerCase()} ${flow.title.toLowerCase()}, start by ${
    firstStep?.instruction?.toLowerCase() || firstStep?.question?.toLowerCase() || "inspecting the machine"
  }. This guided troubleshooting flow covers ${flow.nodes.length} diagnostic checkpoints and ${diagCount} possible diagnoses, with step-by-step repair instructions, estimated repair times, and recommended replacement parts for each outcome.`;
}

function generateFlowFAQs(flow: TroubleshootingFlowData) {
  const categoryLabel = CATEGORY_LABELS[flow.category] || "commercial laundry equipment";
  const diagCount = countDiagnoses(flow);
  const diagnoses = flow.nodes.flatMap(n => n.options.filter(o => o.diagnosis).map(o => o.diagnosis!));
  const topCauses = diagnoses.slice(0, 3).map(d => d.issue).join("; ");

  return [
    {
      question: `What causes a ${categoryLabel.toLowerCase()} to ${flow.title.toLowerCase().replace("machine ", "").replace("won't ", "not ")}?`,
      answer: `Common causes include: ${topCauses || flow.description}. Use our ${flow.nodes.length}-step guided diagnostic to pinpoint the exact issue and get repair instructions.`,
    },
    {
      question: `How do I troubleshoot when my ${categoryLabel.toLowerCase()} ${flow.title.toLowerCase().replace("machine ", "")}?`,
      answer: `Start with our guided troubleshooting flow: ${flow.description}. The diagnostic covers ${diagCount} possible outcomes with estimated repair times and difficulty ratings.`,
    },
    {
      question: `How long does it take to fix a ${categoryLabel.toLowerCase()} that ${flow.title.toLowerCase().replace("machine ", "")}?`,
      answer: `Repair time varies by root cause. Our diagnostic covers fixes ranging from ${getEstimatedTime(flow)}, from basic DIY repairs to professional-level service.`,
    },
    {
      question: `Do I need a professional to fix this ${categoryLabel.toLowerCase()} issue?`,
      answer: `It depends on the root cause. Our guided diagnostic identifies the specific problem and rates each fix by difficulty (1-5). Some fixes are basic DIY, while others require a certified technician.`,
    },
  ];
}

function FlowGuidePage() {
  const params = useParams<{ flowId: string }>();
  const flowId = params.flowId;
  const { user } = useAuth();
  const [showFullFlow, setShowFullFlow] = useState(false);

  const flow = useMemo(() => FLOW_TEMPLATES.find(f => f.id === flowId), [flowId]);

  if (!flow) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A1628" }}>
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-400" />
            <h1 className="text-xl font-bold mb-2">Guide Not Found</h1>
            <p className="text-sm text-muted-foreground mb-4">This troubleshooting guide doesn't exist.</p>
            <Link href="/service-guy-ai">
              <Button data-testid="button-back-to-service-guy">Back to Service Guy AI</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isPro = !!(user as any)?.subscriptionTier && ["pro", "enterprise"].includes((user as any).subscriptionTier);
  const Icon = FLOW_ICONS[flow.icon] || Wrench;
  const categoryLabel = CATEGORY_LABELS[flow.category] || "General";
  const stepsPreview = getFlowStepsPreview(flow);
  const diagCount = countDiagnoses(flow);
  const estTime = getEstimatedTime(flow);
  const avgDiff = getAvgDifficulty(flow);
  const directAnswer = getDirectAnswer(flow);
  const faqs = generateFlowFAQs(flow);
  const relatedFlows = FLOW_TEMPLATES.filter(f => f.id !== flow.id && f.category === flow.category).slice(0, 4);
  const allRelatedFlows = relatedFlows.length < 4
    ? [...relatedFlows, ...FLOW_TEMPLATES.filter(f => f.id !== flow.id && f.category !== flow.category).slice(0, 4 - relatedFlows.length)]
    : relatedFlows;

  const pageTitle = `${flow.title} — Troubleshooting Guide`;
  const pageDescription = `Step-by-step troubleshooting guide: ${flow.description}. Covers ${flow.nodes.length} diagnostic steps, ${diagCount} possible diagnoses, with repair times and parts recommendations.`;
  const canonicalUrl = `https://washbizhub.com/service-guy-ai/guides/${flow.id}`;

  const howToSteps = stepsPreview.map((step, i) => ({
    "@type": "HowToStep",
    position: i + 1,
    name: `Step ${i + 1}: ${step.question.slice(0, 80)}`,
    text: step.instruction || step.question,
    ...(step.safetyWarning ? { itemListElement: [{ "@type": "HowToDirection", text: `Safety: ${step.safetyWarning}` }] } : {}),
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: `How to Troubleshoot: ${flow.title}`,
        description: directAnswer,
        totalTime: `PT${estTime.split("-")[1]?.replace(/\s*min/, "") || "45"}M`,
        estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0-200" },
        tool: [
          { "@type": "HowToTool", name: "Multimeter" },
          { "@type": "HowToTool", name: "Screwdriver set" },
          { "@type": "HowToTool", name: "Adjustable wrench" },
          { "@type": "HowToTool", name: "Flashlight" },
        ],
        step: howToSteps,
        image: "https://washbizhub.com/og-service-guy.png",
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(faq => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
      {
        "@type": "TechArticle",
        headline: pageTitle,
        description: pageDescription,
        url: canonicalUrl,
        proficiencyLevel: avgDiff <= 2 ? "Beginner" : avgDiff <= 3 ? "Intermediate" : "Expert",
        author: {
          "@type": "Organization",
          name: "WashBizHub Service Guy AI",
          url: "https://washbizhub.com/service-guy-ai",
          founder: {
            "@type": "Person",
            name: "Nick Kremers",
            jobTitle: "Founder & CEO",
            description: "Third-generation commercial laundry professional",
          },
        },
        publisher: {
          "@type": "Organization",
          name: "WashBizHub",
          url: "https://washbizhub.com",
          logo: { "@type": "ImageObject", url: "https://washbizhub.com/logo.png" },
        },
        datePublished: "2025-01-15",
        dateModified: new Date().toISOString().split("T")[0],
        about: {
          "@type": "Thing",
          name: `${categoryLabel} Troubleshooting`,
          description: flow.description,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://washbizhub.com" },
          { "@type": "ListItem", position: 2, name: "Service Guy AI", item: "https://washbizhub.com/service-guy-ai" },
          { "@type": "ListItem", position: 3, name: "Troubleshooting Guides", item: "https://washbizhub.com/service-guy-ai/guides" },
          { "@type": "ListItem", position: 4, name: flow.title, item: canonicalUrl },
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: "Service Guy AI",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://washbizhub.com/service-guy-ai",
        offers: [
          { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Basic — 2 lookups/month" },
          { "@type": "Offer", price: "79", priceCurrency: "USD", description: "Pro — Unlimited access" },
        ],
      },
    ],
  };

  const speakableSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "h2", ".speakable", ".direct-answer"] },
    url: canonicalUrl,
  };

  return (
    <div className="min-h-screen" style={{ background: "#0A1628" }}>
      <SEO
        title={pageTitle}
        description={pageDescription}
        canonicalUrl={canonicalUrl}
        keywords={[
          flow.title.toLowerCase(),
          `${categoryLabel.toLowerCase()} troubleshooting`,
          `${flow.title.toLowerCase()} guide`,
          "commercial laundry repair",
          "laundromat equipment fix",
          ...flow.commonCodes.slice(0, 3).map(c => `error code ${c}`),
        ]}
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(speakableSchema)}</script>
      </Helmet>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-white/40 mb-6 flex-wrap" data-testid="nav-breadcrumbs">
          <Link href="/" className="hover:text-white/60 transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/service-guy-ai" className="hover:text-white/60 transition-colors">Service Guy AI</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-white/60">{flow.title}</span>
        </nav>

        {/* Hero */}
        <div className="mb-8">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(43,181,178,0.15)", border: "1px solid rgba(43,181,178,0.3)" }}>
              <Icon className="w-7 h-7" style={{ color: "#2BB5B2" }} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <Badge variant="outline" className="text-xs border-teal-500/30 text-teal-400" data-testid="badge-category">
                  {categoryLabel}
                </Badge>
                <Badge variant="outline" className="text-xs border-white/20 text-white/50" data-testid="badge-steps">
                  {flow.nodes.length} Steps
                </Badge>
                <Badge variant="outline" className="text-xs border-white/20 text-white/50" data-testid="badge-diagnoses">
                  {diagCount} Diagnoses
                </Badge>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-2" data-testid="text-flow-title">
                {flow.title} — Troubleshooting Guide
              </h1>
              <p className="text-sm text-white/50">{flow.description}</p>
            </div>
          </div>

          {/* Quick stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            {[
              { icon: Clock, label: "Est. Repair Time", value: estTime },
              { icon: Wrench, label: "Difficulty", value: `${avgDiff}/5` },
              { icon: CheckCircle2, label: "Diagnostic Steps", value: `${flow.nodes.length}` },
              { icon: Shield, label: "Possible Outcomes", value: `${diagCount}` },
            ].map(stat => (
              <div key={stat.label} className="rounded-lg px-3 py-2.5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <stat.icon className="w-3.5 h-3.5 text-white/30" />
                  <span className="text-xs text-white/30 uppercase tracking-wider">{stat.label}</span>
                </div>
                <span className="text-sm font-bold text-white/80">{stat.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Direct Answer (AEO optimized) */}
        <div className="direct-answer speakable rounded-lg px-4 py-3 mb-6"
          style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.15)" }}>
          <p className="text-[13px] text-white/70 leading-relaxed" data-testid="text-direct-answer">
            {directAnswer}
          </p>
        </div>

        {/* Common Error Codes */}
        {flow.commonCodes.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-3 speakable">
              Common Error Codes
            </h2>
            <div className="flex flex-wrap gap-2">
              {flow.commonCodes.map(code => (
                <Link key={code} href={`/error-codes?q=${encodeURIComponent(code)}`}>
                  <Badge variant="outline" className="text-xs border-amber-500/30 text-amber-400 hover-elevate cursor-pointer"
                    data-testid={`badge-code-${code}`}>
                    {code}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Interactive flow or step preview */}
        {showFullFlow && isPro ? (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider">Interactive Diagnostic</h2>
              <Button size="sm" variant="outline" onClick={() => setShowFullFlow(false)} data-testid="button-close-flow">
                <ArrowLeft className="w-3 h-3 mr-1" /> Back to Guide
              </Button>
            </div>
            <TroubleshootingFlowRunner flowId={flow.id} onClose={() => setShowFullFlow(false)} />
          </div>
        ) : (
          <div className="mb-8">
            <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-4 speakable">
              Step-by-Step Diagnostic
            </h2>
            <div className="space-y-3">
              {stepsPreview.map((step, idx) => {
                const isGated = idx >= FREE_STEPS_LIMIT && !isPro;
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg px-4 py-3 transition-all ${isGated ? "blur-[3px] select-none" : ""}`}
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                    data-testid={`step-${idx}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold"
                        style={{ background: "rgba(43,181,178,0.15)", color: "#2BB5B2" }}>
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-white/80 mb-1">{step.question}</p>
                        {step.instruction && (
                          <p className="text-xs text-white/40 mb-2">{step.instruction}</p>
                        )}
                        {step.safetyWarning && (
                          <div className="flex items-start gap-1.5 mt-1.5 px-2.5 py-1.5 rounded-md" style={{ background: "rgba(245,158,11,0.08)" }}>
                            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                            <span className="text-xs text-amber-400/80">{step.safetyWarning}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {step.options.map((opt, oi) => (
                            <Badge key={oi} variant="outline" className="text-xs border-white/10 text-white/40">
                              {opt.label}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pro gate */}
            {!isPro && stepsPreview.length > FREE_STEPS_LIMIT && (
              <div className="mt-4 rounded-lg px-5 py-5 text-center"
                style={{ background: "linear-gradient(135deg, rgba(43,181,178,0.08) 0%, rgba(200,166,97,0.08) 100%)", border: "1px solid rgba(43,181,178,0.2)" }}
                data-testid="section-pro-gate"
              >
                <Lock className="w-8 h-8 mx-auto mb-2" style={{ color: "#C8A661" }} />
                <h3 className="text-base font-bold text-white/90 mb-1">
                  Unlock Full Diagnostic Flow
                </h3>
                <p className="text-[12px] text-white/40 mb-4 max-w-md mx-auto">
                  Get access to all {flow.nodes.length} diagnostic steps, {diagCount} detailed diagnoses with repair instructions, parts recommendations with pricing, and the interactive guided flow runner.
                </p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <Link href="/service-guy-pricing">
                    <Button style={{ background: "#2BB5B2", color: "#0A1628" }} className="font-bold" data-testid="button-upgrade-pro">
                      Upgrade to Pro — $149/mo
                    </Button>
                  </Link>
                  <Link href="/service-guy-ai">
                    <Button variant="outline" className="text-white/60" data-testid="button-try-free">
                      Try 2 Free Lookups
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {/* Pro users get interactive button */}
            {isPro && (
              <div className="mt-4 text-center">
                <Button onClick={() => setShowFullFlow(true)}
                  style={{ background: "#2BB5B2", color: "#0A1628" }}
                  className="font-bold"
                  data-testid="button-start-interactive"
                >
                  <Zap className="w-4 h-4 mr-1.5" />
                  Start Interactive Diagnostic
                </Button>
              </div>
            )}
          </div>
        )}

        {/* FAQ Section (SEO) */}
        <div className="mb-8">
          <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-4 speakable">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2">
            {faqs.map((faq, i) => (
              <details key={i} className="group rounded-lg"
                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}
                data-testid={`faq-${i}`}
              >
                <summary className="px-4 py-3 cursor-pointer text-[13px] font-semibold text-white/70 hover:text-white/90 transition-colors list-none flex items-center justify-between gap-2">
                  {faq.question}
                  <ChevronRight className="w-3.5 h-3.5 text-white/30 group-open:rotate-90 transition-transform shrink-0" />
                </summary>
                <div className="px-4 pb-3">
                  <p className="text-[12px] text-white/45 leading-relaxed">{faq.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>

        {/* Related Guides */}
        {allRelatedFlows.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-4">
              Related Troubleshooting Guides
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {allRelatedFlows.map(rf => {
                const RfIcon = FLOW_ICONS[rf.icon] || Wrench;
                return (
                  <Link key={rf.id} href={`/service-guy-ai/guides/${rf.id}`}>
                    <div className="rounded-lg px-4 py-3 hover-elevate cursor-pointer transition-all"
                      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                      data-testid={`card-related-${rf.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <RfIcon className="w-5 h-5 shrink-0" style={{ color: "#2BB5B2" }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-white/70 truncate">{rf.title}</p>
                          <p className="text-xs text-white/30 truncate">{rf.description}</p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-white/20 shrink-0" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="rounded-lg px-5 py-5 text-center mb-8"
          style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.15)" }}>
          <h2 className="text-base font-bold text-white/80 mb-2 speakable">Need More Help?</h2>
          <p className="text-[12px] text-white/40 mb-4 max-w-lg mx-auto">
            Service Guy AI has {FLOW_TEMPLATES.length} guided troubleshooting flows, 81 verified machine models across 15 brands, AI-powered photo diagnosis, and step-by-step repair guides.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/service-guy-ai">
              <Button style={{ background: "#2BB5B2", color: "#0A1628" }} className="font-bold" data-testid="button-cta-main">
                <Wrench className="w-4 h-4 mr-1.5" /> Open Service Guy AI
              </Button>
            </Link>
            <Link href="/error-codes">
              <Button variant="outline" className="text-white/60" data-testid="button-cta-codes">
                <BookOpen className="w-4 h-4 mr-1.5" /> Browse Error Codes
              </Button>
            </Link>
          </div>
        </div>

        {/* Back link */}
        <div className="text-center pb-8">
          <Link href="/service-guy-ai" className="text-xs text-white/30 hover:text-white/50 transition-colors inline-flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Back to Service Guy AI
          </Link>
        </div>
      </div>
    </div>
  );
}

export default FlowGuidePage;
