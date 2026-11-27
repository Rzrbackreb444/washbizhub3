import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Shield, Lock, Award, CheckCircle, Star, Users, TrendingUp,
  DollarSign, Gift, Copy, Share2, Smartphone, Download, X,
  Play, Pause, Volume2, VolumeX, ChevronRight, Zap, Clock,
  CreditCard, RefreshCw, Target, BarChart3, Calculator, ExternalLink
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import testimonialMichaelImg from "@/assets/testimonial-michael.webp";

export function TrustBadges() {
  const badges = [
    { icon: Shield, label: "256-bit SSL Encrypted", color: "text-green-500" },
    { icon: Lock, label: "Secure Payments via Stripe", color: "text-blue-500" },
    { icon: Award, label: "Industry Trusted", color: "text-[#C8A661]" },
    { icon: CheckCircle, label: "30-Day Money Back", color: "text-emerald-500" }
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-6 py-6" data-testid="trust-badges">
      {badges.map((badge, index) => (
        <div 
          key={index}
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <badge.icon className={`w-5 h-5 ${badge.color}`} />
          <span>{badge.label}</span>
        </div>
      ))}
    </div>
  );
}

export function TrustBadgesCompact() {
  return (
    <div className="flex items-center justify-center gap-4 py-3 text-xs text-muted-foreground" data-testid="trust-badges-compact">
      <div className="flex items-center gap-1">
        <Lock className="w-3 h-3 text-green-500" />
        <span>Secure</span>
      </div>
      <div className="flex items-center gap-1">
        <Shield className="w-3 h-3 text-blue-500" />
        <span>Encrypted</span>
      </div>
      <div className="flex items-center gap-1">
        <RefreshCw className="w-3 h-3 text-emerald-500" />
        <span>30-Day Guarantee</span>
      </div>
    </div>
  );
}

export function MoneyBackGuarantee({ variant = "full" }: { variant?: "full" | "compact" | "banner" }) {
  if (variant === "banner") {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-md p-4 text-center" data-testid="money-back-banner">
        <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400">
          <RefreshCw className="w-5 h-5" />
          <span className="font-semibold">30-Day Money-Back Guarantee</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Try WashBizHub Pro risk-free. Not satisfied? Get a full refund, no questions asked.
        </p>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400" data-testid="money-back-compact">
        <RefreshCw className="w-4 h-4" />
        <span>30-Day Money-Back Guarantee</span>
      </div>
    );
  }

  return (
    <Card className="border-emerald-500/20 bg-emerald-500/5" data-testid="money-back-guarantee">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-full bg-emerald-500/10">
            <RefreshCw className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="font-bold text-lg">30-Day Money-Back Guarantee</h3>
            <p className="text-muted-foreground mt-1">
              Try WashBizHub Pro completely risk-free. If you're not 100% satisfied within 30 days, 
              we'll refund every penny. No questions asked, no hoops to jump through.
            </p>
            <div className="flex items-center gap-4 mt-3 text-sm">
              <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-4 h-4" />
                <span>Full refund</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-4 h-4" />
                <span>No questions</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-4 h-4" />
                <span>Cancel anytime</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface VideoTestimonialProps {
  name: string;
  role: string;
  location: string;
  quote: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  savings?: string;
}

export function VideoTestimonial({ 
  name, role, location, quote, videoUrl, thumbnailUrl, savings 
}: VideoTestimonialProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  return (
    <Card className="overflow-hidden" data-testid={`video-testimonial-${name.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="relative aspect-video bg-gradient-to-br from-[#0A1628] to-[#1a2a4a]">
        {videoUrl && isPlaying ? (
          <video 
            src={videoUrl}
            autoPlay
            muted={isMuted}
            loop
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            {thumbnailUrl ? (
              <img src={thumbnailUrl} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-[#C8A661]/20 flex items-center justify-center mx-auto mb-4">
                  <Play className="w-10 h-10 text-[#C8A661]" />
                </div>
                <p className="text-white/60 text-sm">Video testimonial</p>
              </div>
            )}
          </div>
        )}
        
        {videoUrl && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <Button
              size="sm"
              variant="secondary"
              className="bg-black/50 backdrop-blur-sm"
              onClick={() => setIsPlaying(!isPlaying)}
              data-testid="button-play-testimonial"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            {isPlaying && (
              <Button
                size="icon" aria-label="Mute"
                variant="secondary"
                className="bg-black/50 backdrop-blur-sm"
                onClick={() => setIsMuted(!isMuted)}
                data-testid="button-mute-testimonial"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
            )}
          </div>
        )}

        {savings && (
          <Badge className="absolute top-3 right-3 bg-emerald-500 text-white">
            Saved {savings}
          </Badge>
        )}
      </div>
      
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground italic mb-3">"{quote}"</p>
        <div className="flex items-center gap-2">
          <div className="flex">
            {[1,2,3,4,5].map(i => (
              <Star key={i} className="w-4 h-4 text-[#C8A661] fill-[#C8A661]" />
            ))}
          </div>
        </div>
        <div className="mt-2">
          <p className="font-semibold">{name}</p>
          <p className="text-sm text-muted-foreground">{role} • {location}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function VideoTestimonialsGrid() {
  const testimonials: (VideoTestimonialProps & { soraUrl?: string; thumbnail?: string })[] = [
    {
      name: "Michael Torres",
      role: "Multi-Store Owner",
      location: "Phoenix, AZ",
      quote: "WashBizHub helped me find my second location in three weeks. The CLEANBI score predicted exactly what my revenue would be. I saved over forty thousand dollars by avoiding a bad deal.",
      savings: "$40,000",
      soraUrl: "https://sora.chatgpt.com/p/s_697f1beede108191b635b452bf0dc80d",
      thumbnail: testimonialMichaelImg
    },
    {
      name: "Sarah Chen",
      role: "First-Time Buyer",
      location: "Austin, TX", 
      quote: "I was completely overwhelmed as a first-time buyer until I found WashBizHub. The calculators and due diligence checklists showed me exactly what to look for. Worth every penny of the Pro membership.",
      savings: "$23,000",
      soraUrl: "https://sora.chatgpt.com/p/s_697f1c8f20f48191be636efa2a66ac0e"
    },
    {
      name: "David Williams",
      role: "Laundromat Operator",
      location: "Chicago, IL",
      quote: "The AI consultant on WashBizHub gave me insights I would have paid five thousand dollars for from a business broker. Best seventy-nine dollars a month I've ever spent. Highly recommend for any laundromat owner.",
      savings: "$5,000/mo",
      soraUrl: "https://sora.chatgpt.com/p/s_697f1cac35048191990095f4804d7824"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-6" data-testid="video-testimonials-grid">
        {testimonials.map((t, i) => (
          <div key={i} className="space-y-3">
            <VideoTestimonial {...t} thumbnailUrl={t.thumbnail} />
            {t.soraUrl && (
              <a 
                href={t.soraUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid={`link-watch-video-${i}`}
              >
                <Play className="w-4 h-4" />
                <span>Watch Full Video</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ComparisonTable() {
  const features = [
    { name: "Laundromat Listings", washbiz: true, bizbuysell: true, loopnet: true },
    { name: "CLEANBI Location Scoring", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "AI Deal Analysis", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "Financial Calculators (80+)", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "Equipment Valuation", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "Funding Marketplace", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "Broker Directory", washbiz: true, bizbuysell: true, loopnet: true },
    { name: "Due Diligence Checklists", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "Industry-Specific Education", washbiz: true, bizbuysell: false, loopnet: false },
    { name: "80,000+ Member Community", washbiz: true, bizbuysell: false, loopnet: false },
  ];

  return (
    <Card data-testid="comparison-table">
      <CardHeader>
        <CardTitle className="text-center">Why WashBizHub Wins</CardTitle>
        <p className="text-center text-muted-foreground">
          Compare our laundromat-specific tools to generic platforms
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">Feature</th>
                <th className="text-center py-3 px-4">
                  <div className="flex flex-col items-center">
                    <span className="font-bold text-[#C8A661]">WashBizHub</span>
                    <Badge variant="secondary" className="mt-1">$149/mo</Badge>
                  </div>
                </th>
                <th className="text-center py-3 px-4">
                  <div className="flex flex-col items-center">
                    <span className="text-muted-foreground">BizBuySell</span>
                    <span className="text-xs text-muted-foreground mt-1">$60-300/mo</span>
                  </div>
                </th>
                <th className="text-center py-3 px-4">
                  <div className="flex flex-col items-center">
                    <span className="text-muted-foreground">LoopNet</span>
                    <span className="text-xs text-muted-foreground mt-1">$90-400/mo</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {features.map((feature, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="py-3 px-4 text-sm">{feature.name}</td>
                  <td className="text-center py-3 px-4">
                    {feature.washbiz ? (
                      <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto" />
                    ) : (
                      <X className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                    )}
                  </td>
                  <td className="text-center py-3 px-4">
                    {feature.bizbuysell ? (
                      <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto" />
                    ) : (
                      <X className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                    )}
                  </td>
                  <td className="text-center py-3 px-4">
                    {feature.loopnet ? (
                      <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto" />
                    ) : (
                      <X className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            WashBizHub is the only platform built specifically for the laundromat industry
          </p>
          <Link href="/pricing">
            <Button className="bg-[#C8A661] text-[#0A1628] gap-2" data-testid="button-comparison-cta">
              Get Pro <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ValueTracker() {
  const [stats, setStats] = useState({
    analysesRun: 12,
    calculationsPerformed: 47,
    listingsViewed: 23,
    reportsGenerated: 5,
    estimatedSavings: 2847
  });

  const valueItems = [
    { 
      icon: Target, 
      label: "CLEANBI Analyses", 
      value: stats.analysesRun, 
      unitValue: 150,
      color: "text-blue-500" 
    },
    { 
      icon: Calculator, 
      label: "Calculations", 
      value: stats.calculationsPerformed, 
      unitValue: 25,
      color: "text-emerald-500" 
    },
    { 
      icon: BarChart3, 
      label: "Reports Generated", 
      value: stats.reportsGenerated, 
      unitValue: 200,
      color: "text-purple-500" 
    }
  ];

  const totalValue = valueItems.reduce((sum, item) => sum + (item.value * item.unitValue), 0);
  const membershipCost = 79;
  const roi = Math.round((totalValue / membershipCost) * 100) / 100;

  return (
    <Card className="border-[#C8A661]/20" data-testid="value-tracker">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8A661]" />
            Your Value This Month
          </CardTitle>
          <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600">
            {roi}x ROI
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center py-4 border-b">
          <p className="text-4xl font-bold text-[#C8A661]">${totalValue.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Estimated value received</p>
        </div>

        <div className="space-y-3">
          {valueItems.map((item, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <item.icon className={`w-4 h-4 ${item.color}`} />
                <span className="text-sm">{item.label}</span>
              </div>
              <div className="text-right">
                <span className="font-semibold">{item.value}</span>
                <span className="text-xs text-muted-foreground ml-1">
                  (${(item.value * item.unitValue).toLocaleString()})
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Pro Membership</span>
            <span>-${membershipCost}/mo</span>
          </div>
          <div className="flex items-center justify-between font-bold mt-2">
            <span>Net Value</span>
            <span className="text-emerald-500">+${(totalValue - membershipCost).toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ReferralWidget() {
  const { toast } = useToast();
  const referralCode = "WASH" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const referralLink = `https://washbizhub.com/signup?ref=${referralCode}`;

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard"
    });
  };

  return (
    <Card className="border-[#C8A661]/20" data-testid="referral-widget">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Gift className="w-5 h-5 text-[#C8A661]" />
          Invite & Earn
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center py-4 bg-gradient-to-br from-[#C8A661]/10 to-transparent rounded-lg">
          <p className="text-3xl font-bold">$50</p>
          <p className="text-sm text-muted-foreground">For each friend who joins Pro</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <input 
              type="text" 
              value={referralLink} 
              readOnly 
              className="flex-1 bg-transparent text-sm outline-none truncate"
              data-testid="input-referral-link"
            />
            <Button size="sm" variant="ghost" onClick={copyLink} data-testid="button-copy-referral" aria-label="Copy">
              <Copy className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="gap-2" data-testid="button-share-email">
              <Share2 className="w-4 h-4" />
              Share
            </Button>
            <Button className="bg-[#C8A661] text-[#0A1628] gap-2" data-testid="button-invite-friends">
              <Users className="w-4 h-4" />
              Invite
            </Button>
          </div>
        </div>

        <div className="pt-3 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Your referrals</span>
            <span className="font-semibold">3 friends</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-1">
            <span className="text-muted-foreground">Earnings</span>
            <span className="font-semibold text-emerald-500">$150</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem("wbh_pwa_dismissed") === "true";
    }
    return false;
  });

  useEffect(() => {
    if (dismissed) return;
    
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isMobile && !isStandalone) {
      const timer = setTimeout(() => setShow(true), 5000);
      return () => clearTimeout(timer);
    }
  }, [dismissed]);

  const handleDismiss = () => {
    localStorage.setItem("wbh_pwa_dismissed", "true");
    setDismissed(true);
  };

  if (!show || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-80"
        data-testid="pwa-install-banner"
      >
        <Card className="border-[#C8A661]/30 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <Smartphone className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold">Add to Home Screen</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Install WashBizHub for faster access and offline tools
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <Button size="sm" className="bg-[#C8A661] text-[#0A1628] gap-1" data-testid="button-install-pwa">
                    <Download className="w-4 h-4" />
                    Install
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleDismiss} data-testid="button-dismiss-pwa">
                    Not now
                  </Button>
                </div>
              </div>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6"
                onClick={handleDismiss}
                data-testid="button-close-pwa"
               aria-label="Close">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}

export function AnnualSavingsBadge() {
  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full" data-testid="annual-savings-badge">
      <Zap className="w-4 h-4 text-emerald-500" />
      <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
        Save $398/year with annual billing
      </span>
    </div>
  );
}

export function LiveSupportBadge() {
  const [isOnline] = useState(true);

  return (
    <div className="inline-flex items-center gap-2 text-sm" data-testid="live-support-badge">
      <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground'}`} />
      <span className="text-muted-foreground">
        {isOnline ? 'Live Support Available' : 'Support: 9am-5pm CST'}
      </span>
    </div>
  );
}

export function QuickValueProps() {
  const props = [
    { icon: Zap, text: "Setup in 2 minutes" },
    { icon: CreditCard, text: "30-day money-back guarantee" },
    { icon: RefreshCw, text: "Cancel anytime" },
    { icon: Clock, text: "30-day money-back guarantee" }
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground" data-testid="quick-value-props">
      {props.map((prop, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <prop.icon className="w-4 h-4 text-[#C8A661]" />
          <span>{prop.text}</span>
        </div>
      ))}
    </div>
  );
}
