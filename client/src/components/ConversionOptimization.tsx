import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  X, ArrowRight, Gift, Crown, Clock, Users, CheckCircle,
  Zap, Star, Target, Calendar, Percent, ChevronRight
} from "lucide-react";
import { Link } from "wouter";

export function ExitIntentPopup() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !dismissed) {
        const lastShown = localStorage.getItem("wbh_exit_popup_shown");
        const now = Date.now();
        if (!lastShown || now - parseInt(lastShown) > 24 * 60 * 60 * 1000) {
          setShow(true);
          localStorage.setItem("wbh_exit_popup_shown", now.toString());
        }
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => document.removeEventListener("mouseleave", handleMouseLeave);
  }, [dismissed]);

  const dismiss = () => {
    setDismissed(true);
    setShow(false);
  };

  if (!show) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={dismiss}
      data-testid="exit-intent-popup"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md"
      >
        <Card className="border-[#C8A661]/20 shadow-2xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" />
          <CardContent className="p-6 relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4"
              onClick={dismiss}
              data-testid="button-close-exit-popup"
             aria-label="Close">
              <X className="w-4 h-4" />
            </Button>

            <div className="text-center mb-6">
              <div className="inline-flex p-3 rounded-full bg-[#C8A661]/10 mb-4">
                <Gift className="w-8 h-8 text-[#C8A661]" />
              </div>
              <h3 className="text-xl font-bold mb-2">Wait! Don't Miss Out</h3>
              <p className="text-muted-foreground">
                Get a free basic CLEANBI grade for any address when you sign up today
              </p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">AI-powered location scoring (8 categories)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Demographic & competition analysis</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">30-day money-back guarantee</span>
              </div>
            </div>

            <Link href="/signup">
              <Button className="w-full gap-2 bg-[#C8A661] text-[#0A1628]" size="lg" data-testid="button-claim-free-analyses">
                Claim My Free Analysis
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <p className="text-xs text-center text-muted-foreground mt-3">
              Join 2,500+ laundromat professionals
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

export function ScrollTriggerCTA() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem("wbh_scroll_cta_dismissed") === "true";
    }
    return false;
  });

  useEffect(() => {
    if (dismissed) return;
    
    const handleScroll = () => {
      const scrollPercent = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
      if (scrollPercent > 50) {
        setShow(true);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [dismissed]);

  const handleDismiss = () => {
    localStorage.setItem("wbh_scroll_cta_dismissed", "true");
    setDismissed(true);
  };

  if (!show || dismissed) return null;

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-0 left-0 right-0 z-40 p-4 bg-[#0A1628] border-t border-[#C8A661]/20"
      data-testid="scroll-trigger-cta"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Crown className="w-5 h-5 text-[#C8A661]" />
          <div>
            <p className="font-semibold text-white">Ready to make smarter decisions?</p>
            <p className="text-sm text-gray-400">Upgrade to Pro for unlimited access</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/pricing">
            <Button className="gap-2 bg-[#C8A661] text-[#0A1628]" data-testid="button-scroll-upgrade">
              View Plans
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="text-white/60"
            onClick={handleDismiss}
            data-testid="button-scroll-dismiss"
           aria-label="Close">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

export function CountdownTimer({ endDate }: { endDate: Date }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const end = endDate.getTime();
      const diff = end - now;

      if (diff > 0) {
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((diff % (1000 * 60)) / 1000)
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endDate]);

  return (
    <div className="flex items-center gap-2" data-testid="countdown-timer">
      <Clock className="w-4 h-4 text-[#C8A661]" />
      <div className="flex gap-1">
        {timeLeft.days > 0 && (
          <Badge variant="secondary" className="font-mono">{timeLeft.days}d</Badge>
        )}
        <Badge variant="secondary" className="font-mono">{String(timeLeft.hours).padStart(2, '0')}h</Badge>
        <Badge variant="secondary" className="font-mono">{String(timeLeft.minutes).padStart(2, '0')}m</Badge>
        <Badge variant="secondary" className="font-mono">{String(timeLeft.seconds).padStart(2, '0')}s</Badge>
      </div>
    </div>
  );
}

export function LimitedTimeOffer() {
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 3);

  return (
    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20" data-testid="limited-time-offer">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-500/20">
            <Percent className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="font-bold">Limited Time: Save 25% on Annual Plans</p>
            <p className="text-sm text-muted-foreground">Get WashBizHub Pro for just $124/mo (billed annually)</p>
          </div>
        </div>
        <CountdownTimer endDate={endDate} />
      </div>
    </div>
  );
}

export function StickyHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 100);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!scrolled) return null;

  return (
    <motion.div
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b shadow-sm"
      data-testid="sticky-header"
    >
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#C8A661]" />
          <span className="font-semibold">WashBizHub Pro</span>
          <Badge variant="secondary" className="text-xs">$149/mo</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/demos">
            <Button variant="ghost" size="sm" data-testid="button-sticky-try-demo">Try Demo</Button>
          </Link>
          <Link href="/pricing">
            <Button size="sm" className="bg-[#C8A661] text-[#0A1628]" data-testid="button-sticky-get-started">
              Get Started
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export function InlineSignupForm({ context }: { context?: string }) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20" data-testid="signup-success">
        <CheckCircle className="w-5 h-5 text-green-500" />
        <span className="text-sm">Check your email for your free access link!</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2" data-testid="inline-signup-form">
      <Input
        type="email"
        placeholder="Enter your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1"
        required
        data-testid="input-signup-email"
      />
      <Button type="submit" className="gap-1 bg-[#C8A661] text-[#0A1628]" data-testid="button-get-free-access">
        Get Free Access
        <ArrowRight className="w-4 h-4" />
      </Button>
    </form>
  );
}

export function ContextualCTA({ 
  tool, 
  benefit,
  nextAction 
}: { 
  tool: string;
  benefit: string;
  nextAction: { label: string; link: string };
}) {
  return (
    <div className="p-4 rounded-xl bg-gradient-to-br from-[#C8A661]/5 to-transparent border border-[#C8A661]/20" data-testid="contextual-cta">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[#C8A661]/10">
          <Target className="w-5 h-5 text-[#C8A661]" />
        </div>
        <div className="flex-1">
          <p className="font-semibold mb-1">Liked {tool}?</p>
          <p className="text-sm text-muted-foreground mb-3">{benefit}</p>
          <Link href={nextAction.link}>
            <Button size="sm" className="gap-1 bg-[#C8A661] text-[#0A1628]" data-testid="button-contextual-action">
              {nextAction.label}
              <ChevronRight className="w-3 h-3" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SocialProofBanner() {
  return (
    <div className="py-3 bg-[#0A1628] text-white overflow-hidden" data-testid="social-proof-banner">
      <div className="flex items-center justify-center gap-8 animate-pulse">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#C8A661]" />
          <span className="text-sm">2,500+ active members</span>
        </div>
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-yellow-500" />
          <span className="text-sm">4.9/5 average rating</span>
        </div>
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-green-500" />
          <span className="text-sm">50,000+ locations analyzed</span>
        </div>
      </div>
    </div>
  );
}
