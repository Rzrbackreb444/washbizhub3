import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Crown, Sparkles, Check, ArrowRight, Play, Star, Users, Shield } from "lucide-react";
import { usePremiumGating } from "@/hooks/usePremiumGating";
import { useAuth } from "@/hooks/useAuth";
import { UpgradeModal } from "@/components/UpgradeModal";
import { PLATFORM_TIERS } from "@/lib/tier-config";
import { trackEvent } from "@/lib/user-journey";
import { useEffect } from "react";

const serviceGuyPreview = "/api/public-objects/blog-images/service_guy_ai_diagnostic_dashboard.png";
const designStudioPreview = "/api/public-objects/blog-images/design_studio_floor_plan_editor.png";
const posPreview = "/api/public-objects/blog-images/pos_command_center_dashboard.png";
const blogFactoryPreview = "/api/public-objects/blog-images/blog_factory_content_creator.png";
const seoPreview = "/api/public-objects/blog-images/seo_command_center_analytics.png";
const websiteBuilderPreview = "/api/public-objects/blog-images/website_builder_page_editor.png";

const FEATURE_PREVIEWS: Record<string, string> = {
  "service-guy-ai": serviceGuyPreview,
  "design-studio": designStudioPreview,
  "pos-basic": posPreview,
  "blog-factory": blogFactoryPreview,
  "seo-suite": seoPreview,
  "website-builder": websiteBuilderPreview,
};

const TRUST_BADGES = [
  { icon: Users, text: "80,000+ Community" },
  { icon: Star, text: "4.9/5 Rating" },
  { icon: Shield, text: "30-Day Guarantee" },
];

interface PaywallGateProps {
  feature: string;
  featureDisplayName: string;
  description?: string;
  children: React.ReactNode;
  previewContent?: React.ReactNode;
  benefits?: string[];
  showPreview?: boolean;
}

export function PaywallGate({ 
  feature, 
  featureDisplayName, 
  description,
  children, 
  previewContent,
  benefits,
  showPreview = true 
}: PaywallGateProps) {
  const { canAccessFeature, isLoading, isUpgradeModalOpen, hideUpgradeModal, openUpgradeModalFor } = usePremiumGating();
  const { isAuthenticated } = useAuth();
  
  const hasAccess = canAccessFeature(feature);
  const featurePreviewImage = FEATURE_PREVIEWS[feature];
  
  // Track paywall impression
  useEffect(() => {
    if (!hasAccess && !isLoading) {
      trackEvent("paywall_impression", "conversion", undefined, { feature, featureDisplayName });
    }
  }, [hasAccess, isLoading, feature, featureDisplayName]);
  
  const handleUpgradeClick = () => {
    trackEvent("paywall_upgrade_click", "conversion", undefined, { feature, featureDisplayName });
    openUpgradeModalFor(feature);
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }
  
  if (hasAccess) {
    return <>{children}</>;
  }
  
  const proTier = PLATFORM_TIERS.pro;
  const annualMonthly = Math.round(proTier.priceAnnual / 12);
  const annualSavings = (proTier.price - annualMonthly) * 12;
  
  const defaultBenefits = [
    "Unlimited CLEANBI analyses",
    "Full Calculator Suite (80+ tools)",
    "Service Guy AI diagnostics",
    "Design Studio floor plans",
    "POS Command Center",
    "All courses & templates",
  ];
  
  const displayBenefits = benefits || defaultBenefits;
  
  return (
    <>
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-8 px-4">
        {/* Feature Preview Image */}
        {(showPreview && featurePreviewImage) && (
          <div className="max-w-4xl mx-auto mb-8">
            <div className="relative rounded-xl overflow-hidden border border-border/50 shadow-2xl">
              <img 
                src={featurePreviewImage} 
                alt={`${featureDisplayName} Preview`}
                className="w-full h-auto opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-black/60 backdrop-blur-sm rounded-full p-4">
                  <Play className="w-12 h-12 text-white fill-white" />
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <Badge className="bg-[#C8A661] text-white mb-2">
                  <Lock className="w-3 h-3 mr-1" />
                  Pro Feature Preview
                </Badge>
                <h2 className="text-xl font-bold text-white">{featureDisplayName}</h2>
              </div>
            </div>
          </div>
        )}
        
        {/* Custom preview content fallback */}
        {showPreview && previewContent && !featurePreviewImage && (
          <div className="relative max-w-4xl mx-auto mb-8">
            <div className="blur-sm opacity-50 pointer-events-none select-none">
              {previewContent}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" />
          </div>
        )}
        
        {/* Upgrade Card */}
        <Card className="max-w-2xl mx-auto border-2 border-[#C8A661]/30 bg-gradient-to-br from-background to-muted/20">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
              <Lock className="w-8 h-8 text-[#C8A661]" />
            </div>
            <Badge className="w-fit mx-auto mb-2 bg-[#C8A661] text-white">
              <Crown className="w-3 h-3 mr-1" />
              Pro Feature
            </Badge>
            <CardTitle className="text-2xl">{featureDisplayName}</CardTitle>
            <CardDescription className="text-base">
              {description || `Unlock ${featureDisplayName} with WashBizHub Pro`}
            </CardDescription>
            
            {/* Trust Badges */}
            <div className="flex justify-center gap-4 pt-4">
              {TRUST_BADGES.map((badge, i) => (
                <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                  <badge.icon className="w-3 h-3 text-[#C8A661]" />
                  <span>{badge.text}</span>
                </div>
              ))}
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="grid gap-2">
              {displayBenefits.slice(0, 6).map((benefit, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
            
            {/* Pricing with Annual Discount Highlight */}
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-3xl font-bold text-[#C8A661]">${proTier.price}</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <div className="mt-2 p-2 bg-[#C8A661]/10 rounded-md border border-[#C8A661]/30">
                <p className="text-sm font-medium text-[#C8A661]">
                  Save ${annualSavings}/year with annual billing
                </p>
                <p className="text-xs text-muted-foreground">
                  Just ${annualMonthly}/mo billed annually
                </p>
              </div>
            </div>
            
            <div className="flex flex-col gap-3">
              {isAuthenticated ? (
                <Button 
                  size="lg" 
                  className="w-full bg-[#C8A661] text-white"
                  onClick={handleUpgradeClick}
                  data-testid="button-upgrade-paywall"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Upgrade to Pro
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <>
                  <Link href="/sign-in">
                    <Button 
                      size="lg" 
                      className="w-full bg-[#C8A661] text-white"
                      data-testid="button-login-paywall"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Sign Up for Pro
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                  <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <Link href="/sign-in" className="text-[#C8A661] hover:underline">
                      Sign in
                    </Link>
                  </p>
                </>
              )}
            </div>
            
            <p className="text-xs text-center text-muted-foreground">
              30-day money-back guarantee • Cancel anytime • 30-day money-back guarantee
            </p>
          </CardContent>
        </Card>
      </div>
      
      <UpgradeModal 
        open={isUpgradeModalOpen} 
        onOpenChange={hideUpgradeModal}
        feature={feature}
        title={featureDisplayName}
      />
    </>
  );
}

export function PaywallBanner({ 
  feature, 
  featureDisplayName 
}: { 
  feature: string; 
  featureDisplayName: string;
}) {
  const { canAccessFeature, openUpgradeModalFor, isUpgradeModalOpen, hideUpgradeModal } = usePremiumGating();
  const { isAuthenticated } = useAuth();
  
  if (canAccessFeature(feature)) {
    return null;
  }
  
  return (
    <>
      <div className="bg-gradient-to-r from-[#C8A661]/20 to-[#C8A661]/10 border border-[#C8A661]/30 rounded-lg p-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-[#C8A661]" />
          <div>
            <p className="font-medium text-sm">{featureDisplayName} requires Pro</p>
            <p className="text-xs text-muted-foreground">Unlock all features for $149/month</p>
          </div>
        </div>
        {isAuthenticated ? (
          <Button 
            size="sm" 
            className="bg-[#C8A661] text-white"
            onClick={() => openUpgradeModalFor(feature)}
            data-testid="button-upgrade-banner"
          >
            Upgrade Now
          </Button>
        ) : (
          <Link href="/sign-in">
            <Button 
              size="sm" 
              className="bg-[#C8A661] text-white"
              data-testid="button-signup-banner"
            >
              Sign Up
            </Button>
          </Link>
        )}
      </div>
      
      <UpgradeModal 
        open={isUpgradeModalOpen} 
        onOpenChange={hideUpgradeModal}
        feature={feature}
        title={featureDisplayName}
      />
    </>
  );
}

export function InlinePaywall({ 
  feature,
  message = "This feature requires Pro"
}: { 
  feature: string;
  message?: string;
}) {
  const { canAccessFeature, openUpgradeModalFor, isUpgradeModalOpen, hideUpgradeModal } = usePremiumGating();
  const { isAuthenticated } = useAuth();
  
  if (canAccessFeature(feature)) {
    return null;
  }
  
  return (
    <>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Lock className="w-4 h-4 text-[#C8A661]" />
        <span>{message}</span>
        {isAuthenticated ? (
          <Button 
            variant="link" 
            size="sm" 
            className="text-[#C8A661] p-0 h-auto"
            onClick={() => openUpgradeModalFor(feature)}
            data-testid="button-upgrade-inline"
          >
            Upgrade
          </Button>
        ) : (
          <Link href="/sign-in" className="text-[#C8A661] hover:underline">
            Sign up
          </Link>
        )}
      </div>
      
      <UpgradeModal 
        open={isUpgradeModalOpen} 
        onOpenChange={hideUpgradeModal}
        feature={feature}
      />
    </>
  );
}
