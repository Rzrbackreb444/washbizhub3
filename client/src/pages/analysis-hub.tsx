import { useState } from "react";
import { Link, useLocation } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import {
  MapPin,
  Users,
  Building2,
  DollarSign,
  TrendingUp,
  FileText,
  ArrowRight,
  Star,
  CheckCircle2,
  Sparkles,
  Target,
  BarChart3,
  Eye,
  Crown,
  Zap,
  Calculator,
  Brain
} from "lucide-react";

interface AnalysisType {
  id: string;
  title: string;
  description: string;
  icon: any;
  iconBg: string;
  iconColor: string;
  href: string;
  price: string;
  features: string[];
  popular?: boolean;
  sampleAvailable: boolean;
}

const analysisTypes: AnalysisType[] = [
  {
    id: "location",
    title: "Location Analysis",
    description: "CLEANBI-powered 8-category scoring for any address. Know if a location is A, B, or C grade before you invest.",
    icon: MapPin,
    iconBg: "bg-blue-100 dark:bg-blue-900/30",
    iconColor: "text-blue-600 dark:text-blue-400",
    href: "/location-reports",
    price: "From $49",
    features: [
      "17-Factor CLEANBI Score",
      "A/B/C Grade Assessment",
      "Traffic & Visibility Analysis",
      "AI Recommendations"
    ],
    popular: true,
    sampleAvailable: true
  },
  {
    id: "demographics",
    title: "Demographics Report",
    description: "Deep dive into population, income, renter rates, and household data within your target radius.",
    icon: Users,
    iconBg: "bg-green-100 dark:bg-green-900/30",
    iconColor: "text-green-600 dark:text-green-400",
    href: "/demographic-clusterer",
    price: "Included with Pro",
    features: [
      "Population Density",
      "Median Household Income",
      "Renter vs Owner Rates",
      "Age & Family Demographics"
    ],
    sampleAvailable: true
  },
  {
    id: "competition",
    title: "Competition Analysis",
    description: "Find all laundromats within your radius. See their sizes, hours, and how saturated the market is.",
    icon: Building2,
    iconBg: "bg-[#C8A661]/10 dark:bg-[#C8A661]/10",
    iconColor: "text-[#C8A661] dark:text-[#C8A661]",
    href: "/hood",
    price: "Included with Pro",
    features: [
      "Competitor Locations Map",
      "Market Saturation Score",
      "Service Comparison",
      "Gap Analysis"
    ],
    sampleAvailable: true
  },
  {
    id: "valuation",
    title: "Business Valuation",
    description: "Get a data-driven estimate of what a laundromat is worth based on income, expenses, and market factors.",
    icon: DollarSign,
    iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    href: "/calculators-suite",
    price: "Free to Try",
    features: [
      "Income Multiplier Method",
      "Cash Flow Analysis",
      "Market Comparables",
      "Upside Potential"
    ],
    sampleAvailable: true
  },
  {
    id: "roi",
    title: "ROI Projections",
    description: "Model different scenarios for revenue, expenses, and returns. See your potential profits before buying.",
    icon: TrendingUp,
    iconBg: "bg-purple-100 dark:bg-purple-900/30",
    iconColor: "text-purple-600 dark:text-purple-400",
    href: "/calculators-suite",
    price: "Free to Try",
    features: [
      "Revenue Modeling",
      "Expense Breakdown",
      "Cash-on-Cash Return",
      "Break-Even Analysis"
    ],
    sampleAvailable: true
  },
  {
    id: "full-report",
    title: "Full Professional Report",
    description: "Comprehensive PDF report combining location, demographics, competition, and valuation in one document.",
    icon: FileText,
    iconBg: "bg-[#C8A661]/10 dark:bg-[#C8A661]/10",
    iconColor: "text-[#C8A661] dark:text-[#C8A661]",
    href: "/cleanbi-reports",
    price: "From $99",
    features: [
      "Complete CLEANBI Analysis",
      "Professional PDF Export",
      "AI Executive Summary",
      "Lender-Ready Format"
    ],
    sampleAvailable: true
  }
];

const benefits = [
  { icon: Zap, text: "Instant results - no waiting days" },
  { icon: Brain, text: "AI-powered insights, not just data" },
  { icon: Target, text: "Designed specifically for laundromats" },
  { icon: Crown, text: "Used by top buyers and brokers" }
];

export default function AnalysisHub() {
  const [, navigate] = useLocation();
  const { user } = useAuth();

  return (
    <>
      <SEO
        title="Laundromat Business Intelligence Platform"
        description="All-in-one laundromat business intelligence: CLEANBI scoring, demographics, competition mapping, valuation tools, and ROI calculators for smart decisions."
        canonicalUrl="/analysis-hub"
      />

      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4">
              <Sparkles className="w-3 h-3 mr-1" />
              Laundromat Business Intelligence
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Laundromat Business Intelligence Platform
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Data-driven tools for buying, operating, and growing laundromats. CLEANBI scoring, demographics, competition mapping, valuation, and ROI analysis — all in one platform.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                <benefit.icon className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{benefit.text}</span>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
            {analysisTypes.map((analysis) => (
              <Card 
                key={analysis.id} 
                className={`relative hover-elevate cursor-pointer transition-all ${
                  analysis.popular ? 'ring-2 ring-primary' : ''
                }`}
                onClick={() => navigate(analysis.href)}
                data-testid={`card-analysis-${analysis.id}`}
              >
                {analysis.popular && (
                  <Badge className="absolute -top-2 right-4 bg-primary text-primary-foreground">
                    <Star className="w-3 h-3 mr-1" />
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${analysis.iconBg}`}>
                      <analysis.icon className={`w-5 h-5 ${analysis.iconColor}`} />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-1">{analysis.title}</CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {analysis.price}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {analysis.description}
                  </p>
                  <div className="space-y-1.5">
                    {analysis.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t flex items-center justify-between">
                    {analysis.sampleAvailable && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        View sample
                      </span>
                    )}
                    <Button size="sm" variant="ghost" className="ml-auto gap-1">
                      Get Started
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="py-6">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-xl font-semibold mb-2">
                    Not Sure What You Need?
                  </h2>
                  <p className="text-muted-foreground">
                    Tell us about your situation and we'll recommend the right analysis. 
                    Our team can also help with personalized guidance.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => navigate("/help")}
                    data-testid="button-get-guidance"
                  >
                    Get Guidance
                  </Button>
                  <Button 
                    onClick={() => navigate("/cleanbi-explorer")}
                    data-testid="button-try-free"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Try Free Analysis
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="mt-10 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Already a member? Your reports are saved in your dashboard.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/pricing">
                <Button variant="link" className="gap-1">
                  <Crown className="w-4 h-4" />
                  View Pro Membership
                </Button>
              </Link>
              <Link href="/user-dashboard">
                <Button variant="link" className="gap-1">
                  <BarChart3 className="w-4 h-4" />
                  My Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
