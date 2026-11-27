import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag, Hammer, Wrench, FileSignature, Store,
  ArrowRight, ArrowLeft, ClipboardCheck, Banknote, Sparkles, MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import heroFabricBg from '@assets/AdobeStock_711286802_1765733834364.webp';

const ONBOARDING_STORAGE_KEY = 'hasSeenOnboarding';
const INTENT_KIND_KEY = 'wbh_intent_kind';

const navy = '#09152B';
const gold = '#C8A661';

/**
 * OnboardingFlow — the single, canonical first-visit wizard.
 *
 * It asks ONE question — "What are you here to do?" — and routes the user
 * straight into the right tool, prefilled with their `kind`. That `kind`
 * (acquisition | new-build | retool | lease | operate) is the same dimension
 * the Consultation advisor and Deal Room use, so the answer given here feeds
 * the whole platform.
 *
 * For the two kinds whose entry tool reads an `address` query param
 * (acquisition -> cleanbi-explorer, lease -> lease-grader) it adds a second
 * micro-step that captures the address, so the user lands mid-analysis with
 * momentum instead of an empty form. Every other kind routes in one tap.
 *
 * Styled to match the homepage hero (navy + fabric texture + gold), so the
 * first thing a visitor sees feels as premium as the landing page. Works for
 * anonymous visitors; the choice is persisted to localStorage so a later signup
 * loses nothing. Replaces the old 6-step persona picker AND the orphaned
 * WelcomeWizard tour.
 */

type Kind = 'acquisition' | 'new-build' | 'retool' | 'lease' | 'operate';

interface IntentOption {
  kind: Kind;
  icon: typeof Store;
  title: string;
  desc: string;
  /** Where the user lands — the entry point of the gauntlet for that kind. */
  href: string;
  /** Marketing flag — surfaces a "Most popular" pill. */
  popular?: boolean;
  /** When set, show a second step to capture an address the tool can prefill. */
  address?: {
    title: string;
    placeholder: string;
    cta: string;
  };
}

const INTENTS: IntentOption[] = [
  {
    kind: 'acquisition',
    icon: ShoppingBag,
    title: 'Buy a laundromat',
    desc: 'Find and pressure-test a deal before you wire a dollar.',
    href: '/cleanbi-explorer',
    popular: true,
    address: {
      title: "Where's the property?",
      placeholder: '123 Main St, City, State',
      cta: 'Score this location',
    },
  },
  {
    kind: 'new-build',
    icon: Hammer,
    title: 'Build one from scratch',
    desc: 'Plan a new build — location, equipment, costs, and ramp.',
    href: '/laundromat-planner',
  },
  {
    kind: 'retool',
    icon: Wrench,
    title: 'Upgrade my equipment',
    desc: 'Model the payback on new machines before you buy.',
    href: '/retool-calculator',
  },
  {
    kind: 'lease',
    icon: FileSignature,
    title: 'Sign or renew a lease',
    desc: 'Grade a lease, catch the traps, keep your leverage.',
    href: '/lease-grader',
    address: {
      title: "What's the address on the lease?",
      placeholder: '123 Main St, City, State',
      cta: 'Grade this lease',
    },
  },
  {
    kind: 'operate',
    icon: Store,
    title: 'Run my store better',
    desc: 'Pricing, WDF, staffing, and live valuation in one place.',
    href: '/my-laundromat',
  },
];

const DEEP_TOOLS = [
  { icon: ClipboardCheck, label: 'Am I SBA-ready?', href: '/sba-readiness' },
  { icon: Banknote, label: 'Match me with funding', href: '/funding-matcher' },
];

interface OnboardingFlowProps {
  forceOpen?: boolean;
  onComplete?: () => void;
}

export function OnboardingFlow({ forceOpen = false, onComplete }: OnboardingFlowProps) {
  const [location, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<'goal' | 'address'>('goal');
  const [selected, setSelected] = useState<IntentOption | null>(null);
  const [address, setAddress] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
      return;
    }
    // Social-share asset page must render clean for screenshots/downloads.
    if (location === '/cleanbi-share') return;
    try {
      if (!localStorage.getItem(ONBOARDING_STORAGE_KEY)) {
        setIsOpen(true);
      }
    } catch (error) {
      console.warn('Failed to check onboarding status:', error);
    }
  }, [forceOpen, location]);

  useEffect(() => {
    if (step === 'address') {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [step]);

  const markSeen = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch (error) {
      console.warn('Failed to save onboarding status:', error);
    }
  };

  const persistKind = (kind: Kind) => {
    try {
      localStorage.setItem(INTENT_KIND_KEY, kind);
    } catch (error) {
      console.warn('Failed to persist intent:', error);
    }
  };

  const close = () => {
    setIsOpen(false);
    onComplete?.();
  };

  const handleSkip = () => {
    markSeen();
    close();
  };

  const go = (href: string) => {
    markSeen();
    close();
    setLocation(href);
  };

  const handlePick = (intent: IntentOption) => {
    persistKind(intent.kind);
    if (intent.address) {
      setSelected(intent);
      setAddress('');
      setStep('address');
      return;
    }
    go(`${intent.href}?kind=${intent.kind}`);
  };

  const handleAddressSubmit = () => {
    if (!selected) return;
    const trimmed = address.trim();
    const suffix = trimmed ? `&address=${encodeURIComponent(trimmed)}` : '';
    go(`${selected.href}?kind=${selected.kind}${suffix}`);
  };

  const handleBack = () => {
    setSelected(null);
    setStep('goal');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleSkip()}>
      <DialogContent
        className="max-w-lg p-0 overflow-hidden border-0 text-white"
        style={{ background: navy }}
        data-testid="dialog-onboarding"
      >
        <DialogTitle className="sr-only">What brings you to WashBizHub?</DialogTitle>
        <DialogDescription className="sr-only">
          Pick what you're here to do and we'll take you straight to the right tool, prefilled for you.
        </DialogDescription>

        {/* Hero-matched texture + gradient wash */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: `url(${heroFabricBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, rgba(9,21,43,0.94) 0%, rgba(9,21,43,0.9) 50%, rgba(9,21,43,0.95) 100%)' }}
        />

        <div className="relative">
          {/* Header */}
          <div className="px-6 pt-8 pb-5 text-center">
            <div
              className="w-14 h-14 mx-auto rounded-md flex items-center justify-center mb-4 ring-1"
              style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'transparent', boxShadow: 'none', ['--tw-ring-color' as any]: 'rgba(200,166,97,0.45)' }}
            >
              <Sparkles className="w-7 h-7" style={{ color: gold }} />
            </div>
            <AnimatePresence mode="wait">
              {step === 'goal' ? (
                <motion.div
                  key="goal-head"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <h2 className="text-2xl font-bold text-white tracking-tight" data-testid="text-welcome-title">
                    What are you here to do?
                  </h2>
                  <p className="text-white/70 mt-1.5 text-sm leading-relaxed max-w-sm mx-auto">
                    Self-service professional consulting for laundromats. Pick your goal — we'll take you straight to the right tool.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="address-head"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <h2 className="text-2xl font-bold text-white tracking-tight" data-testid="text-address-title">
                    {selected?.address?.title}
                  </h2>
                  <p className="text-white/70 mt-1.5 text-sm leading-relaxed max-w-sm mx-auto">
                    Drop in the address and we'll start the analysis the moment you land. You can skip this if you'd rather explore first.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Body */}
          <div className="px-6 pb-6">
            <AnimatePresence mode="wait">
              {step === 'goal' ? (
                <motion.div
                  key="goal-body"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="space-y-2">
                    {INTENTS.map((intent, index) => {
                      const Icon = intent.icon;
                      return (
                        <motion.button
                          key={intent.kind}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.04 }}
                          onClick={() => handlePick(intent)}
                          className="group w-full flex items-center gap-3 p-3.5 rounded-md text-left border hover-elevate active-elevate-2"
                          style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.08)' }}
                          data-testid={`intent-${intent.kind}`}
                        >
                          <div
                            className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0"
                            style={{ background: 'rgba(200,166,97,0.15)' }}
                          >
                            <Icon className="w-5 h-5" style={{ color: gold }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-sm text-white">{intent.title}</h3>
                              {intent.popular && (
                                <Badge
                                  className="border-0 no-default-hover-elevate"
                                  style={{ background: 'rgba(200,166,97,0.18)', color: gold }}
                                  data-testid={`badge-popular-${intent.kind}`}
                                >
                                  Most popular
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-white/55 mt-0.5">{intent.desc}</p>
                          </div>
                          <ArrowRight
                            className="w-4 h-4 text-white/30 flex-shrink-0 transition-colors group-hover:text-[#C8A661]"
                          />
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="mt-5 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                    <p className="text-xs text-white/50 mb-2">Just need financing?</p>
                    <div className="flex flex-wrap gap-2">
                      {DEEP_TOOLS.map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <Button
                            key={tool.href}
                            variant="outline"
                            size="sm"
                            onClick={() => go(tool.href)}
                            className="border-white/20 bg-white/5 text-white/90"
                            data-testid={`deeptool-${tool.href.replace(/\//g, '')}`}
                          >
                            <Icon className="w-3.5 h-3.5 mr-1.5" />
                            {tool.label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs text-white/50">Free to start. No signup required.</span>
                    <button
                      onClick={handleSkip}
                      className="text-xs text-white/50 hover:text-white transition-colors"
                      data-testid="button-skip-onboarding"
                    >
                      Skip — I'll find my own way
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="address-body"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <Input
                      ref={inputRef}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddressSubmit();
                      }}
                      placeholder={selected?.address?.placeholder}
                      className="pl-9 h-11 bg-white border-0 text-gray-900 placeholder:text-gray-400"
                      data-testid="input-onboarding-address"
                    />
                  </div>

                  <Button
                    className="w-full mt-3 h-11 font-bold border-0"
                    style={{ background: gold, color: navy }}
                    onClick={handleAddressSubmit}
                    data-testid="button-address-submit"
                  >
                    {selected?.address?.cta}
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>

                  <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
                    <button
                      onClick={handleBack}
                      className="inline-flex items-center text-xs text-white/50 hover:text-white transition-colors"
                      data-testid="button-address-back"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                      Back
                    </button>
                    <button
                      onClick={handleAddressSubmit}
                      className="text-xs text-white/50 hover:text-white transition-colors"
                      data-testid="button-address-skip"
                    >
                      Skip — just open the tool
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default OnboardingFlow;
