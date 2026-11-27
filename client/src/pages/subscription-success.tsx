import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Loader2, ArrowRight, Settings, BookOpen, Calculator, Building2, Users, Wrench, MapPin, BarChart3, Star } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { trackPurchase } from "@/lib/analytics";

// Annual list prices per shared/subscription-tiers — used so GA4 receives a
// transaction value even though the success page only knows planName.
const TIER_GA_VALUE_USD: Record<string, number> = {
  pro: 1490,
  business: 2990,
  broker: 2990,
  enterprise: 2990,
};

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

function ConfettiPiece({ delay, left, color }: { delay: number; left: number; color: string }) {
  return (
    <div
      className="absolute w-3 h-3 opacity-0"
      style={{
        left: `${left}%`,
        top: '-20px',
        backgroundColor: color,
        animation: `confetti-fall 3s ease-out ${delay}s forwards`,
        borderRadius: Math.random() > 0.5 ? '50%' : '0%',
        transform: `rotate(${Math.random() * 360}deg)`,
      }}
    />
  );
}

function Confetti() {
  const colors = ['#C8A661', '#d4a030', '#22c55e', '#3b82f6', '#2BB5B2', '#a855f7'];
  const pieces = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    delay: Math.random() * 0.5,
    left: Math.random() * 100,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  return (
    <>
      <style>{`
        @keyframes confetti-fall {
          0% {
            opacity: 1;
            transform: translateY(0) rotate(0deg);
          }
          100% {
            opacity: 0;
            transform: translateY(100vh) rotate(720deg);
          }
        }
      `}</style>
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
        {pieces.map((piece) => (
          <ConfettiPiece key={piece.id} {...piece} />
        ))}
      </div>
    </>
  );
}

const TIER_CONFIG: Record<string, {
  color: string;
  bgClass: string;
  borderClass: string;
  label: string;
  tagline: string;
  nextSteps: { href: string; icon: any; title: string; description: string; primary?: boolean }[];
}> = {
  pro: {
    color: '#C8A661',
    bgClass: 'bg-[#C8A661]',
    borderClass: 'border-[#C8A661]/50',
    label: 'Pro',
    tagline: 'Full access to premium analytics and AI tools',
    nextSteps: [
      { href: '/cleanbi-explorer', icon: MapPin, title: 'Run a CLEANBI Analysis', description: 'Score any location with our 17-factor system', primary: true },
      { href: '/my-laundromat', icon: Building2, title: 'Set Up My Laundromat', description: 'Track your business valuation and financials' },
      { href: '/service-guy-ai', icon: Wrench, title: 'Try Service Guy AI', description: 'Diagnose equipment issues with AI assistance' },
      { href: '/courses', icon: BookOpen, title: 'Browse Courses', description: 'Access premium learning content' },
    ],
  },
  business: {
    color: '#0A1628',
    bgClass: 'bg-[#0A1628] dark:bg-white',
    borderClass: 'border-[#0A1628]/50 dark:border-white/50',
    label: 'Business',
    tagline: 'Advanced tools for serious operators and investors',
    nextSteps: [
      { href: '/my-laundromat', icon: Building2, title: 'Set Up My Laundromat', description: 'Multi-location portfolio management', primary: true },
      { href: '/cleanbi-explorer', icon: MapPin, title: 'Run a CLEANBI Analysis', description: 'Unlimited 17-factor location scores' },
      { href: '/my-laundromat?tab=operate', icon: Settings, title: 'POS Command Center', description: 'Manage machines, orders, and routes' },
      { href: '/calculators', icon: Calculator, title: 'Full Calculator Suite', description: 'Monte Carlo simulations and stress testing' },
    ],
  },
  enterprise: {
    color: '#2BB5B2',
    bgClass: 'bg-[#2BB5B2]',
    borderClass: 'border-[#2BB5B2]/50',
    label: 'Enterprise',
    tagline: 'Enterprise-grade intelligence for your entire fleet',
    nextSteps: [
      { href: '/my-laundromat', icon: Building2, title: 'Set Up Your Locations', description: 'Add your fleet to the portfolio dashboard', primary: true },
      { href: '/cleanbi-explorer', icon: BarChart3, title: 'Portfolio Analytics', description: 'Analyze all your locations at scale' },
      { href: '/my-laundromat?tab=operate', icon: Settings, title: 'POS Command Center', description: 'Centralized operations across locations' },
      { href: '/admin/white-label', icon: Star, title: 'White Label Setup', description: 'Brand the platform for your organization' },
    ],
  },
};

function detectTier(planName?: string): string {
  if (!planName) return 'pro';
  const lower = planName.toLowerCase();
  if (lower.includes('enterprise')) return 'enterprise';
  if (lower.includes('broker')) return 'broker';
  if (lower.includes('business')) return 'business';
  return 'pro';
}

export default function SubscriptionSuccess() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [subscriptionDetails, setSubscriptionDetails] = useState<{
    planName?: string;
    status?: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');

    if (sessionId) {
      fetch(`/api/stripe/session/${sessionId}`)
        .then(res => res.json())
        .then(data => {
          const planName = data.planName || 'Pro';
          setSubscriptionDetails({
            planName,
            status: data.status || 'active',
          });
          queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
          setShowConfetti(true);
          // Fire GA4 purchase conversion — once per success-page mount.
          const tierKey = detectTier(planName);
          trackPurchase({
            transactionId: sessionId,
            valueUsd: TIER_GA_VALUE_USD[tierKey] ?? 0,
            productName: `WashBizHub ${planName} Subscription`,
            productId: `subscription_${tierKey}`,
          });
        })
        .catch(() => {
          setSubscriptionDetails({ planName: 'Your Plan', status: 'active' });
          queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
          setShowConfetti(true);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
      setSubscriptionDetails({ planName: 'Your Plan', status: 'active' });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setShowConfetti(true);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-accent mx-auto mb-4" />
          <p className="text-white/70">Confirming your subscription...</p>
        </div>
      </div>
    );
  }

  const tierId = detectTier(subscriptionDetails?.planName);
  const tier = TIER_CONFIG[tierId] || TIER_CONFIG.pro;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black py-12 sm:py-20">
      {showConfetti && <Confetti />}
      <div className="max-w-2xl mx-auto px-4">
        <Card className="bg-white/10 backdrop-blur" style={{ borderColor: `${tier.color}40` }}>
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4"
              style={{ backgroundColor: `${tier.color}20` }}>
              <CheckCircle className="h-12 w-12" style={{ color: tier.color }} />
            </div>
            <div className="flex justify-center mb-3">
              <Badge className="text-white text-xs px-3" style={{ backgroundColor: tier.color }} data-testid="badge-tier">
                {tier.label} Member
              </Badge>
            </div>
            <CardTitle className="text-3xl text-white" data-testid="text-success-title">
              Welcome to WashBizHub
            </CardTitle>
            <CardDescription className="text-lg text-white/70 mt-2">
              {tier.tagline}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="rounded-lg p-4 text-center" style={{ backgroundColor: `${tier.color}10`, borderColor: `${tier.color}20`, borderWidth: 1 }}>
              <p className="text-white/80 text-sm">
                Your <span className="font-semibold" style={{ color: tier.color }}>{subscriptionDetails?.planName}</span> subscription is now active. Here's how to get the most from your membership:
              </p>
            </div>

            <div className="grid gap-3">
              {tier.nextSteps.map((step, i) => (
                <Link key={i} href={step.href}>
                  <Button
                    className={`w-full justify-between ${step.primary ? 'text-white' : 'border-white/20 text-white'}`}
                    variant={step.primary ? 'default' : 'outline'}
                    style={step.primary ? { backgroundColor: tier.color, borderColor: tier.color } : undefined}
                    data-testid={`button-next-step-${i}`}
                  >
                    <span className="flex items-center gap-3 text-left">
                      <step.icon className="h-5 w-5 shrink-0" />
                      <span>
                        <span className="block font-medium text-sm">{step.title}</span>
                        <span className="block text-xs opacity-70">{step.description}</span>
                      </span>
                    </span>
                    <ArrowRight className="h-5 w-5 shrink-0" />
                  </Button>
                </Link>
              ))}
            </div>

            {/* AAdvantage cross-sell — fresh Pro/Business/Enterprise members
                are exactly the audience actively buying or growing stores;
                funding + equipment is their next purchase decision. Per
                platform policy every such CTA routes to AAdvantage. */}
            <div className="rounded-lg border border-[#C8A661]/40 bg-[#0A1628]/60 p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-[#C8A661]/15 flex items-center justify-center shrink-0">
                  <Wrench className="h-4.5 w-4.5" style={{ color: "#C8A661" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white mb-1">Need funding or equipment next?</p>
                  <p className="text-xs text-white/60 mb-2.5">
                    AAdvantage Laundry — SBA-friendly lenders, Dexter & Continental quotes, and the 78K-member buyer community.
                  </p>
                  <a href={AADVANTAGE_URL} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" className="bg-[#C8A661] text-[#09152B] font-semibold hover:bg-[#C8A661]/90" data-testid="button-subscription-aadvantage">
                      Visit AAdvantage Laundry <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Button>
                  </a>
                </div>
              </div>
            </div>

            <p className="text-center text-white/50 text-sm">
              Need help getting started? Contact us at{' '}
              <a href="mailto:info@washbizhub.com" className="hover:underline" style={{ color: tier.color }}>
                info@washbizhub.com
              </a>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
