import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/hooks/useAuth";

export type ConversionTool =
  | "cleanbi_analysis"
  | "calculator"
  | "service_guy_ai"
  | "blog_read"
  | "listing_view"
  | "valuation"
  | "roi_calculator"
  | "widget_preview";

export interface ConversionEvent {
  tool: ConversionTool;
  context?: string;
  value?: string;
  timestamp: number;
}

interface SmartUpgradeConfig {
  title: string;
  description: string;
  /**
   * @deprecated 2026-05 — the actual CTA label/price now comes from
   * `getNextCTA(state)` in `shared/next-cta.ts`. This field is kept only as a
   * fallback for legacy callers; the UpgradePrompt modal renders <NextCTA />
   * and ignores this string.
   */
  cta?: string;
  urgency?: string;
}

// Context-aware headlines for the feature-gate modal. Prices and CTA labels
// were removed 2026-05 — those are now computed server-side per user via
// /api/me/next-cta. See shared/next-cta.ts for the funnel doctrine.
const UPGRADE_CONFIGS: Record<ConversionTool, SmartUpgradeConfig> = {
  cleanbi_analysis: {
    title: "Unlock the Full CLEANBI™ Report",
    description: "You've seen the grade — Pro members get all 17 factors, competitor map, revenue projections, and downloadable PDF reports.",
  },
  calculator: {
    title: "Save & Export Your Calculations",
    description: "Upgrade to save unlimited calculation scenarios, export to PDF, and access all 80+ professional calculators with no limits.",
  },
  service_guy_ai: {
    title: "Full Service Guy AI Access",
    description: "Upgrade to save diagnostic history, export repair reports as PDFs, track repair tickets, and get predictive maintenance schedules.",
  },
  blog_read: {
    title: "Go Beyond the Blog",
    description: "Members get access to premium courses, step-by-step playbooks, video training, and the complete Laundromat Bible — 300+ pages.",
  },
  listing_view: {
    title: "Full Listing Intelligence",
    description: "Upgrade to see estimated revenue, CLEANBI location score, equipment condition details, and direct seller contact for every listing.",
  },
  valuation: {
    title: "Professional Valuation Reports",
    description: "Save your valuation as a shareable PDF, run unlimited comparisons, and access the full What-If scenario modeling engine.",
  },
  roi_calculator: {
    title: "Save & Compare ROI Scenarios",
    description: "Pro members save unlimited ROI models, compare side-by-side, and export as PDFs for lenders and business plans.",
  },
  widget_preview: {
    title: "Embed CLEANBI on Your Site",
    description: "Generate your API key, embed the CLEANBI widget on your broker site or listing page, and track usage across all your embeds.",
  },
};

const STORAGE_KEY = "wbh_conversion_v2";
const MIN_COOLDOWN_MS = 90_000; // 90 seconds between prompts
const TRIGGER_AFTER = 2; // Show prompt after N free interactions

interface StoredState {
  events: ConversionEvent[];
  lastPromptAt: number;
  dismissedUntil: number;
  totalUpgradeViews: number;
}

interface ConversionContextValue {
  trackInteraction: (tool: ConversionTool, context?: string, value?: string) => void;
  showUpgradePrompt: (tool?: ConversionTool, force?: boolean) => void;
  dismissPrompt: (durationMs?: number) => void;
  isPromptVisible: boolean;
  currentConfig: SmartUpgradeConfig | null;
  interactionCount: number;
  upgradeBarVisible: boolean;
  setUpgradeBarVisible: (v: boolean) => void;
}

const ConversionContext = createContext<ConversionContextValue | null>(null);

function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { events: [], lastPromptAt: 0, dismissedUntil: 0, totalUpgradeViews: 0 };
    return JSON.parse(raw);
  } catch {
    return { events: [], lastPromptAt: 0, dismissedUntil: 0, totalUpgradeViews: 0 };
  }
}

function saveState(state: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function ConversionProvider({ children }: { children: React.ReactNode }) {
  const { tier } = useSubscription();
  const { user } = useAuth();
  const [isPromptVisible, setIsPromptVisible] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<SmartUpgradeConfig | null>(null);
  const [interactionCount, setInteractionCount] = useState(0);
  const [upgradeBarVisible, setUpgradeBarVisible] = useState(false);
  const stateRef = useRef<StoredState>(loadState());

  const isPaidUser = tier && tier !== "free";

  useEffect(() => {
    const stored = loadState();
    stateRef.current = stored;
    setInteractionCount(stored.events.length);
  }, []);

  const showUpgradePrompt = useCallback((tool?: ConversionTool, force = false) => {
    if (isPaidUser) return;
    const now = Date.now();
    const state = stateRef.current;
    if (!force && now < state.dismissedUntil) return;
    if (!force && now - state.lastPromptAt < MIN_COOLDOWN_MS) return;

    const config = tool ? UPGRADE_CONFIGS[tool] : UPGRADE_CONFIGS.cleanbi_analysis;
    setCurrentConfig(config);
    setIsPromptVisible(true);

    const nextState: StoredState = {
      ...state,
      lastPromptAt: now,
      totalUpgradeViews: state.totalUpgradeViews + 1,
    };
    stateRef.current = nextState;
    saveState(nextState);
  }, [isPaidUser]);

  const trackInteraction = useCallback((tool: ConversionTool, context?: string, value?: string) => {
    if (isPaidUser) return;
    const event: ConversionEvent = { tool, context, value, timestamp: Date.now() };
    const state = stateRef.current;
    const updatedEvents = [...state.events, event].slice(-50);
    const nextState: StoredState = { ...state, events: updatedEvents };
    stateRef.current = nextState;
    saveState(nextState);
    setInteractionCount(updatedEvents.length);

    if (updatedEvents.length >= TRIGGER_AFTER) {
      const now = Date.now();
      if (now > state.dismissedUntil && now - state.lastPromptAt > MIN_COOLDOWN_MS) {
        setTimeout(() => showUpgradePrompt(tool), 800);
      }
    }

    if (updatedEvents.length >= 1 && !upgradeBarVisible) {
      setUpgradeBarVisible(true);
    }
  }, [isPaidUser, showUpgradePrompt, upgradeBarVisible]);

  const dismissPrompt = useCallback((durationMs = 1_800_000) => {
    setIsPromptVisible(false);
    const state = stateRef.current;
    const nextState: StoredState = { ...state, dismissedUntil: Date.now() + durationMs };
    stateRef.current = nextState;
    saveState(nextState);
  }, []);

  return (
    <ConversionContext.Provider value={{
      trackInteraction,
      showUpgradePrompt,
      dismissPrompt,
      isPromptVisible,
      currentConfig,
      interactionCount,
      upgradeBarVisible,
      setUpgradeBarVisible,
    }}>
      {children}
    </ConversionContext.Provider>
  );
}

export function useConversion() {
  const ctx = useContext(ConversionContext);
  if (!ctx) throw new Error("useConversion must be used inside ConversionProvider");
  return ctx;
}

export function useSafeConversion() {
  return useContext(ConversionContext);
}
