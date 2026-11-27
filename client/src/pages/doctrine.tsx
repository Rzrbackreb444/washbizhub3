import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { SocialShare } from "@/components/SocialShare";
import {
  BookOpen, GraduationCap, Award, CheckCircle, Lock, Play,
  ArrowRight, Clock, Target, Briefcase, TrendingUp, Zap,
  DollarSign, Shield, Building2, Users, Star, ChevronDown,
  ChevronRight, FileText, Wrench, MapPin, Calculator,
  AlertTriangle, Flame, Crown, Download, Sparkles,
  ClipboardCheck, Scale, Megaphone, Settings, Heart
} from "lucide-react";

const NAVY = "#09152B";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";

interface DoctrineChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  isFree: boolean;
  icon: any;
  tools?: string[];
}

interface DoctrinePart {
  id: string;
  number: string;
  title: string;
  description: string;
  chapters: DoctrineChapter[];
}

const CURRICULUM: DoctrinePart[] = [
  {
    id: "part-1",
    number: "I",
    title: "Foundations of a Legacy",
    description: "Understand the fundamentals that separate profitable laundromats from money pits. Three generations of hard-won wisdom distilled into actionable principles.",
    chapters: [
      { id: "ch-1", number: 1, title: "The Three-Generation Blueprint", subtitle: "How the Kremers family built a laundromat legacy — and what you can learn from 50+ years of operation", estimatedMinutes: 25, isFree: true, icon: Building2 },
      { id: "ch-2", number: 2, title: "The Truth About This Business", subtitle: "Real numbers, real margins, real expectations — no Instagram fantasy", estimatedMinutes: 30, isFree: true, icon: Target },
      { id: "ch-3", number: 3, title: "Location Is Law", subtitle: "The CLEANBI scoring system, demographic analysis, and why 80% of your success is decided before you sign a lease", estimatedMinutes: 35, isFree: true, icon: MapPin, tools: ["CLEANBI Explorer", "Locator Map"] },
      { id: "ch-4", number: 4, title: "Lease Logic and Negotiation Survival", subtitle: "Larry Larsen's 50 lease traps, assignment clauses, rent escalation math, and scripts that save you thousands", estimatedMinutes: 40, isFree: true, icon: Scale, tools: ["Lease Red Flag Checklist"] },
    ],
  },
  {
    id: "part-2",
    number: "II",
    title: "Building the Machine",
    description: "Equipment intelligence, store design, and funding strategies that separate profitable operators from struggling owners.",
    chapters: [
      { id: "ch-5", number: 5, title: "Equipment Intelligence", subtitle: "Brand comparisons, capacity planning, cost-per-turn analysis, and the specs that actually matter", estimatedMinutes: 40, isFree: false, icon: Wrench, tools: ["Equipment Spec Reference"] },
      { id: "ch-6", number: 6, title: "The Great Debate: Softmount vs. Hardmount", subtitle: "15-year TCO analysis, vibration engineering, floor requirements, and when each type wins", estimatedMinutes: 25, isFree: false, icon: Settings },
      { id: "ch-7", number: 7, title: "Top Loaders: Myths, Truths, and When They Make Sense", subtitle: "The case for and against top-loaders in modern stores", estimatedMinutes: 20, isFree: false, icon: Zap },
      { id: "ch-8", number: 8, title: "Design, Layout, and Customer Flow", subtitle: "Floor plans for every store size, traffic flow optimization, and the psychology of laundromat design", estimatedMinutes: 35, isFree: false, icon: Building2 },
      { id: "ch-9", number: 9, title: "Funding the Dream", subtitle: "SBA loans, seller financing, equipment leasing, and creative deal structures", estimatedMinutes: 30, isFree: false, icon: DollarSign, tools: ["Financial Plan Template"] },
    ],
  },
  {
    id: "part-3",
    number: "III",
    title: "Operations & Protection",
    description: "Systems that run your store without running you into the ground. Maintenance, insurance, safety, and staffing that scale.",
    chapters: [
      { id: "ch-10", number: 10, title: "Clean Operations", subtitle: "KPI tracking, maintenance discipline, utility cost control — the metrics that separate 28% margins from 38%", estimatedMinutes: 45, isFree: false, icon: ClipboardCheck, tools: ["Operations Checklist Bundle", "Maintenance Log"] },
      { id: "ch-11", number: 11, title: "Insurance & Liability Protection", subtitle: "Larry's complete insurance guide — coverage minimums, gap analysis, and how maintenance lowers premiums", estimatedMinutes: 30, isFree: false, icon: Shield },
      { id: "ch-12", number: 12, title: "Fire Prevention & Safety", subtitle: "Lint fire prevention, emergency protocols, inspection checklists, and the safety systems that protect your investment", estimatedMinutes: 25, isFree: false, icon: Flame },
      { id: "ch-13", number: 13, title: "Staffing and Human Systems", subtitle: "Hiring, training, theft prevention, compensation structures, and opening/closing procedures", estimatedMinutes: 35, isFree: false, icon: Users, tools: ["Employee Handbook"] },
    ],
  },
  {
    id: "part-4",
    number: "IV",
    title: "Growth, Marketing & Exit",
    description: "Scale from one store to many. Market effectively. And when it's time, sell or pass the torch at maximum value.",
    chapters: [
      { id: "ch-14", number: 14, title: "Marketing That Works", subtitle: "Google Business Profile optimization, loyalty programs, what drives ROI vs. what wastes money", estimatedMinutes: 30, isFree: false, icon: Megaphone, tools: ["Marketing Plan Template"] },
      { id: "ch-15", number: 15, title: "The Laundromat Success Doctrine", subtitle: "The complete operational philosophy — systems, metrics, and mindset for lasting success", estimatedMinutes: 25, isFree: false, icon: Award },
      { id: "ch-16", number: 16, title: "Scaling Smart: The Multi-Store Mindset", subtitle: "When to expand, how to systematize, and the economics of multi-unit operation", estimatedMinutes: 30, isFree: false, icon: TrendingUp },
      { id: "ch-17", number: 17, title: "Selling or Passing the Torch", subtitle: "Valuation methods, deal preparation, and legacy planning for your laundromat empire", estimatedMinutes: 25, isFree: false, icon: Heart },
    ],
  },
];

const BONUS_CHAPTERS: DoctrineChapter[] = [
  { id: "ch-18", number: 18, title: "The AI Revolution in Laundromats", subtitle: "IoT, predictive maintenance, smart pricing, and technology that pays for itself", estimatedMinutes: 20, isFree: false, icon: Sparkles },
  { id: "ch-19", number: 19, title: "Sustainability and Green Operations", subtitle: "Water reclaim, energy efficiency, and the business case for going green", estimatedMinutes: 20, isFree: false, icon: Target },
  { id: "ch-20", number: 20, title: "Hybrid Business Models and Delivery Services", subtitle: "Wash-dry-fold, pickup/delivery, commercial accounts, and revenue diversification", estimatedMinutes: 25, isFree: false, icon: Briefcase },
];

const INTERACTIVE_TOOLS = [
  { name: "Due Diligence Tracker", description: "Larry's 37-point interactive checklist with GO/NO-GO gates", icon: ClipboardCheck, chapter: "Appendix C" },
  { name: "Lease Red Flag Scorer", description: "Score any lease against Larry's 50 trap alerts — get a risk rating", icon: AlertTriangle, chapter: "Appendix I" },
  { name: "Water Bill Analyzer", description: "Verify seller revenue claims using utility consumption data", icon: Calculator, chapter: "Appendix D" },
  { name: "Equipment Spec Reference", description: "Complete brand/model comparison tables for washers and dryers", icon: Wrench, chapter: "Appendix E" },
  { name: "Build vs. Buy Matrix", description: "Decision framework with 8-factor weighted analysis", icon: Scale, chapter: "Appendix F" },
  { name: "Insurance Gap Analyzer", description: "Verify your coverage against industry minimums", icon: Shield, chapter: "Appendix G" },
];

const OUTCOMES = [
  { stat: "50+", label: "Lease traps to avoid" },
  { stat: "37", label: "Due diligence checkpoints" },
  { stat: "17", label: "Location scoring factors" },
  { stat: "20", label: "In-depth chapters" },
  { stat: "6", label: "Interactive tools" },
  { stat: "13", label: "Downloadable templates" },
];

const allChapters = [...CURRICULUM.flatMap(p => p.chapters), ...BONUS_CHAPTERS];
const totalChapters = allChapters.length;
const totalMinutes = allChapters.reduce((sum, ch) => sum + ch.estimatedMinutes, 0);

const doctrineSchema = {
  "@context": "https://schema.org",
  "@type": "Course",
  name: "The Laundromat Doctrine Academy",
  description: "A three-generation playbook for building, optimizing, and scaling profitable laundromat stores. 12 chapters of interactive learning with tools, templates, and knowledge checks.",
  provider: { "@type": "Organization", name: "WashBizHub", url: "https://washbizhub.com" },
  hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${Math.round(totalMinutes / 60)}H` },
  offers: { "@type": "Offer", price: "499", priceCurrency: "USD", availability: "https://schema.org/InStock" },
};

export default function DoctrinePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [expandedPart, setExpandedPart] = useState<string | null>("part-1");

  const { data: progressData } = useQuery<{ completedChapters: string[]; overallProgress: number; isEnrolled: boolean }>({
    queryKey: ["/api/doctrine/progress"],
    enabled: !!user,
  });

  const completedChapters = new Set(progressData?.completedChapters || []);
  const overallProgress = progressData?.overallProgress || 0;
  const isEnrolled = progressData?.isEnrolled || false;

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="The Laundromat Doctrine — 12-Chapter Course"
        description="Master the laundromat business with The Laundromat Doctrine — a three-generation playbook by Nick Kremers and Larry Larsen. From site selection to scaling."
        canonicalUrl="/doctrine"
        ogType="website"
        ogImage="/og-image.png"
        keywords={["laundromat business course", "laundromat training", "laundromat due diligence", "coin laundry business plan", "laundromat academy", "how to buy a laundromat", "laundromat operations guide", "coin laundry training"]}
        structuredData={doctrineSchema}
        author={{ name: "Nick Kremers", expertise: "Founder & Third-Generation Laundromat Professional", credentials: "Co-authored with Larry Larsen, U.S. Navy Veteran and career laundromat owner" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Academy", url: "/doctrine" },
        ]}
        faqs={[
          { question: "What is The Laundromat Doctrine?", answer: "A 12-chapter interactive course teaching you how to find, evaluate, buy, operate, and scale a profitable laundromat. Written by Nick Kremers (third-generation laundromat professional) and Larry Larsen (career laundromat owner and U.S. Navy Veteran)." },
          { question: "How much does The Laundromat Doctrine cost?", answer: "Part I (Chapters 1-4) is free. The full course is a one-time $499 — and includes 1 year of WashBizHub Pro ($1,490 value). Or get it bundled with a Pro subscription ($149/mo)." },
          { question: "What's included in The Laundromat Doctrine?", answer: "20 in-depth chapters with quizzes, 6 interactive tools (due diligence tracker, lease red flag scorer, water bill analyzer), 13 downloadable templates, and a completion certificate." },
          { question: "Who should take this course?", answer: "Anyone buying their first laundromat, existing owners looking to optimize, investors evaluating deals, or operators wanting to scale to multiple locations." },
          { question: "Is The Laundromat Doctrine based on real experience?", answer: "Yes. It's based on 50+ years of combined experience from the Kremers family (three generations in the laundromat industry in Arkansas) and Larry Larsen's decades of hands-on ownership." },
          { question: "Can I try it before I buy?", answer: "Yes. Part I (Chapters 1-4: Foundations of a Legacy) is completely free — no credit card required. You'll learn the fundamentals and decide if the full course is right for you." },
        ]}
        speakableSelectors={["[data-testid='heading-doctrine-title']", "[data-testid='badge-doctrine-flagship']"]}
      />

      <section className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0f2440 50%, ${NAVY} 100%)` }}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-64 h-64 rounded-full" style={{ background: GOLD, filter: "blur(120px)" }} />
          <div className="absolute bottom-20 right-10 w-48 h-48 rounded-full" style={{ background: TEAL, filter: "blur(100px)" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40 text-sm px-4 py-1.5" data-testid="badge-doctrine-flagship">
                <BookOpen className="w-4 h-4 mr-2" />
                Flagship Learning Experience
              </Badge>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 leading-tight" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }} data-testid="heading-doctrine-title">
                THE LAUNDROMAT<br />
                <span style={{ color: GOLD }}>DOCTRINE</span>
              </h1>

              <p className="text-lg md:text-xl text-gray-300 mb-2 font-medium">
                A Three-Generation Playbook for Building, Optimizing, and Scaling Profitable Stores
              </p>
              <p className="text-sm text-gray-400 mb-4">
                By Nicholas Kremers &amp; Lawrence "Laundromat Larry" Larsen
              </p>
              <div className="mb-8">
                <SocialShare
                  url="/doctrine"
                  title="The Laundromat Doctrine"
                  description="A three-generation playbook for building, optimizing, and scaling profitable laundromat stores."
                  buttonVariant="outline"
                  buttonSize="sm"
                  className="border-white/30 text-white"
                />
              </div>

              {isEnrolled && (
                <div className="mb-8 bg-white/5 backdrop-blur border border-white/10 rounded-lg p-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                    <span className="text-sm text-gray-300 font-medium">Your Progress</span>
                    <span className="text-sm font-bold" style={{ color: GOLD }}>{overallProgress}% Complete</span>
                  </div>
                  <Progress value={overallProgress} className="h-2" />
                  <p className="text-xs text-gray-400 mt-2">{completedChapters.size} of {totalChapters} chapters completed</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {isEnrolled ? (
                  <Button size="lg" className="gap-2 text-base font-bold" style={{ background: GOLD, color: NAVY }} onClick={() => setLocation("/doctrine/ch-1")} data-testid="button-continue-learning">
                    <Play className="w-5 h-5" />
                    Continue Learning
                  </Button>
                ) : (
                  <>
                    <Button size="lg" className="gap-2 text-base font-bold" style={{ background: GOLD, color: NAVY }} onClick={() => setLocation("/doctrine/ch-1")} data-testid="button-start-free">
                      <Play className="w-5 h-5" />
                      Start Free Preview
                    </Button>
                    <Button size="lg" variant="outline" className="gap-2 text-base border-white/30 text-white backdrop-blur bg-white/5" onClick={() => {
                      document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" });
                    }} data-testid="button-see-pricing">
                      <Crown className="w-5 h-5" />
                      Get Full Access — $499
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:block">
              <div className="bg-gradient-to-br from-white/5 to-white/[0.02] backdrop-blur border border-white/10 rounded-2xl p-8 space-y-4">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ background: GOLD }}>
                    <BookOpen className="w-6 h-6" style={{ color: NAVY }} />
                  </div>
                  <div>
                    <div className="text-white font-bold text-lg">Complete Curriculum</div>
                    <div className="text-gray-400 text-sm">{totalChapters} chapters across 4 parts</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {OUTCOMES.map((o, i) => (
                    <div key={i} className="bg-white/5 rounded-lg p-3 text-center">
                      <div className="text-2xl font-black" style={{ color: GOLD }}>{o.stat}</div>
                      <div className="text-xs text-gray-300 font-medium">{o.label}</div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-400 pt-2">
                  <Clock className="w-4 h-4" />
                  <span>{Math.round(totalMinutes / 60)} hours of structured learning</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-muted/30 border-b">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3" data-testid="heading-outcomes">What You'll Walk Away With</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Not theory. Not motivation. Actual systems, checklists, and decision frameworks used by operators with 50+ years of combined experience.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: ClipboardCheck, title: "Evaluate Any Deal in 48 Hours", desc: "The Larry Larsen Method — a 37-point due diligence system with GO/NO-GO gates. Cross-reference water bills to revenue. Spot inflated numbers before you waste a dime.", color: TEAL },
              { icon: Scale, title: "Never Get Killed on a Lease", desc: "50 lease traps that have cost operators millions. Assignment clauses, CAM charges, demolition traps, rent escalation math. Each one with a negotiation script.", color: GOLD },
              { icon: TrendingUp, title: "Run at 35%+ EBITDA Margins", desc: "Daily/weekly/monthly operational systems, utility cost control strategies, maintenance discipline that extends machine life 40%, and KPI tracking that shows exactly where money leaks.", color: TEAL },
            ].map((item, i) => (
              <Card key={i} className="bg-card border shadow-sm">
                <CardContent className="p-6">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center mb-4" style={{ background: NAVY }}>
                    <item.icon className="w-6 h-6" style={{ color: item.color }} />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
            <GraduationCap className="w-3 h-3 mr-1.5" />
            Full Curriculum
          </Badge>
          <h2 className="text-3xl font-bold text-foreground mb-3" data-testid="heading-curriculum">20 Chapters. 4 Parts. Zero Fluff.</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Every chapter includes real content from The Laundromat Doctrine, interactive tools, knowledge checks, and downloadable templates you can use immediately.</p>
        </div>

        <div className="space-y-4">
          {CURRICULUM.map((part) => (
            <div key={part.id} className="border rounded-xl overflow-hidden bg-card shadow-sm">
              <button
                onClick={() => setExpandedPart(expandedPart === part.id ? null : part.id)}
                className="w-full flex items-center justify-between gap-4 p-5 md:p-6 text-left hover-elevate"
                data-testid={`button-expand-${part.id}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-11 w-11 rounded-xl flex items-center justify-center text-base font-black text-white shrink-0" style={{ background: NAVY }}>
                    {part.number}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <h3 className="text-base md:text-lg font-bold text-foreground">Part {part.number}: {part.title}</h3>
                      {part.id === "part-1" && (
                        <Badge variant="secondary" className="bg-green-500/90 text-white border-0 text-xs">Free Preview</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1">{part.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-muted-foreground hidden sm:block">{part.chapters.length} chapters</span>
                  {expandedPart === part.id ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
                </div>
              </button>

              {expandedPart === part.id && (
                <div className="border-t">
                  {part.chapters.map((ch, idx) => {
                    const isComplete = completedChapters.has(ch.id);
                    const canAccess = ch.isFree || isEnrolled;

                    return (
                      <Link key={ch.id} href={canAccess ? `/doctrine/${ch.id}` : "#"}>
                        <div className={`flex items-center gap-4 p-4 md:p-5 ${idx < part.chapters.length - 1 ? "border-b" : ""} ${canAccess ? "hover-elevate cursor-pointer" : "opacity-70"}`}
                          data-testid={`chapter-row-${ch.id}`}
                        >
                          <div className="shrink-0">
                            {isComplete ? (
                              <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                                <CheckCircle className="w-5 h-5 text-green-500" />
                              </div>
                            ) : canAccess ? (
                              <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ background: `${GOLD}15` }}>
                                <ch.icon className="w-5 h-5" style={{ color: GOLD }} />
                              </div>
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                                <Lock className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-mono text-muted-foreground">Ch {ch.number}</span>
                              <h4 className="font-semibold text-foreground text-sm md:text-base truncate">{ch.title}</h4>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{ch.subtitle}</p>
                            {ch.tools && ch.tools.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {ch.tools.map(t => (
                                  <Badge key={t} variant="secondary" className="text-xs bg-muted">
                                    <Wrench className="w-2.5 h-2.5 mr-0.5" />
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {ch.estimatedMinutes} min
                            </div>
                            {canAccess ? (
                              <ArrowRight className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <Badge variant="outline" className="text-xs border-[#C8A661]/30 text-[#C8A661]">
                                <Lock className="w-2.5 h-2.5 mr-1" />
                                Pro
                              </Badge>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          <div className="border rounded-xl overflow-hidden bg-card shadow-sm">
            <button
              onClick={() => setExpandedPart(expandedPart === "bonus" ? null : "bonus")}
              className="w-full flex items-center justify-between gap-4 p-5 md:p-6 text-left hover-elevate"
              data-testid="button-expand-bonus"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${GOLD}20` }}>
                  <Sparkles className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <h3 className="text-base md:text-lg font-bold text-foreground">Bonus: Future-Proofing Your Business</h3>
                    <Badge className="bg-[#C8A661] text-[#0A1628] border-0 text-xs">New</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">AI, sustainability, and hybrid business models for the next generation</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-muted-foreground hidden sm:block">3 chapters</span>
                {expandedPart === "bonus" ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </div>
            </button>

            {expandedPart === "bonus" && (
              <div className="border-t">
                {BONUS_CHAPTERS.map((ch, idx) => (
                  <Link key={ch.id} href={isEnrolled ? `/doctrine/${ch.id}` : "#"}>
                    <div className={`flex items-center gap-4 p-4 md:p-5 ${idx < BONUS_CHAPTERS.length - 1 ? "border-b" : ""} ${isEnrolled ? "hover-elevate cursor-pointer" : "opacity-70"}`}
                      data-testid={`chapter-row-${ch.id}`}
                    >
                      <div className="shrink-0">
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                          {isEnrolled ? <ch.icon className="w-5 h-5" style={{ color: GOLD }} /> : <Lock className="w-4 h-4 text-muted-foreground" />}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono text-muted-foreground">Ch {ch.number}</span>
                          <h4 className="font-semibold text-foreground truncate">{ch.title}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{ch.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {ch.estimatedMinutes} min
                        </div>
                        {!isEnrolled && (
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30 text-[#C8A661]">
                            <Lock className="w-2.5 h-2.5 mr-1" />
                            Pro
                          </Badge>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-muted/30 border-y">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-[#2BB5B2]/20 text-[#2BB5B2] border-[#2BB5B2]/30">
              <Zap className="w-3 h-3 mr-1.5" />
              Interactive Tools
            </Badge>
            <h2 className="text-3xl font-bold text-foreground mb-3" data-testid="heading-tools">Not Just Reading. Doing.</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Every major framework from the Doctrine is built into an interactive tool you can use on real deals, real leases, and real locations.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {INTERACTIVE_TOOLS.map((tool, i) => (
              <Card key={i} className="bg-card border shadow-sm hover-elevate">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: NAVY }}>
                      <tool.icon className="w-5 h-5" style={{ color: GOLD }} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-sm mb-1">{tool.name}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{tool.description}</p>
                      <Badge variant="secondary" className="text-xs bg-muted mt-2">
                        <FileText className="w-2.5 h-2.5 mr-0.5" />
                        {tool.chapter}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-3" data-testid="heading-instructors">Your Instructors</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Three generations of laundromat operation. 50+ years of combined experience. Real operators who've built, bought, sold, and scaled.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              name: "Nicholas Kremers",
              role: "Author & Founder of WashBizHub",
              bio: "Third-generation laundromat operator. Built WashBizHub to bring real intelligence to the industry. Knows the business from the inside — not from a textbook.",
              highlights: ["3rd generation operator", "WashBizHub founder", "74K+ community leader"],
            },
            {
              name: 'Lawrence "Laundromat Larry" Larsen',
              role: "Co-Author & Industry Veteran",
              bio: "50+ years evaluating, buying, and selling laundromats. Creator of the due diligence framework used by serious buyers nationwide. His lease red flag system has saved operators millions.",
              highlights: ["50+ years experience", "Due diligence pioneer", "Laundromat123.com founder"],
            },
          ].map((author, i) => (
            <Card key={i} className="bg-card border shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-14 w-14 rounded-full flex items-center justify-center text-xl font-black text-white" style={{ background: NAVY }}>
                    {author.name[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">{author.name}</h3>
                    <p className="text-sm text-muted-foreground">{author.role}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{author.bio}</p>
                <div className="flex flex-wrap gap-2">
                  {author.highlights.map((h) => (
                    <Badge key={h} variant="secondary" className="text-xs bg-muted">
                      <Star className="w-2.5 h-2.5 mr-1 fill-[#C8A661] text-[#C8A661]" />
                      {h}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-muted/30 border-y">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 flex-wrap mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="heading-templates">Professional Templates Included</h2>
              <p className="text-muted-foreground text-sm">Every template is sourced directly from The Laundromat Doctrine. Also available for individual purchase.</p>
            </div>
            <Link href="/templates">
              <Button variant="outline" className="gap-2" data-testid="link-view-all-templates">
                <Download className="w-4 h-4" />
                View All Templates
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: "Due Diligence Checklist", pages: "10+ pages", source: "Appendix C" },
              { name: "Lease Red Flag Checklist", pages: "12+ pages", source: "Appendix I" },
              { name: "Operations Bundle", pages: "15+ pages", source: "Ch 10 & 13" },
              { name: "Employee Handbook", pages: "20+ pages", source: "Ch 13" },
              { name: "Maintenance Log", pages: "12+ pages", source: "Ch 10" },
              { name: "Financial Plan", pages: "15+ pages", source: "Ch 9" },
              { name: "Marketing Plan", pages: "12+ pages", source: "Ch 14" },
              { name: "LOI Template", pages: "6+ pages", source: "Ch 17" },
            ].map((t, i) => (
              <div key={i} className="bg-card border rounded-lg p-4 text-center">
                <div className="h-10 w-10 rounded-lg flex items-center justify-center mx-auto mb-2" style={{ background: NAVY }}>
                  <FileText className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <div className="font-medium text-foreground text-sm mb-1">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.pages}</div>
                <Badge variant="secondary" className="text-xs bg-muted mt-2">{t.source}</Badge>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-3" data-testid="heading-pricing">Invest in Your Laundromat Future</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">One bad lease clause can cost you $50,000. One missed due diligence item can cost you the whole deal. The Doctrine pays for itself on your first transaction.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Card className="bg-card border shadow-sm relative overflow-visible">
            <div className="h-1 rounded-t-xl" style={{ background: GOLD }} />
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <Badge className="mb-3 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">Includes 1 yr of Pro · $1,490 value</Badge>
                <h3 className="text-2xl font-bold text-foreground mb-1">The Laundromat Doctrine</h3>
                <p className="text-sm text-muted-foreground">Complete Academy + 1 year of WashBizHub Pro</p>
                <div className="mt-4 flex items-baseline justify-center gap-2">
                  <span className="text-4xl font-black text-foreground">$499</span>
                  <span className="text-muted-foreground">one-time</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Buy Academy + Pro separately: $499 + $1,490 = <span className="line-through">$1,989</span>. You pay $499.
                </p>
              </div>

              <Separator className="my-6" />

              <ul className="space-y-3 mb-8">
                {[
                  "20 in-depth chapters with interactive content",
                  "6 interactive tools (checklists, scorers, analyzers)",
                  "All 13 professional downloadable templates",
                  "Knowledge checks with instant scoring",
                  "Workbook sections that save your progress",
                  "Certificate of completion",
                  "Lifetime access to all content and updates",
                ].map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                    <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: TEAL }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Button className="w-full gap-2 font-bold text-base" size="lg" style={{ background: GOLD, color: NAVY }} data-testid="button-enroll-now">
                <GraduationCap className="w-5 h-5" />
                Enroll Now
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-card border shadow-sm relative overflow-visible">
            <div className="h-1 rounded-t-xl" style={{ background: NAVY }} />
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <Badge variant="secondary" className="mb-3 bg-muted">Best Value</Badge>
                <h3 className="text-2xl font-bold text-foreground mb-1">WashBizHub Pro</h3>
                <p className="text-sm text-muted-foreground">Full Platform + Doctrine Academy</p>
                <div className="mt-4">
                  <span className="text-4xl font-black text-foreground">$149</span>
                  <span className="text-muted-foreground ml-2">/month</span>
                </div>
              </div>

              <Separator className="my-6" />

              <ul className="space-y-3 mb-8">
                {[
                  "Everything in the Doctrine Academy",
                  "Unlimited CLEANBI Explorer analyses",
                  "Unlimited Map intelligence",
                  "All premium calculators & tools",
                  "My Laundromat owner dashboard",
                  "Service Guy AI diagnostics",
                  "Priority support",
                ].map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                    <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: GOLD }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link href="/pricing">
                <Button className="w-full gap-2 font-bold text-base" size="lg" variant="outline" data-testid="button-view-plans">
                  <Crown className="w-5 h-5" />
                  View Plans
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Part I (4 chapters) available as a free preview. Start learning before you commit.
        </p>
      </section>

      <section className="border-t">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <blockquote className="text-xl md:text-2xl font-medium text-foreground italic mb-4 leading-relaxed">
            "Apply this, wash away the BS, build wealth."
          </blockquote>
          <p className="text-muted-foreground mb-8">— The Laundromat Doctrine</p>
          <Button size="lg" className="gap-2 text-base font-bold" style={{ background: GOLD, color: NAVY }} onClick={() => setLocation("/doctrine/ch-1")} data-testid="button-start-journey">
            <BookOpen className="w-5 h-5" />
            Start Your Journey
          </Button>
        </div>
      </section>

      <EcosystemCTA context="academy" title="Put Knowledge Into Action" subtitle="Score locations, source equipment, run diagnostics, browse listings — apply what you've learned." />
    </div>
  );
}
