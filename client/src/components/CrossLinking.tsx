import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ArrowRight, Map, Calculator, Wrench, FileText, DollarSign,
  BookOpen, BarChart3, Users, Target, Building2, Zap
} from "lucide-react";

interface RelatedTool {
  id: string;
  name: string;
  description: string;
  icon: typeof Map;
  link: string;
  color: string;
}

const ALL_TOOLS: Record<string, RelatedTool> = {
  cleanbi: {
    id: "cleanbi",
    name: "CLEANBI Explorer",
    description: "AI-powered location analysis with 8-category scoring powered by 30+ data points (30+ data points)",
    icon: Map,
    link: "/cleanbi-explorer",
    color: "bg-[#C8A661]"
  },
  calculators: {
    id: "calculators",
    name: "Calculator Suite",
    description: "80+ financial calculators for ROI, valuation, and more",
    icon: Calculator,
    link: "/calculators",
    color: "bg-blue-600"
  },
  funding: {
    id: "funding",
    name: "Funding Tools",
    description: "SBA readiness, document prep, and lender matching",
    icon: DollarSign,
    link: "/funding",
    color: "bg-green-600"
  },
  "service-guy": {
    id: "service-guy",
    name: "Service Guy AI",
    description: "AI equipment diagnostics and repair guides",
    icon: Wrench,
    link: "/service-guy-ai",
    color: "bg-[#C8A661]"
  },
  "design-studio": {
    id: "design-studio",
    name: "Design Studio",
    description: "2D/3D floor planning with real equipment",
    icon: BarChart3,
    link: "/design-studio",
    color: "bg-purple-600"
  },
  templates: {
    id: "templates",
    name: "Template Vault",
    description: "Business plans, checklists, and legal templates",
    icon: FileText,
    link: "/templates",
    color: "bg-indigo-600"
  },
  marketplace: {
    id: "marketplace",
    name: "Marketplace",
    description: "Browse and list laundromats for sale",
    icon: Building2,
    link: "/laundromat-listings",
    color: "bg-pink-600"
  },
  "book-studio": {
    id: "book-studio",
    name: "Book Studio",
    description: "AI-powered book publishing suite",
    icon: BookOpen,
    link: "/book-studio",
    color: "bg-rose-600"
  }
};

const TOOL_RELATIONSHIPS: Record<string, string[]> = {
  cleanbi: ["calculators", "funding", "marketplace", "templates"],
  calculators: ["cleanbi", "funding", "templates", "design-studio"],
  funding: ["cleanbi", "calculators", "templates", "marketplace"],
  "service-guy": ["design-studio", "templates", "calculators"],
  "design-studio": ["service-guy", "calculators", "cleanbi"],
  templates: ["cleanbi", "calculators", "funding", "marketplace"],
  marketplace: ["cleanbi", "funding", "calculators", "templates"],
  "book-studio": ["templates", "calculators"]
};

interface RelatedToolsProps {
  currentTool: string;
  maxItems?: number;
}

export function RelatedTools({ currentTool, maxItems = 3 }: RelatedToolsProps) {
  const relatedIds = TOOL_RELATIONSHIPS[currentTool] || [];
  const relatedTools = relatedIds
    .slice(0, maxItems)
    .map(id => ALL_TOOLS[id])
    .filter(Boolean);

  if (relatedTools.length === 0) return null;

  return (
    <section className="py-12 bg-muted/30 border-t" data-testid="section-related-tools">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">Related Tools</h3>
            <p className="text-sm text-muted-foreground">Continue your analysis with these tools</p>
          </div>
          <Link href="/demos">
            <Button variant="ghost" className="gap-1 text-[#C8A661]" data-testid="link-view-all-tools">
              View All <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
        
        <div className="grid md:grid-cols-3 gap-4">
          {relatedTools.map((tool) => (
            <Link key={tool.id} href={tool.link}>
              <Card className="h-full hover-elevate cursor-pointer group" data-testid={`related-tool-${tool.id}`}>
                <CardContent className="p-4 flex items-start gap-4">
                  <div className={`p-2.5 rounded-lg ${tool.color}/10`}>
                    <tool.icon className={`w-5 h-5 ${tool.color.replace('bg-', 'text-')}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">{tool.name}</p>
                    <p className="text-sm text-muted-foreground line-clamp-2">{tool.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground mt-1" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function QuickActions() {
  const actions = [
    { label: "Analyze a Location", link: "/cleanbi-explorer", icon: Target, primary: true },
    { label: "Browse Listings", link: "/laundromat-listings", icon: Building2 },
    { label: "Calculate ROI", link: "/calculators", icon: Calculator },
    { label: "Get Funding Help", link: "/funding", icon: DollarSign }
  ];

  return (
    <div className="flex flex-wrap gap-2" data-testid="quick-actions">
      {actions.map((action, i) => (
        <Link key={i} href={action.link}>
          <Button 
            variant={action.primary ? "default" : "outline"} 
            className={action.primary ? "bg-[#C8A661] text-[#0A1628] gap-2" : "gap-2"}
            data-testid={`quick-action-${i}`}
          >
            <action.icon className="w-4 h-4" />
            {action.label}
          </Button>
        </Link>
      ))}
    </div>
  );
}

export function ToolBreadcrumb({ 
  currentTool, 
  category 
}: { 
  currentTool: string; 
  category?: string; 
}) {
  return (
    <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4" data-testid="tool-breadcrumb" aria-label="Breadcrumb">
      <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
      <span>/</span>
      <Link href="/demos" className="hover:text-foreground transition-colors">Tools</Link>
      {category && (
        <>
          <span>/</span>
          <span className="capitalize">{category}</span>
        </>
      )}
      <span>/</span>
      <span className="text-foreground font-medium">{currentTool}</span>
    </nav>
  );
}

export function FeatureHighlight({ 
  title, 
  description, 
  features,
  ctaText,
  ctaLink
}: { 
  title: string;
  description: string;
  features: string[];
  ctaText?: string;
  ctaLink?: string;
}) {
  return (
    <div className="p-6 rounded-xl bg-gradient-to-br from-[#C8A661]/10 to-[#C8A661]/5 border border-[#C8A661]/20" data-testid="feature-highlight">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-full bg-[#C8A661]/20">
          <Zap className="w-6 h-6 text-[#C8A661]" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-2">{title}</h3>
          <p className="text-sm text-muted-foreground mb-4">{description}</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {features.map((f, i) => (
              <Badge key={i} variant="secondary" className="text-xs">{f}</Badge>
            ))}
          </div>
          {ctaLink && (
            <Link href={ctaLink}>
              <Button className="gap-2 bg-[#C8A661] text-[#0A1628]" data-testid="feature-highlight-cta">
                {ctaText || "Learn More"} <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProUpgradeBanner({ feature }: { feature?: string }) {
  return (
    <div className="p-4 rounded-lg bg-gradient-to-r from-[#0A1628] to-[#0A1628]/90 text-white flex items-center justify-between gap-4 flex-wrap" data-testid="pro-upgrade-banner">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-full bg-[#C8A661]/20">
          <Zap className="w-5 h-5 text-[#C8A661]" />
        </div>
        <div>
          <p className="font-semibold">
            {feature ? `Unlock Full ${feature} Access` : "Upgrade to WashBizHub Pro"}
          </p>
          <p className="text-sm text-gray-400">Get unlimited access to all tools for $149/mo</p>
        </div>
      </div>
      <Link href="/pricing">
        <Button className="bg-[#C8A661] text-[#0A1628] gap-2" data-testid="button-upgrade-banner">
          View Plans <ArrowRight className="w-4 h-4" />
        </Button>
      </Link>
    </div>
  );
}
