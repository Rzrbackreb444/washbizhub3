import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useSubscription } from "@/hooks/useSubscription";
import {
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Briefcase, FileText, Download, Lock, Crown,
  CheckCircle, MapPin, DollarSign, TrendingUp,
  ArrowRight, ArrowLeft, Sparkles, Loader2, Mail,
  Building2, Target, BarChart3, Users, Megaphone,
  ShieldCheck, Printer, ChevronDown, ChevronRight, Star
} from "lucide-react";

const schema = z.object({
  storeName: z.string().min(2, "Store name is required"),
  location: z.string().min(2, "City, state required"),
  storeType: z.string().min(1, "Select store type"),
  machineCount: z.number().min(10).max(300),
  projectedRevenue: z.number().min(50000).max(3000000),
  purchasePrice: z.number().min(0).max(10000000),
  downPayment: z.number().min(0).max(5000000),
  targetMarket: z.string().optional(),
  missionStatement: z.string().optional(),
  email: z.string().email("Valid email required"),
});

type FormData = z.infer<typeof schema>;

interface PlanSection {
  id: string;
  title: string;
  isPremium: boolean;
  content: string;
}

const SECTION_ICONS: Record<string, typeof Briefcase> = {
  "executive-summary": Briefcase,
  "market-analysis": Target,
  "financial-projections": BarChart3,
  "operations-plan": Building2,
  "competitive-analysis": TrendingUp,
  "marketing-strategy": Megaphone,
  "sba-loan-package-summary": ShieldCheck,
};

const SECTION_COLORS: Record<string, string> = {
  "executive-summary": "#3B82F6",
  "market-analysis": "#10B981",
  "financial-projections": "#8B5CF6",
  "operations-plan": "#F59E0B",
  "competitive-analysis": "#EF4444",
  "marketing-strategy": "#EC4899",
  "sba-loan-package-summary": "#14B8A6",
};

function SectionCard({ section, isPurchased, idx }: { section: PlanSection; isPurchased: boolean; idx: number }) {
  const [open, setOpen] = useState(idx < 2);
  const Icon = SECTION_ICONS[section.id] || FileText;
  const color = SECTION_COLORS[section.id] || "#C8A661";
  const locked = section.isPremium && !isPurchased;

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden bg-[#0d1b35]">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-4 p-5 text-left hover:bg-white/5 transition-colors"
        data-testid={`button-section-${section.id}`}
      >
        <div className="p-2.5 rounded-lg flex-shrink-0" style={{ backgroundColor: color + "22" }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-white">{section.title}</span>
            {section.isPremium && !isPurchased && (
              <span className="flex items-center gap-1 bg-[#C8A661]/10 border border-[#C8A661]/30 text-[#C8A661] text-xs px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" /> Premium
              </span>
            )}
            {!section.isPremium && (
              <span className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs px-2 py-0.5 rounded-full">
                <CheckCircle className="w-3 h-3" /> Preview
              </span>
            )}
          </div>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-white/40 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-white/40 flex-shrink-0" />}
      </button>

      {open && (
        <div className="border-t border-white/10">
          {locked ? (
            <div className="p-8 text-center">
              <div className="p-4 rounded-full bg-[#C8A661]/10 w-fit mx-auto mb-4">
                <Lock className="w-8 h-8 text-[#C8A661]" />
              </div>
              <h4 className="text-white font-bold text-lg mb-2">Purchase Required</h4>
              <p className="text-white/50 text-sm mb-6 max-w-sm mx-auto">
                This section is included in your full business plan purchase for $99. Includes all 7 sections plus PDF export.
              </p>
              <Link href="/pricing">
                <Button className="bg-[#C8A661] text-[#09152B] font-bold hover:bg-[#C8A661]/90 gap-2">
                  <Crown className="w-4 h-4" />
                  Purchase Full Plan — $99
                </Button>
              </Link>
            </div>
          ) : (
            <div
              className="p-6 text-white/80 text-sm leading-relaxed prose prose-invert max-w-none
                prose-table:border-collapse prose-th:border prose-th:border-white/20 prose-th:bg-white/5 prose-th:p-3 prose-th:text-left prose-th:text-white
                prose-td:border prose-td:border-white/10 prose-td:p-3 prose-td:text-white/70
                prose-strong:text-white prose-h4:text-white prose-ul:text-white/70 prose-li:text-white/70"
              dangerouslySetInnerHTML={{ __html: section.content }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function BusinessPlanGenerator() {
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSections, setGeneratedSections] = useState<PlanSection[] | null>(null);
  const [planMeta, setPlanMeta] = useState<{ estimatedValue: number; annualEBITDA: number } | null>(null);
  const isPurchased = isPro;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      storeName: "", location: "", storeType: "", machineCount: 50,
      projectedRevenue: 240000, purchasePrice: 400000, downPayment: 100000,
      targetMarket: "", missionStatement: "", email: "",
    },
  });

  const handleGenerate = async (data: FormData) => {
    setIsGenerating(true);
    try {
      const result = await apiRequest("POST", "/api/vault/business-plan/generate", data);
      const json = await result.json();
      if (!json.success) throw new Error(json.error || "Generation failed");
      setGeneratedSections(json.sections);
      setPlanMeta(json.meta);
      setStep(3);
      toast({ title: "Business Plan Generated!", description: "Your customized plan is ready below." });
    } catch (err: any) {
      toast({ title: "Generation Failed", description: err.message || "Please try again.", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => window.print();

  const stepData = form.getValues();

  return (
    <>
      <Helmet>
        <title>AI Laundromat Business Plan Generator — SBA-Ready — WashBizHub Template Vault</title>
        <meta name="description" content="Generate a professional, SBA-ready laundromat business plan with AI. Includes market analysis, 5-year financial projections, competitive analysis, and loan package. $99 one-time." />
      </Helmet>

      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0f1f3d 100%)" }}>

        {/* Header */}
        <div className="border-b border-white/10" style={{ background: "linear-gradient(135deg, #09152B 0%, #1a2a50 100%)" }}>
          <div className="container mx-auto px-4 py-8">
            <Link href="/template-vault">
              <Button variant="ghost" size="sm" className="mb-5 gap-2 text-white/60 hover:text-white">
                <ArrowLeft className="w-4 h-4" />
                Back to Template Vault
              </Button>
            </Link>

            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex items-start gap-5">
                <div className="p-4 rounded-xl bg-blue-500/20 flex-shrink-0">
                  <Briefcase className="w-8 h-8 text-blue-400" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h1 className="text-3xl font-black text-white" data-testid="text-page-title">
                      AI Business Plan Generator
                    </h1>
                    <Badge className="bg-blue-500 text-white gap-1 border-0">
                      <Sparkles className="w-3 h-3" /> AI-Powered
                    </Badge>
                    <Badge className="bg-[#C8A661] text-[#09152B] font-bold border-0">BESTSELLER</Badge>
                  </div>
                  <p className="text-white/60 max-w-xl">
                    Generate a comprehensive, SBA-ready laundromat business plan tailored to your specific location,
                    machine count, and financial profile. Used by hundreds of buyers to secure financing.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-white/40">
                    <span className="flex items-center gap-1.5"><FileText className="w-4 h-4" /> 30+ pages</span>
                    <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> SBA 7(a) ready</span>
                    <span className="flex items-center gap-1.5"><Star className="w-4 h-4 text-[#C8A661]" /> 2,847 generated</span>
                  </div>
                </div>
              </div>

              <div className="flex-shrink-0 text-center bg-white/5 border border-white/10 rounded-xl p-6">
                <div className="text-white/50 text-sm line-through mb-0.5">$199</div>
                <div className="text-4xl font-black text-white mb-1">$99</div>
                <div className="text-white/50 text-sm mb-4">one-time purchase</div>
                <Link href="/pricing">
                  <Button size="sm" className="w-full bg-[#C8A661] text-[#09152B] font-bold hover:bg-[#C8A661]/90 mb-2">
                    Purchase Full Plan
                  </Button>
                </Link>
                <p className="text-white/30 text-xs">Or generate a free preview below</p>
              </div>
            </div>

            {/* Step indicators */}
            <div className="flex items-center gap-3 mt-8">
              {[{ n: 1, label: "Business Info" }, { n: 2, label: "Financials" }, { n: 3, label: "Your Plan" }].map((s, i) => (
                <div key={s.n} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    step >= s.n ? "bg-blue-500 text-white" : "bg-white/10 text-white/40"
                  }`}>
                    {step > s.n ? <CheckCircle className="w-4 h-4" /> : s.n}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block ${step >= s.n ? "text-white" : "text-white/40"}`}>{s.label}</span>
                  {i < 2 && <div className="w-8 h-px bg-white/20 ml-2" />}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-10">
          <div className="max-w-3xl mx-auto">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleGenerate)}>

                {/* STEP 1 */}
                {step === 1 && (
                  <div className="space-y-6">
                    <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-6 md:p-8">
                      <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-blue-400" />
                        Business Information
                      </h2>
                      <p className="text-white/50 text-sm mb-6">Tell us about your laundromat</p>

                      <div className="space-y-5">
                        <FormField control={form.control} name="storeName" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Store Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., Sunshine Laundry Center" data-testid="input-store-name"
                                className="bg-white/5 border-white/20 text-white placeholder:text-white/30 focus:border-blue-500/50" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="location" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Location</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input {...field} placeholder="e.g., Austin, TX" className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30 focus:border-blue-500/50" data-testid="input-location" />
                              </div>
                            </FormControl>
                            <FormDescription className="text-white/40">City and state — used for market analysis</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="storeType" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Store Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-store-type">
                                  <SelectValue placeholder="Select store type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="coin-operated">Coin-Operated Laundromat</SelectItem>
                                <SelectItem value="card-operated">Card-Operated Laundromat</SelectItem>
                                <SelectItem value="hybrid">Hybrid (Coin + Card)</SelectItem>
                                <SelectItem value="attended-full-service">Attended Full-Service</SelectItem>
                                <SelectItem value="wdf-focused">WDF-Focused (Wash Dry Fold)</SelectItem>
                                <SelectItem value="combo-laundromat-dryclean">Combo Laundromat + Dry Clean</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="targetMarket" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Target Market (optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., College students, apartment renters, working families"
                                className="bg-white/5 border-white/20 text-white placeholder:text-white/30" />
                            </FormControl>
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="email" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Email Address</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input {...field} type="email" placeholder="your@email.com" className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30" data-testid="input-email" />
                              </div>
                            </FormControl>
                            <FormDescription className="text-white/40">We'll send your plan to this address</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button type="button" onClick={() => {
                        form.trigger(["storeName", "location", "storeType", "email"]).then(ok => {
                          if (ok) setStep(2);
                        });
                      }} className="bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 px-8" data-testid="button-next-step">
                        Continue to Financials
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                  <div className="space-y-6">
                    <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-6 md:p-8">
                      <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-blue-400" />
                        Financial Details
                      </h2>
                      <p className="text-white/50 text-sm mb-6">Configure your financial projections</p>

                      <div className="space-y-8">
                        <FormField control={form.control} name="machineCount" render={({ field }) => (
                          <FormItem>
                            <div className="flex justify-between items-center mb-2">
                              <FormLabel className="text-white/80">Total Machines (Washers + Dryers)</FormLabel>
                              <span className="text-blue-400 font-bold text-lg">{field.value}</span>
                            </div>
                            <FormControl>
                              <Slider min={10} max={300} step={5} value={[field.value]}
                                onValueChange={v => field.onChange(v[0])} data-testid="slider-machines"
                                className="[&_.relative]:bg-white/10 [&_[role=slider]]:bg-blue-500 [&_[role=slider]]:border-blue-600" />
                            </FormControl>
                            <div className="flex justify-between text-xs text-white/30 mt-1">
                              <span>10 (small)</span><span>150 (large)</span><span>300 (mega)</span>
                            </div>
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="projectedRevenue" render={({ field }) => (
                          <FormItem>
                            <div className="flex justify-between items-center mb-2">
                              <FormLabel className="text-white/80">Projected Annual Revenue</FormLabel>
                              <span className="text-blue-400 font-bold text-lg">${field.value.toLocaleString()}</span>
                            </div>
                            <FormControl>
                              <Slider min={50000} max={3000000} step={10000} value={[field.value]}
                                onValueChange={v => field.onChange(v[0])} data-testid="slider-revenue"
                                className="[&_.relative]:bg-white/10 [&_[role=slider]]:bg-blue-500" />
                            </FormControl>
                            <div className="flex justify-between text-xs text-white/30 mt-1">
                              <span>$50K</span><span>$500K</span><span>$3M+</span>
                            </div>
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="purchasePrice" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Acquisition Price (or Build Cost)</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))}
                                  placeholder="400000" className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30" />
                              </div>
                            </FormControl>
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="downPayment" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Down Payment Amount</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))}
                                  placeholder="100000" className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30" />
                              </div>
                            </FormControl>
                            <FormDescription className="text-white/40">Typically 10–25% for SBA 7(a)</FormDescription>
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="missionStatement" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white/80">Mission / Vision (optional)</FormLabel>
                            <FormControl>
                              <Textarea {...field} placeholder="What's your vision for this business?"
                                className="bg-white/5 border-white/20 text-white placeholder:text-white/30 min-h-[80px]" data-testid="textarea-mission" />
                            </FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <Button type="button" variant="outline" onClick={() => setStep(1)}
                        className="gap-2 border-white/20 text-white hover:bg-white/10">
                        <ArrowLeft className="w-4 h-4" /> Back
                      </Button>
                      <Button type="submit" disabled={isGenerating}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 px-8" data-testid="button-generate">
                        {isGenerating ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Generating Plan...</>
                        ) : (
                          <><Sparkles className="w-4 h-4" /> Generate My Business Plan</>
                        )}
                      </Button>
                    </div>

                    {isGenerating && (
                      <div className="rounded-xl bg-blue-500/10 border border-blue-500/20 p-6 text-center">
                        <Loader2 className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-3" />
                        <p className="text-white font-semibold mb-1">Generating your business plan...</p>
                        <p className="text-white/50 text-sm">AI is analyzing your location, market data, and financials. This takes 15–30 seconds.</p>
                        <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-white/40">
                          <span>Analyzing {stepData.location} market...</span>
                          <span>Running 5-year projections...</span>
                          <span>Building SBA package...</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </form>
            </Form>

            {/* STEP 3: Generated Plan */}
            {step === 3 && generatedSections && (
              <div className="space-y-6">
                {/* Plan Header */}
                <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                        <span className="text-emerald-400 font-semibold text-sm">Business Plan Generated</span>
                      </div>
                      <h2 className="text-2xl font-black text-white mb-1">{stepData.storeName}</h2>
                      <p className="text-white/50">{stepData.location} · {stepData.machineCount} machines · ${stepData.projectedRevenue.toLocaleString()}/yr projected</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={handlePrint} variant="outline"
                        className="gap-2 border-white/20 text-white hover:bg-white/10" data-testid="button-print">
                        <Printer className="w-4 h-4" /> Print / Save PDF
                      </Button>
                      <Button size="sm" onClick={() => { setStep(1); setGeneratedSections(null); }}
                        variant="outline" className="gap-2 border-white/20 text-white hover:bg-white/10">
                        <ArrowLeft className="w-4 h-4" /> Start Over
                      </Button>
                    </div>
                  </div>

                  {planMeta && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/10">
                      <div>
                        <div className="text-white/40 text-xs mb-0.5">Est. Business Value</div>
                        <div className="text-white font-bold">${planMeta.estimatedValue.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-white/40 text-xs mb-0.5">Projected EBITDA</div>
                        <div className="text-white font-bold">${planMeta.annualEBITDA.toLocaleString()}/yr</div>
                      </div>
                      <div>
                        <div className="text-white/40 text-xs mb-0.5">EBITDA Margin</div>
                        <div className="text-white font-bold">~32%</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sections */}
                {generatedSections.map((s, i) => (
                  <SectionCard key={s.id} section={s} isPurchased={isPurchased} idx={i} />
                ))}

                {/* Purchase CTA */}
                {!isPurchased && (
                  <div className="rounded-xl border border-[#C8A661]/30 overflow-hidden">
                    <div className="p-8 text-center" style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" }}>
                      <Crown className="w-10 h-10 text-[#C8A661] mx-auto mb-4" />
                      <h3 className="text-2xl font-black text-white mb-2">Unlock Your Complete Business Plan</h3>
                      <p className="text-white/60 mb-6 max-w-md mx-auto">
                        Purchase the full plan to access all 7 sections including Financial Projections, Competitive Analysis,
                        Operations Plan, Marketing Strategy, and SBA Loan Package. Includes PDF export.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 mb-6 text-sm text-white/50">
                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> All 7 sections</span>
                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Print-ready PDF</span>
                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> SBA-ready format</span>
                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Lifetime access</span>
                      </div>
                      <Link href="/pricing">
                        <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-lg px-10 hover:bg-[#C8A661]/90 gap-2">
                          Purchase Full Plan — $99
                          <ArrowRight className="w-5 h-5" />
                        </Button>
                      </Link>
                      <p className="text-white/30 text-xs mt-3">30-day money-back guarantee · Instant access</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
