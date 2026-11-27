import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { Loader2, TrendingUp, Sparkles, Gift, Star, Shield, Users, MapPin, Wrench, Download } from "lucide-react";
import { TIERS } from "@shared/subscription-tiers";

const STORAGE_KEY = "washbizhub_exit_modal_shown";
const MARKETPLACE_STORAGE_KEY = "washbizhub_marketplace_exit_shown";
const ACQUISITION_MEMO_STORAGE_KEY = "washbizhub_acq_memo_exit_shown";
const CHEAT_SHEET_STORAGE_KEY = "washbizhub_cheat_sheet_exit_shown";

interface ExitIntentModalProps {
  enabled?: boolean;
  delay?: number;
  variant?: "default" | "marketplace" | "upgrade" | "startup_checklist" | "cleanbi" | "cheat_sheet";
  // When true, opens the modal immediately (bypassing mouseleave). Used when
  // the parent KNOWS the user is about to bounce — e.g. CLEANBI quota=0 wall.
  forceTrigger?: boolean;
}

const TRUST_BADGES = [
  { icon: Users, text: "80,000+ Community" },
  { icon: Star, text: "4.9/5 Rating" },
  { icon: Shield, text: "30-Day Guarantee" },
];

export function ExitIntentModal({ enabled = true, delay = 2000, variant: initialVariant = "default", forceTrigger = false }: ExitIntentModalProps) {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  // Optional address field — only collected on the default variant where the
  // lead magnet is the free Hood Report (ZIP-level market intel). Routes the
  // submission through /api/lead-capture (which preserves the address as
  // sourceUrl) instead of the generic newsletter endpoint, so the user lands
  // in the CLEANBI-aware drip with their actual scouting address attached.
  const [address, setAddress] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [variant, setVariant] = useState<"default" | "marketplace" | "upgrade" | "checklist" | "startup_checklist" | "cleanbi" | "acquisition_memo" | "cheat_sheet">(initialVariant);
  const { toast } = useToast();

  const getRotatedVariant = useCallback(() => {
    if (initialVariant !== "default") return initialVariant;
    // Path-aware override: on the Acquisition Memo landing page, the most relevant
    // bounce-saver is the free Executive Verdict capture, NOT the generic CLEANBI grade.
    if (location.startsWith("/acquisition-memo-landing") || location.startsWith("/acquisition-memo-demo")) {
      return "acquisition_memo" as const;
    }
    try {
      const count = parseInt(localStorage.getItem('whb_exit_count') || '0');
      localStorage.setItem('whb_exit_count', String(count + 1));
      return count % 3 === 2 ? 'checklist' : 'default';
    } catch {
      return 'default';
    }
  }, [initialVariant, location]);

  // Lock the variant the moment the modal first opens. Without this, a route
  // change while the modal is open could swap the variant mid-flow — changing
  // which endpoint the submit hits, and which fields the user is shown.
  useEffect(() => {
    if (isOpen && initialVariant === "default") {
      setVariant((prev) => (prev === "default" ? getRotatedVariant() : prev));
    }
    // intentionally only re-runs on open transition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialVariant]);

  const storageKey =
    variant === "marketplace" ? MARKETPLACE_STORAGE_KEY :
    variant === "acquisition_memo" ? ACQUISITION_MEMO_STORAGE_KEY :
    variant === "cheat_sheet" ? CHEAT_SHEET_STORAGE_KEY :
    STORAGE_KEY;

  // Cheat-sheet variant uses sessionStorage (resets per browser session) so
  // returning visitors get re-prompted. All other variants keep localStorage
  // (permanent suppression after one show).
  const usesSessionStorage = variant === "cheat_sheet";
  
  // Variant-specific content
  const content = variant === "marketplace" ? {
    badge: "Early Access",
    title: "Get Early Deal Alerts",
    description: "Be first to know when new laundromats hit the market",
    successTitle: "You're on the List!",
    successDescription: "We'll notify you when new deals match your criteria.",
    buttonText: "Get Deal Alerts",
    source: "marketplace_exit_intent",
    leadMagnet: "deal_alerts"
  } : variant === "upgrade" ? {
    badge: "Pro Membership",
    title: "Explore WashBizHub Pro",
    description: `Get full access to all professional tools — from $${TIERS.pro.monthlyPrice}/mo`,
    successTitle: "Welcome to Pro!",
    successDescription: "Check your email for next steps to activate your account.",
    buttonText: "Learn More",
    source: "exit_intent_upgrade",
    leadMagnet: "pro_info"
  } : variant === "startup_checklist" ? {
    badge: "Free Download",
    title: "Get the Free Laundromat Due Diligence Scorecard",
    description: "The 47-point checklist used by professional laundromat buyers to avoid costly mistakes. Download free, no credit card.",
    successTitle: "Check Your Email!",
    successDescription: "Your Due Diligence Scorecard is on its way. Takes 2 minutes to arrive.",
    buttonText: "Send Me the Free Scorecard",
    source: "exit_intent_checklist",
    leadMagnet: "startup_checklist"
  } : variant === "checklist" ? {
    badge: "Free Download",
    title: "Get the Free Laundromat Due Diligence Scorecard",
    description: "The 47-point checklist used by professional laundromat buyers to avoid costly mistakes. Download free, no credit card.",
    successTitle: "Check Your Email!",
    successDescription: "Your Due Diligence Scorecard is on its way. Takes 2 minutes to arrive.",
    buttonText: "Send Me the Free Scorecard",
    source: "exit_intent_checklist",
    leadMagnet: "startup_checklist"
  } : variant === "acquisition_memo" ? {
    badge: "Wait — Free Verdict",
    title: "Get the Executive Verdict for any address — free",
    description: "Drop in the address you're considering. We'll email you the BUY / PASS / NEGOTIATE verdict and the SDE-multiplier offer cap — the first two sections of the $129 memo, generated free from real CLEANBI data.",
    successTitle: "Sent — Check Your Inbox",
    successDescription: "Your free Executive Verdict is on its way. Then if you want the other 12 sections, you'll know exactly what you're paying for.",
    buttonText: "Email Me the Free Verdict",
    source: "exit_intent_acquisition_memo",
    leadMagnet: "acquisition_memo_verdict"
  } : variant === "cheat_sheet" ? {
    badge: "Free Cheat Sheet",
    title: "Free Dexter & Speed Queen Error Code Cheat Sheet",
    description: "Every error code, every fix, one printable PDF. Tape it to the wall behind your machines and stop guessing at 2am service calls.",
    successTitle: "Check Your Inbox",
    successDescription: "Your cheat sheet is on its way. Print it, laminate it, save a tech call.",
    buttonText: "Email Me the Cheat Sheet",
    source: "exit_intent_cheat_sheet",
    leadMagnet: "error_code_cheat_sheet"
  } : variant === "cleanbi" ? {
    badge: "Wait — Better Deal",
    title: "Score 3 addresses for $99 ($33 each)",
    description: "Most buyers run 3+ addresses before they commit. The Explorer 3-pack at $99 saves $48 vs. buying singles. Credits never expire.",
    successTitle: "Sent — Check Your Inbox",
    successDescription: "We emailed you the 3-pack details and a starter playbook on how serious buyers use the 17-factor breakdown.",
    buttonText: "Email Me the 3-Pack Offer",
    source: "cleanbi_preview",
    leadMagnet: "cleanbi_explorer_pack"
  } : {
    badge: "Weekly Market Intel",
    title: "Get the Hood Report for any ZIP — free",
    description: "Drop in the address you're scouting and we'll email you the weekly Hood Report — competitor moves, listing prices, market trends for that ZIP. Free, no card. Score the address itself in our Explorer anytime.",
    successTitle: "Check Your Inbox",
    successDescription: "Your first Hood Report is on its way. New issue arrives every Friday.",
    buttonText: "Email Me the Hood Report",
    source: "exit_intent_default",
    leadMagnet: "hood_report"
  };

  const hasBeenShown = useCallback(() => {
    try {
      const store = usesSessionStorage ? sessionStorage : localStorage;
      return store.getItem(storageKey) === "true";
    } catch {
      return false;
    }
  }, [storageKey, usesSessionStorage]);

  const markAsShown = useCallback(() => {
    try {
      const store = usesSessionStorage ? sessionStorage : localStorage;
      store.setItem(storageKey, "true");
    } catch {
      // storage not available
    }
  }, [storageKey, usesSessionStorage]);

  const subscribeMutation = useMutation({
    mutationFn: async (data: { email: string; firstName: string; address?: string }) => {
      // Cheat-sheet variant — routes to /api/lead-capture with the
      // dedicated source so the server fires the cheat-sheet email
      // (server/email/error-code-cheat-sheet.ts) and enrolls the lead in
      // attribution + the source-mapped welcome drip.
      if (variant === "cheat_sheet") {
        return apiRequest("POST", "/api/lead-capture", {
          email: data.email,
          source: "exit_intent_cheat_sheet",
          sourceUrl: typeof window !== "undefined" ? window.location.pathname : "/",
          clientId: getClientId(),
        });
      }
      // The cleanbi variant routes to the dedicated CLEANBI lead-capture
      // endpoint so the user is enrolled in the 5-email CLEANBI nurture
      // track instead of the general welcome drip.
      if (variant === "cleanbi") {
        return apiRequest("POST", "/api/cleanbi/lead-capture", {
          email: data.email,
          firstName: data.firstName,
          source: "cleanbi_preview_exit",
          clientId: getClientId(),
        });
      }
      // Default variant with an address: route to /api/lead-capture so the
      // submission lands in the CLEANBI-aware track with the address stamped
      // into sourceUrl. (Endpoint accepts {email, address} per
      // server/routes/newsletter-email.ts.)
      if (variant === "default" && data.address && data.address.trim().length > 0) {
        return apiRequest("POST", "/api/lead-capture", {
          email: data.email,
          address: data.address.trim(),
          clientId: getClientId(),
        });
      }
      // Acquisition memo exit-intent: route to /api/lead-capture with an
      // explicit source override so the subscriber is enrolled in the
      // dedicated ACQUISITION_MEMO_DRIP — not the generic cleanbi_lead_gate
      // or welcome track. lead-capture also enrolls in the drip immediately
      // (newsletter/subscribe does not), so we always want lead-capture here.
      if (variant === "acquisition_memo") {
        return apiRequest("POST", "/api/lead-capture", {
          email: data.email,
          ...(data.address && data.address.trim().length > 0 ? { address: data.address.trim() } : {}),
          source: "acquisition_memo_verdict",
          sourceUrl: typeof window !== "undefined" ? window.location.pathname : "/acquisition-memo-landing",
          clientId: getClientId(),
        });
      }
      return apiRequest("POST", "/api/newsletter/subscribe", {
        email: data.email,
        firstName: data.firstName,
        primaryIndustry: "laundromat",
        industries: ["laundromat"],
        source: content.source,
        leadMagnet: content.leadMagnet,
        clientId: getClientId(),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      if (email) markLeadCaptured(email);
      toast({
        title: "Success! Check your inbox",
        description: variant === "marketplace" 
          ? "You'll receive early deal alerts before they hit the market." 
          : variant === "cheat_sheet"
            ? "Your Dexter & Speed Queen error code cheat sheet is on the way."
            : "Check your email for your welcome guide and next steps.",
      });
      setTimeout(() => {
        handleClose();
      }, 2500);
    },
    onError: (error: Error) => {
      if (error?.message?.includes("already subscribed")) {
        setSubmitted(true);
        if (email) markLeadCaptured(email);
        toast({
          title: "You're already subscribed!",
          description: variant === "marketplace"
            ? "You're already on the early deal alerts list."
            : "Access your free CLEANBI grade anytime from our site.",
        });
        setTimeout(() => {
          handleClose();
        }, 2000);
      } else {
        toast({
          title: "Something went wrong",
          description: "Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSubmitted(false);
    setEmail("");
    setFirstName("");
    setAddress("");
  }, []);

  const handleDismiss = useCallback(() => {
    markAsShown();
    handleClose();
  }, [markAsShown, handleClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    subscribeMutation.mutate({ email, firstName, address });
    markAsShown();
  };

  useEffect(() => {
    if (!enabled || hasBeenShown()) return;

    let timeout: NodeJS.Timeout | null = null;
    let hasTriggered = false;

    const handleMouseLeave = (e: MouseEvent) => {
      if (hasTriggered) return;
      
      // Trigger when mouse moves toward the top of the viewport (browser chrome)
      if (e.clientY <= 5 && e.relatedTarget === null) {
        hasTriggered = true;
        timeout = setTimeout(() => {
          if (!hasBeenShown()) {
            setIsOpen(true);
            markAsShown();
          }
        }, 100);
      }
    };

    // Add a small delay before enabling exit intent detection
    const enableTimeout = setTimeout(() => {
      document.addEventListener("mouseleave", handleMouseLeave);
    }, delay);

    return () => {
      clearTimeout(enableTimeout);
      if (timeout) clearTimeout(timeout);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enabled, delay, hasBeenShown, markAsShown]);

  // Force-trigger path: opens immediately when parent flips `forceTrigger` true
  // (e.g. anonymous user hits CLEANBI quota=0). Respects the per-storage-key
  // "already shown" guard so we don't pester returning visitors.
  useEffect(() => {
    if (!enabled || !forceTrigger || hasBeenShown()) return;
    setIsOpen(true);
    markAsShown();
  }, [enabled, forceTrigger, hasBeenShown, markAsShown]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleDismiss()}>
      <DialogContent 
        className={`sm:max-w-md ${variant === "upgrade" ? "border-[#C8A661]/50" : ""} ${variant === "cheat_sheet" ? "bg-[hsl(var(--navy-900))] text-white border-2 border-[hsl(var(--gold-500))]" : ""}`}
        data-testid="exit-intent-modal"
      >
        {submitted ? (
          <div className="py-10 text-center" data-testid="exit-intent-success">
            <VisuallyHidden><DialogTitle>{content.successTitle}</DialogTitle></VisuallyHidden>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${variant === "cheat_sheet" ? "bg-[hsl(var(--gold-500))]/15 border border-[hsl(var(--gold-500))]/40" : "bg-emerald-100 dark:bg-emerald-900/30"}`}>
              {variant === "cheat_sheet" ? (
                <Download className="w-8 h-8 text-[hsl(var(--gold-400))]" />
              ) : (
                <TrendingUp className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              )}
            </div>
            <h3 className={`text-xl font-semibold mb-2 ${variant === "cheat_sheet" ? "text-white" : "text-foreground"}`}>{content.successTitle}</h3>
            <p className={variant === "cheat_sheet" ? "text-white/70" : "text-muted-foreground"}>{content.successDescription}</p>
          </div>
        ) : (
          <>
            <DialogHeader className="space-y-3">
              {variant === "cheat_sheet" && (
                <div className="flex justify-center -mt-2 mb-1">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[hsl(var(--gold-500))]/15 border border-[hsl(var(--gold-500))]/40">
                    <Wrench className="w-7 h-7 text-[hsl(var(--gold-400))]" />
                  </div>
                </div>
              )}
              <div className="inline-flex justify-center">
                <Badge className={`${variant === "upgrade" 
                  ? "bg-[#C8A661] text-white" 
                  : variant === "cheat_sheet"
                    ? "bg-[hsl(var(--gold-500))] text-[hsl(var(--navy-900))] border-0"
                    : "bg-[hsl(var(--accent))]/10 text-[hsl(var(--accent))]"} px-3 py-1`}>
                  {variant === "upgrade" && <Gift className="w-3 h-3 mr-1" />}
                  {variant === "cheat_sheet" && <Download className="w-3 h-3 mr-1" />}
                  {content.badge}
                </Badge>
              </div>
              <DialogTitle className={`text-xl font-semibold text-center ${variant === "cheat_sheet" ? "text-white" : ""}`} data-testid="text-exit-intent-headline">
                {content.title}
              </DialogTitle>
              <DialogDescription className={`text-center ${variant === "cheat_sheet" ? "text-white/70" : ""}`} data-testid="text-exit-intent-subheadline">
                {content.description}
              </DialogDescription>
              
              {variant === "upgrade" && (
                <div className="flex justify-center gap-4 pt-2">
                  {TRUST_BADGES.map((badge, i) => (
                    <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                      <badge.icon className="w-3 h-3 text-[#C8A661]" />
                      <span>{badge.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {/* Address field — default variant only. The lead magnet is
                  the location-grade so we ask for the address up-front so the
                  email arrives with real value. Other variants (marketplace,
                  upgrade, checklist, cleanbi) keep the prior firstName field. */}
              {variant === "cheat_sheet" ? null : variant === "default" || variant === "acquisition_memo" ? (
                <div className="space-y-2">
                  <Label htmlFor="exit-address" className="text-sm font-medium">
                    {variant === "acquisition_memo" ? "Address you want analyzed" : "Address you're scouting"} <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <Input
                      id="exit-address"
                      placeholder="123 Main St, Brooklyn, NY"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="h-11 pl-9"
                      data-testid="input-exit-intent-address"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="exit-firstName" className="text-sm font-medium">
                    First Name
                  </Label>
                  <Input
                    id="exit-firstName"
                    placeholder="Your first name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-11"
                    data-testid="input-exit-intent-firstname"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="exit-email" className={`text-sm font-medium ${variant === "cheat_sheet" ? "text-white/80" : ""}`}>
                  Email Address <span className={variant === "cheat_sheet" ? "text-white/50" : "text-muted-foreground"}>*</span>
                </Label>
                <Input
                  id="exit-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`h-11 ${variant === "cheat_sheet" ? "bg-white/5 border-white/20 text-white placeholder:text-white/40 focus-visible:ring-[hsl(var(--gold-500))]" : ""}`}
                  data-testid="input-exit-intent-email"
                />
              </div>

              <Button
                type="submit"
                className={`w-full h-12 font-semibold ${variant === "upgrade" 
                  ? "bg-[#C8A661] text-white" 
                  : variant === "cheat_sheet"
                    ? "bg-[hsl(var(--gold-500))] text-[hsl(var(--navy-900))] hover:bg-[hsl(var(--gold-400))]"
                    : "bg-[hsl(var(--accent))] text-white"}`}
                disabled={subscribeMutation.isPending}
                data-testid="button-exit-intent-submit"
              >
                {subscribeMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {variant === "upgrade" && <Sparkles className="w-4 h-4 mr-2" />}
                    {variant === "cheat_sheet" && <Download className="w-4 h-4 mr-2" />}
                    {content.buttonText}
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={handleDismiss}
                className={`w-full text-sm transition-colors py-2 ${variant === "cheat_sheet" ? "text-white/50 hover:text-white/80" : "text-muted-foreground hover:text-foreground"}`}
                data-testid="button-exit-intent-dismiss"
              >
                No thanks
              </button>

              <p className={`text-xs text-center ${variant === "cheat_sheet" ? "text-white/50" : "text-muted-foreground"}`}>
                {variant === "upgrade" 
                  ? "Learn more about our professional tools. No spam."
                  : variant === "cheat_sheet"
                    ? "Printable PDF delivered instantly. No spam, unsubscribe anytime."
                    : "Instant access to location intelligence. No spam, unsubscribe anytime."}
              </p>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ExitIntentModal;
