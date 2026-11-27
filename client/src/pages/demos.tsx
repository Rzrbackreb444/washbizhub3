import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SEO } from "@/components/SEO";
import {
  Play, ArrowRight, CheckCircle, Star, Map, Calculator, Wrench,
  FileText, BookOpen, BarChart3, Zap, Crown, Users, Building2,
  TrendingUp, Shield, Target, DollarSign, Award, ExternalLink
} from "lucide-react";

interface Demo {
  id: string;
  name: string;
  tagline: string;
  description: string;
  icon: typeof Map;
  color: string;
  demoLink: string;
  features: string[];
  category: "analysis" | "operations" | "content" | "financial";
  freeCredits?: string;
  popular?: boolean;
  video?: string;
}

const DEMOS: Demo[] = [
  {
    id: "cleanbi",
    name: "CLEANBI Location Analysis",
    tagline: "AI-Powered Location Intelligence",
    description: "Enter any US address and get an instant A/B/C grade with competitor mapping, demographics, traffic patterns, and revenue projections. The industry's most comprehensive location analysis tool.",
    icon: Map,
    color: "bg-[#C8A661]",
    demoLink: "/cleanbi-explorer",
    features: [
      "8-category weighted scoring algorithm",
      "Competitor radius mapping with drive times",
      "Demographics & household income data",
      "Street View integration",
      "PDF report export",
      "Revenue projections based on market data"
    ],
    category: "analysis",
    freeCredits: "1 Free Analysis",
    popular: true
  },
  {
    id: "calculators",
    name: "Financial Calculator Suite",
    tagline: "80+ Professional Calculators",
    description: "Complete financial toolkit for laundromat professionals. ROI calculator, valuation models, break-even analysis, equipment mix optimizer, utility cost forecaster, and financing scenarios.",
    icon: Calculator,
    color: "bg-blue-600",
    demoLink: "/calculators",
    features: [
      "ROI & cash flow calculator",
      "Multiple valuation methodologies",
      "Break-even analysis with scenarios",
      "Equipment mix optimizer",
      "Utility cost forecaster",
      "Financing scenario planner"
    ],
    category: "financial",
    freeCredits: "Preview All Calculators"
  },
  {
    id: "service-guy",
    name: "Service Guy AI",
    tagline: "Equipment Diagnostics & Repair",
    description: "AI-powered troubleshooting for laundromat equipment. Take a photo, describe the problem, and get instant diagnosis with parts recommendations and repair guides.",
    icon: Wrench,
    color: "bg-[#C8A661]",
    demoLink: "/service-guy-ai",
    features: [
      "Photo-based AI diagnosis",
      "Error code database (5000+ codes)",
      "Parts recommendations with pricing",
      "Job & invoice tracking",
      "Voice input support",
      "Multi-brand coverage (Speed Queen, Dexter, etc.)"
    ],
    category: "operations",
    freeCredits: "2 Free Diagnoses",
    popular: true
  },
  {
    id: "funding",
    name: "Funding Tools Suite",
    tagline: "SBA Loan & Financing Toolkit",
    description: "Everything you need to secure funding. SBA readiness assessment, document preparation checklist, funding timeline guide, and lender matching.",
    icon: DollarSign,
    color: "bg-green-600",
    demoLink: "/funding",
    features: [
      "SBA loan readiness scorer",
      "Document preparation checklist",
      "Funding timeline visualizer",
      "Loan calculator with DSCR analysis",
      "Pre-vetted lender matching",
      "Export & print functionality"
    ],
    category: "financial",
    freeCredits: "Full Access"
  },
  {
    id: "design-studio",
    name: "2D/3D Design Studio",
    tagline: "Professional Floor Planning",
    description: "Drag-and-drop floor planning with real equipment dimensions. Place washers, dryers, folding tables, and more. See 3D previews and generate equipment lists with pricing.",
    icon: BarChart3,
    color: "bg-purple-600",
    demoLink: "/design-studio",
    features: [
      "Drag & drop equipment placement",
      "Real manufacturer dimensions",
      "3D walkthrough preview",
      "Equipment cost totals",
      "Export floor plans (PDF/CAD)",
      "Save unlimited designs"
    ],
    category: "operations",
    freeCredits: "Try Editor Free"
  },
  {
    id: "templates",
    name: "Template Vault",
    tagline: "Professional Business Documents",
    description: "AI Business Plan Generator, Lease Red Flag Checklist (50+ alerts), Due Diligence Checklist, LOI templates, employee handbooks, and more.",
    icon: FileText,
    color: "bg-indigo-600",
    demoLink: "/templates",
    features: [
      "AI Business Plan Generator",
      "Lease Red Flags (50+ alerts)",
      "Due Diligence Checklist",
      "LOI & legal templates",
      "Employee handbook",
      "Marketing plan template"
    ],
    category: "content",
    freeCredits: "7 Free Red Flags"
  },
  {
    id: "book-studio",
    name: "Book Studio",
    tagline: "AI Publishing Suite",
    description: "Create professional books on any topic. Multi-AI writing (GPT-4, Claude, Gemini), DALL-E 3 covers, Word-like editor, KDP-ready export.",
    icon: BookOpen,
    color: "bg-pink-600",
    demoLink: "/book-studio",
    features: [
      "Multi-AI writing assistance",
      "DALL-E 3 cover generation",
      "Word-like rich text editor",
      "KDP-ready DOCX export",
      "Batch book production",
      "Template library"
    ],
    category: "content",
    freeCredits: "Try Editor Free"
  }
];

const CATEGORIES = [
  { id: "all", label: "All Demos", icon: Zap },
  { id: "analysis", label: "Analysis", icon: Target },
  { id: "financial", label: "Financial", icon: DollarSign },
  { id: "operations", label: "Operations", icon: Building2 },
  { id: "content", label: "Content", icon: FileText }
];

function DemoCard({ demo }: { demo: Demo }) {
  const IconComponent = demo.icon;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="h-full group" data-testid={`demo-card-${demo.id}`}>
        <div className={`h-1.5 ${demo.color}`} />
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className={`p-3 rounded-xl ${demo.color}/10`}>
              <IconComponent className={`w-6 h-6 ${demo.color.replace('bg-', 'text-')}`} />
            </div>
            <div className="flex gap-2">
              {demo.popular && (
                <Badge className="bg-[#C8A661] text-[#0A1628]">
                  <Star className="w-3 h-3 mr-1" /> Popular
                </Badge>
              )}
              {demo.freeCredits && (
                <Badge variant="outline" className="text-green-600 border-green-500/30">
                  {demo.freeCredits}
                </Badge>
              )}
            </div>
          </div>
          <CardTitle className="text-xl mt-3">{demo.name}</CardTitle>
          <CardDescription className="text-sm">{demo.tagline}</CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{demo.description}</p>
          
          <div className="grid grid-cols-2 gap-2">
            {demo.features.slice(0, 4).map((feature, i) => (
              <div key={i} className="flex items-start gap-1.5 text-xs">
                <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                <span className="text-muted-foreground">{feature}</span>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2 pt-2">
            <Link href={demo.demoLink} className="flex-1">
              <Button className="w-full gap-2 bg-[#C8A661] text-[#0A1628]" data-testid={`button-try-${demo.id}`}>
                <Play className="w-4 h-4" />
                Try Demo
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function DemosPage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  
  const filteredDemos = selectedCategory === "all" 
    ? DEMOS 
    : DEMOS.filter(d => d.category === selectedCategory);

  return (
    <>
      <SEO 
        title="Interactive Demos — Try WashBizHub Tools Free"
        description="Experience the full power of WashBizHub with live, interactive demos. Location analysis, calculators, equipment diagnostics, and more - no signup required."
        canonicalUrl="https://washbizhub.com/demos"
      />

      <div className="min-h-screen bg-background">
        <section className="relative py-24 bg-[#0A1628] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#0A1628]/95 to-[#0A1628]" />
          <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[800px] h-[400px]"
            style={{ background: 'radial-gradient(ellipse at center, rgba(200,166,97,0.15) 0%, transparent 70%)' }}
          />
          
          <div className="relative max-w-6xl mx-auto px-6 lg:px-8 text-center">
            <Badge variant="outline" className="mb-6 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
              <Play className="w-3 h-3 mr-1.5" />
              30-Day Money-Back Guarantee
            </Badge>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6" data-testid="demos-title">
              Try Before You Buy
            </h1>
            
            <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
              Experience the full power of WashBizHub with live, interactive demos. 
              See exactly what you get before committing.
            </p>

            <div className="flex flex-wrap justify-center gap-6 text-sm">
              <div className="flex items-center gap-2 text-gray-400">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Instant access</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Real functionality</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>No signup required</span>
              </div>
            </div>
          </div>
        </section>

        <section className="py-4 bg-muted/50 border-b sticky top-0 z-40" data-testid="section-category-filter">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
              <TabsList className="w-full justify-start gap-2 bg-transparent h-auto flex-wrap">
                {CATEGORIES.map((cat) => (
                  <TabsTrigger 
                    key={cat.id} 
                    value={cat.id}
                    className="data-[state=active]:bg-[#C8A661] data-[state=active]:text-[#0A1628] gap-1.5"
                    data-testid={`tab-${cat.id}`}
                  >
                    <cat.icon className="w-4 h-4" />
                    {cat.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDemos.map((demo) => (
                <DemoCard key={demo.id} demo={demo} />
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30" data-testid="section-why-demos">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-6">
              Why We Offer Free Demos
            </h2>
            <p className="text-muted-foreground mb-10 max-w-2xl mx-auto">
              We believe in our tools. That's why we let you try them before you buy. 
              Experience the real functionality, not just screenshots.
            </p>
            
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl bg-card border">
                <div className="p-3 rounded-full bg-[#C8A661]/10 w-fit mx-auto mb-4">
                  <Shield className="w-6 h-6 text-[#C8A661]" />
                </div>
                <h3 className="font-semibold mb-2">No Risk</h3>
                <p className="text-sm text-muted-foreground">
                  Try everything free. Upgrade only when you're convinced of the value.
                </p>
              </div>
              <div className="p-6 rounded-xl bg-card border">
                <div className="p-3 rounded-full bg-[#C8A661]/10 w-fit mx-auto mb-4">
                  <Zap className="w-6 h-6 text-[#C8A661]" />
                </div>
                <h3 className="font-semibold mb-2">Real Tools</h3>
                <p className="text-sm text-muted-foreground">
                  These aren't mockups. You're using the actual tools with real data.
                </p>
              </div>
              <div className="p-6 rounded-xl bg-card border">
                <div className="p-3 rounded-full bg-[#C8A661]/10 w-fit mx-auto mb-4">
                  <Award className="w-6 h-6 text-[#C8A661]" />
                </div>
                <h3 className="font-semibold mb-2">Confidence</h3>
                <p className="text-sm text-muted-foreground">
                  Make an informed decision. Know exactly what you're getting.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-[#0A1628]" data-testid="section-cta-demos">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Unlock Everything?
            </h2>
            <p className="text-gray-300 mb-8 max-w-xl mx-auto">
              Get unlimited access to all tools, calculators, and premium features with WashBizHub Pro.
            </p>
            
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/pricing">
                <Button size="lg" className="gap-2 bg-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-view-pricing">
                  <Crown className="w-4 h-4" />
                  View Pricing
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="lg" variant="outline" className="gap-2 border-[#C8A661]/40 text-[#C8A661]" data-testid="button-start-free">
                  Start Free
                </Button>
              </Link>
            </div>
            
            <p className="text-sm text-gray-500 mt-6">
              Free basic CLEANBI grade for any address. Unlock full reports with Pro.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
