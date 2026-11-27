import { useState, createContext, useContext } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Play, Eye, ArrowRight, Sparkles, CheckCircle, Lock, Crown,
  Calculator, Map, Wrench, FileText, BookOpen, BarChart3
} from "lucide-react";
import { Link } from "wouter";

interface DemoContextType {
  isDemoMode: boolean;
  setDemoMode: (mode: boolean) => void;
  demoCreditsUsed: number;
  demoCreditsMax: number;
  useDemoCredit: () => boolean;
}

const DemoContext = createContext<DemoContextType>({
  isDemoMode: false,
  setDemoMode: () => {},
  demoCreditsUsed: 0,
  demoCreditsMax: 3,
  useDemoCredit: () => false
});

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setDemoMode] = useState(false);
  const [demoCreditsUsed, setDemoCreditsUsed] = useState(0);
  const demoCreditsMax = 3;

  const useDemoCredit = () => {
    if (demoCreditsUsed < demoCreditsMax) {
      setDemoCreditsUsed(prev => prev + 1);
      return true;
    }
    return false;
  };

  return (
    <DemoContext.Provider value={{ isDemoMode, setDemoMode, demoCreditsUsed, demoCreditsMax, useDemoCredit }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemoMode() {
  return useContext(DemoContext);
}

export function DemoBanner() {
  const { isDemoMode, demoCreditsUsed, demoCreditsMax } = useDemoMode();
  
  if (!isDemoMode) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-[#C8A661] text-[#0A1628] py-2 px-4 text-center" data-testid="banner-demo">
      <div className="flex items-center justify-center gap-4 text-sm font-medium">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4" />
          <span>Demo Mode Active</span>
        </div>
        <Badge variant="secondary" className="bg-[#0A1628]/20">
          {demoCreditsMax - demoCreditsUsed} free analyses remaining
        </Badge>
        <Link href="/pricing">
          <Button size="sm" variant="secondary" className="gap-1 bg-[#0A1628] text-white">
            Upgrade to Pro <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

interface DemoFeature {
  id: string;
  name: string;
  description: string;
  icon: typeof Calculator;
  color: string;
  demoLink: string;
  features: string[];
  demoType: "interactive" | "preview" | "sample";
  popular?: boolean;
}

const DEMO_FEATURES: DemoFeature[] = [
  {
    id: "cleanbi",
    name: "CLEANBI Location Analysis",
    description: "Enter any address and get instant A/B/C grade with competitor mapping, demographics, and revenue projections.",
    icon: Map,
    color: "bg-[#C8A661]",
    demoLink: "/cleanbi-explorer",
    features: ["8-category scoring system powered by 30+ data points", "Competitor radius", "Demographics", "Revenue estimate"],
    demoType: "interactive",
    popular: true
  },
  {
    id: "calculators",
    name: "Financial Calculator Suite",
    description: "80+ calculators for ROI, valuation, break-even, equipment mix, and financing scenarios.",
    icon: Calculator,
    color: "bg-blue-600",
    demoLink: "/calculators",
    features: ["ROI calculator", "Valuation tool", "Break-even", "Equipment optimizer"],
    demoType: "interactive"
  },
  {
    id: "service-guy",
    name: "Service Guy AI Diagnostics",
    description: "AI-powered equipment troubleshooting with photo diagnosis, parts lookup, and repair guides.",
    icon: Wrench,
    color: "bg-[#C8A661]",
    demoLink: "/service-guy-ai",
    features: ["Photo diagnosis", "Error codes", "Parts finder", "Repair guides"],
    demoType: "interactive"
  },
  {
    id: "funding",
    name: "Funding Tools Suite",
    description: "SBA loan readiness, document checklist, funding timeline, and lender matching.",
    icon: FileText,
    color: "bg-green-600",
    demoLink: "/funding",
    features: ["SBA readiness", "Document prep", "Timeline guide", "Lender match"],
    demoType: "interactive"
  },
  {
    id: "design-studio",
    name: "2D/3D Design Studio",
    description: "Drag-and-drop floor planning with real equipment dimensions and 3D visualization.",
    icon: BarChart3,
    color: "bg-purple-600",
    demoLink: "/design-studio",
    features: ["Drag & drop", "Real dimensions", "3D preview", "Export CAD"],
    demoType: "interactive"
  },
  {
    id: "templates",
    name: "Template Vault",
    description: "Business plans, checklists, financial models, and due diligence templates.",
    icon: BookOpen,
    color: "bg-pink-600",
    demoLink: "/templates",
    features: ["Business plans", "Checklists", "Financials", "Due diligence"],
    demoType: "preview"
  }
];

export function DemoGallerySection() {
  return (
    <section className="py-20 bg-muted/30" data-testid="section-demo-gallery">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-14">
          <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
            <Play className="w-3 h-3 mr-1.5" />
            Try Before You Buy
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3" data-testid="text-demo-title">
            Interactive Demos - No Signup Required
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Experience the full power of WashBizHub with live, interactive demos. See exactly what you get before committing.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DEMO_FEATURES.map((feature) => (
            <Card 
              key={feature.id} 
              className="group border"
              data-testid={`card-demo-${feature.id}`}
            >
              <div className={`h-1.5 ${feature.color}`} />
              <CardContent className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`p-3 rounded-xl ${feature.color}/10`}>
                    <feature.icon className={`w-6 h-6 ${feature.color.replace('bg-', 'text-')}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg">{feature.name}</h3>
                      {feature.popular && (
                        <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">Popular</Badge>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {feature.demoType === "interactive" ? "Interactive Demo" : "Preview Available"}
                    </Badge>
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground mb-4">{feature.description}</p>
                
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {feature.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-sm">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>

                <Link href={feature.demoLink}>
                  <Button className="w-full gap-2 bg-[#C8A661] text-[#0A1628]" data-testid={`button-try-${feature.id}`}>
                    <Play className="w-4 h-4" />
                    Try Demo Free
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link href="/products">
            <Button variant="outline" size="lg" className="gap-2" data-testid="button-view-all-products">
              View All Products <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function TryDemoCTA({ 
  productName, 
  demoLink,
  variant = "default"
}: { 
  productName: string; 
  demoLink: string;
  variant?: "default" | "compact" | "inline";
}) {
  if (variant === "compact") {
    return (
      <Link href={demoLink}>
        <Button size="sm" className="gap-1 bg-[#C8A661] text-[#0A1628]" data-testid={`button-try-demo-${productName.toLowerCase().replace(/\s/g, '-')}`}>
          <Play className="w-3 h-3" />
          Try Demo
        </Button>
      </Link>
    );
  }

  if (variant === "inline") {
    return (
      <Link href={demoLink} className="inline-flex items-center gap-1 text-[#C8A661] text-sm font-medium">
        <Play className="w-3 h-3" />
        Try {productName} Demo
        <ArrowRight className="w-3 h-3" />
      </Link>
    );
  }

  return (
    <div className="p-4 rounded-lg border bg-[#C8A661]/5 border-[#C8A661]/20" data-testid={`cta-demo-${productName.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#C8A661]/10">
            <Sparkles className="w-5 h-5 text-[#C8A661]" />
          </div>
          <div>
            <p className="font-semibold">Try {productName} Free</p>
            <p className="text-sm text-muted-foreground">30-day money-back guarantee, cancel anytime</p>
          </div>
        </div>
        <Link href={demoLink}>
          <Button className="gap-2 bg-[#C8A661] text-[#0A1628]">
            <Play className="w-4 h-4" />
            Start Demo
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function UpgradePrompt({ feature }: { feature?: string }) {
  return (
    <div className="p-6 rounded-xl border-2 border-dashed border-[#C8A661]/30 bg-[#C8A661]/5 text-center" data-testid="prompt-upgrade">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#C8A661]/10 mb-4">
        <Lock className="w-6 h-6 text-[#C8A661]" />
      </div>
      <h3 className="text-lg font-bold mb-2">
        {feature ? `Unlock ${feature}` : "Unlock Full Access"}
      </h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
        Upgrade to WashBizHub Pro for unlimited access to all tools, calculators, and features.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/pricing">
          <Button className="gap-2 bg-[#C8A661] text-[#0A1628]" data-testid="button-upgrade-now">
            <Crown className="w-4 h-4" />
            Upgrade to Pro - $149/mo
          </Button>
        </Link>
        <Link href="/products">
          <Button variant="outline" className="gap-2" data-testid="button-see-features">
            See All Features
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function SocialProofStrip() {
  return (
    <div className="py-4 bg-muted/50 border-y" data-testid="section-social-proof">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span className="text-muted-foreground">Trusted by <strong className="text-foreground">2,500+</strong> laundromat professionals</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span className="text-muted-foreground"><strong className="text-foreground">50,000+</strong> locations analyzed</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span className="text-muted-foreground">Built for the <strong className="text-foreground">WashBizHub</strong> Facebook community</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ValueProposition() {
  const benefits = [
    {
      icon: Calculator,
      title: "Save 40+ Hours/Month",
      description: "Automate due diligence, location analysis, and financial modeling"
    },
    {
      icon: BarChart3,
      title: "Make Smarter Decisions",
      description: "Data-driven insights from 50,000+ analyzed locations"
    },
    {
      icon: FileText,
      title: "Close Deals Faster",
      description: "Pre-built templates, checklists, and funding tools"
    }
  ];

  return (
    <section className="py-16 bg-[#0A1628]" data-testid="section-value-prop">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Why Professionals Choose WashBizHub Pro
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            The complete toolkit that pays for itself on your first deal
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6">
          {benefits.map((benefit, i) => (
            <div key={i} className="text-center p-6 rounded-xl bg-white/5 border border-white/10" data-testid={`value-benefit-${i}`}>
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#C8A661]/20 mb-4">
                <benefit.icon className="w-6 h-6 text-[#C8A661]" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{benefit.title}</h3>
              <p className="text-sm text-gray-400">{benefit.description}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link href="/pricing">
            <Button size="lg" className="gap-2 bg-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-get-started-value">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <p className="text-sm text-gray-500 mt-3">Free basic CLEANBI grade for any address</p>
        </div>
      </div>
    </section>
  );
}
