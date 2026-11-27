import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import {
  Menu, X, LogOut, Building2, ChevronDown, LayoutDashboard,
  Calculator, Target, FileText, MapPin, Search,
  DollarSign, BookOpen, Users,
  TrendingUp, Package, GraduationCap, Bot,
  Zap, Sparkles, BarChart3, ScanLine,
  Star, Layers, MessageSquare,
  Tag, Settings,
  Coins, ArrowRight, Crown, Activity, Handshake,
} from "lucide-react";
import { GlobalSearch } from "@/components/GlobalSearch";
import { trackEvent } from "@/lib/analytics";
import { CreditPopover } from "@/components/CreditPopover";
import logoFull from "@assets/wbh-logo-horizontal.png";
import type { LucideIcon } from "lucide-react";


interface DropdownItem {
  href: string;
  label: string;
  desc?: string;
  icon: LucideIcon;
  highlight?: boolean;
  external?: boolean;
  isNew?: boolean;
  /** Flagship-of-the-section flag. Renders a "Start here" pill next to the
   *  label so first-time visitors know which of N items in a dropdown is
   *  the doorway tool (CLEANBI Explorer for Acquisitions, etc.). */
  startHere?: boolean;
  /** Optional subgroup label. When ANY item in a dropdown has a group,
   *  the left-column rendering switches from a flat 2-col grid to stacked
   *  subgroups with subheaders (used by "Insights" → Learn + Connect). */
  group?: string;
  /** Hide this item from guests; only render when isAuthenticated.
   *  May 2026 IA refocus — keeps secondary tools (free calculators,
   *  classifieds, equipment hubs) out of the guest-facing nav so the
   *  Operations dropdown reads as a Pro-owner sales pitch instead of a
   *  buffet of free utilities. Signed-in users still see everything. */
  signedInOnly?: boolean;
}

interface JourneyCallout {
  eyebrow: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  external?: boolean;
  proof?: string;
}

interface NavDropdown {
  label: string;
  icon: LucideIcon;
  tagline: string;
  items: DropdownItem[];
  callout: JourneyCallout;
  seeAllHref: string;
  seeAllLabel: string;
  /** Optional bottom-strip Pro upsell. Renders below the grid as a thin
   *  monetization line — doubles every dropdown as a soft sales surface
   *  without polluting the IA. Omit for Insights (no Pro pitch fits there). */
  proCta?: { label: string; href: string };
}

// ─────────────────────────────────────────────────────────────────────────────
// May 2026 IA — Consulting-tone Three Paths + Insights
//
// Top-level labels use professional consulting language (not the prior
// hunter-vibe "Hunter / Closer / Operator / Learn"). The IA is still
// workflow-oriented — each path matches what the user is doing RIGHT NOW —
// but the framing is now site-selection / underwriting / operations / insights.
//
//   ACQUISITIONS → Find, score, and qualify deals       (search, score, qualify)
//   UNDERWRITING → Analyze, finance, and close          (analyze, finance, close)
//   OPERATIONS   → Run, fix, grow, and exit             (operator OS)
//   INSIGHTS     → Doctrine, research, courses, advisory
//
// Forum + Jobs Board are intentionally HIDDEN from nav (pages remain live for
// SEO/backlinks). Sell-side surfaces (List Your Laundromat, List Equipment,
// Classifieds) live under Operations since sellers ARE operators. Acquisition
// Memo + Valuation Calc live under Underwriting (one canonical home).
// ─────────────────────────────────────────────────────────────────────────────
const NAV_DROPDOWNS: NavDropdown[] = [
  {
    label: "Acquisitions",
    icon: Search,
    tagline: "Find, score, and qualify deals — site selection done right",
    seeAllHref: "/for-buyers",
    seeAllLabel: "See the full Buyer Path",
    items: [
      { href: "/cleanbi-explorer",    label: "CLEANBI Explorer",       desc: "Is this address a money pit? Free 17-factor grade in 30 seconds.", icon: Target, highlight: true, startHere: true },
      { href: "/deals",               label: "Deal Room",              desc: "Your saved targets — score, valuation, equipment, memo & SBA in one place", icon: TrendingUp, highlight: true },
      { href: "/cleanbi-map",         label: "Laundromat Map",         desc: "Visual search — heatmap, drive-time, market tour",             icon: Layers,    highlight: true, isNew: true },
      { href: "/laundromat-listings", label: "Browse Listings",        desc: "Marketplace of laundromats for sale",                          icon: Building2, highlight: true },
      { href: "/deal-alerts",         label: "Deal Alerts",            desc: "Pro: get emailed when a listing matches your buy box",         icon: Zap },
      { href: "/analyze-listing",     label: "Analyze Any Listing",    desc: "Paste a URL or flyer — get a real score in seconds",           icon: ScanLine },
      { href: "/hood",                label: "Hood Report",            desc: "Live market pulse for any ZIP — free, weekly digest",          icon: MapPin },
      { href: "/laundromat-planner",  label: "New Build Planner",      desc: "Greenfield — location, equipment, costs & projections",        icon: Sparkles },
    ],
    callout: {
      eyebrow: "New here?",
      title: "Start your Buyer Path",
      desc: "A guided 7-step journey from criteria to closing.",
      cta: "Open the path",
      href: "/for-buyers",
      proof: "Used by 12,000+ first-time buyers",
    },
    proCta: { label: "Unlimited CLEANBI scans + Deal Alerts — Pro $149/mo", href: "/pricing" },
  },
  {
    label: "Underwriting",
    icon: Target,
    tagline: "Analyze, finance, and close — investment-grade deliverables",
    seeAllHref: "/acquisition-memo",
    seeAllLabel: "See the Acquisition Memo",
    items: [
      { href: "/acquisition-memo",     label: "Acquisition Memo",      desc: "15-section investor-grade memo · $129 · 2 min",                 icon: BookOpen,   highlight: true },
      { href: "/sba-lender-pack",      label: "SBA Lender Pack",       desc: "Bank-ready loan packet · 5-yr proforma + DSCR · $179",         icon: DollarSign, highlight: true },
      { href: "/buyer-bundle",         label: "Buyer Bundle",          desc: "Memo + SBA Pack — same address, one checkout · $249 (save $59)", icon: Coins,    highlight: true },
      { href: "/simulator",            label: "Deal Simulator",        desc: "Watch a year of cash flow run · DCF, DSCR, IRR · 10 sec",      icon: Activity },
      { href: "/lease-grader",         label: "Lease Analysis",        desc: "Grade the lease before you sign — red flags, rent escalators", icon: FileText },
      { href: "/valuation-calculator", label: "Valuation Calculator",  desc: "Real asking-price range in 2 minutes — free",                  icon: BarChart3 },
      { href: "/funding",              label: "Financing & Loans",     desc: "SBA, equipment, working capital, bridge & 8 more — one hub",   icon: DollarSign },
      { href: "/vendors",              label: "Resource Index",        desc: "Vetted partners — lenders, equipment, insurance & more",       icon: Handshake },
      { href: "/calculators",          label: "Financial Calculators", desc: "ROI, valuation, cash flow & 80+ tools",                        icon: Calculator },
    ],
    callout: {
      eyebrow: "Save $59 · Most popular",
      title: "Buyer Bundle — Memo + SBA Pack",
      desc: "Both deliverables for the same address. One checkout. Hand the bank a loan packet and yourself an investment-grade memo.",
      cta: "Get the bundle",
      href: "/buyer-bundle",
      proof: "$249 · saves $59 vs buying separately",
    },
    proCta: { label: "Unlimited Memos + SBA Packs — Pro $149/mo", href: "/pricing" },
  },
  {
    label: "Operations",
    icon: LayoutDashboard,
    tagline: "Run, fix, grow, and exit — the owner's operating system",
    seeAllHref: "/for-owners",
    seeAllLabel: "See the full Owner Playbook",
    items: [
      { href: "/my-laundromat",       label: "My Laundromat",         desc: "Live valuation, financials, equipment & maintenance hub",       icon: Building2,  highlight: true },
      { href: "/machine-scanner",     label: "Equipment Vault",       desc: "Appraise any machine — verified pricing across 71 models",      icon: ScanLine,   highlight: true },
      { href: "/service-guy-ai",      label: "Service Guy AI",        desc: "Diagnose errors, get repair guides & log service history",      icon: Bot,        highlight: true },
      { href: "/vendors",             label: "Resource Index",        desc: "Vetted partners — equipment, capital, ATMs, insurance & more",  icon: Handshake,  highlight: true },
      // Secondary owner tools — only shown to signed-in users. Guests see a
      // focused Pro pitch (the 4 above); signed-in users see the full kit.
      { href: "/list-your-laundromat",label: "List Your Laundromat",  desc: "Ready to exit? Free listing with CLEANBI credibility score",    icon: Tag,         signedInOnly: true },
      { href: "/tpd-calculator",      label: "TPD / WDF Pricing",     desc: "Set profitable wash-dry-fold rates in 2 minutes",               icon: Calculator,  signedInOnly: true },
      { href: "/equipment",           label: "Equipment Hub",         desc: "Dexter & Continental Girbau — compare, size & quote",           icon: Package,     signedInOnly: true },
      { href: "/retool-calculator",   label: "Retool ROI Calculator", desc: "Payback timeline when you upgrade machines",                    icon: TrendingUp,  signedInOnly: true },
      { href: "/list-equipment",      label: "List Your Equipment",   desc: "Sell washers, dryers & parts to active operators",              icon: Tag,         signedInOnly: true },
      { href: "/classifieds",         label: "Browse Classifieds",    desc: "Supplies, services & business listings",                        icon: Tag,         signedInOnly: true },
    ],
    callout: {
      eyebrow: "Already running a store?",
      title: "Open the Owner Playbook",
      desc: "A guided path through valuation, financials, equipment health & growth.",
      cta: "Open the path",
      href: "/for-owners",
      proof: "Powering 4,200+ owner dashboards",
    },
    proCta: { label: "Live owner dashboard + service AI — Pro $149/mo", href: "/pricing" },
  },
  {
    label: "Insights",
    icon: BookOpen,
    tagline: "Doctrine, research, courses, and advisory",
    seeAllHref: "/blog",
    seeAllLabel: "Browse 800+ articles",
    items: [
      { href: "/doctrine",                       label: "The Doctrine",       desc: "12-chapter academy with tools, templates & certification",  icon: BookOpen,    highlight: true,  group: "Learn" },
      { href: "/blog",                           label: "Blog & Guides",      desc: "800+ expert articles on buying, running & growing",         icon: FileText,    group: "Learn" },
      { href: "/templates",                      label: "Templates & Tools",  desc: "Business plans, checklists, contracts & financial models",  icon: FileText,    group: "Learn" },
      { href: "/courses",                        label: "Courses",            desc: "Start with the Buyer's Path — then go deep",                icon: GraduationCap, group: "Learn" },
      { href: "/consult",                        label: "Ask WashBizHub",     desc: "Instant AI answers on valuation, ops, SBA, equipment",      icon: Star,        group: "Learn" },
      { href: "/laundromat-industry-statistics", label: "Industry Data",      desc: "State-by-state statistics, trends & market sizing",         icon: BarChart3,   group: "Learn" },
      { href: "/contact",                        label: "Contact & Support",  desc: "Talk to our team — sales, support, partnerships",           icon: MessageSquare, group: "Connect" },
    ],
    callout: {
      eyebrow: "Best value · $1,490 saved",
      title: "Doctrine Academy + 1 yr Pro",
      desc: "12-chapter doctrine, workshop, underwriting templates — and a full year of Pro included ($1,490 value).",
      cta: "Get the academy",
      href: "/doctrine",
      proof: "$499 once · includes 12 mo of Pro",
    },
  },
];

// Mobile sticky footer — two persistent high-contrast actions visible no
// matter how deep the user has scrolled into the accordion. These are the
// two highest-revenue intents (a paid Score, a funded Deal) so they always
// remain one tap away. Replaces the prior 5-tile "Jump to" grid which
// competed with the accordion for visual priority.
const MOBILE_FOOTER_ACTIONS: { label: string; href: string; icon: LucideIcon; tone: "primary" | "secondary" }[] = [
  // Labels kept short — these render in a 2-col grid inside a max-w-xs (320px)
  // sheet, so each cell is ~140px. "Run a CLEANBI Score" with the icon and
  // default Button padding (px-4) overflowed on iPhone widths.
  { label: "Score a Deal",  href: "/cleanbi-explorer", icon: Target,     tone: "primary" },
  { label: "Fund My Deal",  href: "/funding",          icon: DollarSign, tone: "secondary" },
];

// Returns the label of the FIRST dropdown whose hrefs include the current path.
// If a route is ever surfaced in more than one dropdown, the one listed first in
// NAV_DROPDOWNS owns the active-section underline (prevents double-highlighting).
function getActiveDropdownLabel(currentPath: string): string | null {
  const matches = (h: string | undefined) => {
    if (!h || h.startsWith("http")) return false;
    if (h === "/") return currentPath === "/";
    return currentPath === h || currentPath.startsWith(h + "/");
  };
  for (const d of NAV_DROPDOWNS) {
    const hrefs = [
      ...d.items.map((i) => i.href),
      d.callout.href,
      d.seeAllHref,
    ];
    if (hrefs.some(matches)) return d.label;
  }
  return null;
}

function DropdownMenu({
  dropdown,
  isOpen,
  isActive,
  anyOpen,
  onOpen,
  onClose,
}: {
  dropdown: NavDropdown;
  isOpen: boolean;
  isActive: boolean;
  /** True when ANY sibling dropdown is currently open. Used to switch
   *  instantly between siblings instead of forcing the 100ms hover delay
   *  on every trigger — this is what makes the menu feel "premium". */
  anyOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useAuth();

  // May 2026 IA refocus — guests see a focused sales pitch (signedInOnly
  // items hidden); signed-in users see the full toolset. The filter
  // happens once and feeds every downstream branch (groups vs featured/
  // more) so all rendering paths stay consistent.
  const visibleItems = isAuthenticated
    ? dropdown.items
    : dropdown.items.filter((i) => !i.signedInOnly);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen, onClose]);

  const closeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinnedRef = useRef(false);

  const clearAllTimers = () => {
    if (closeTimeout.current) { clearTimeout(closeTimeout.current); closeTimeout.current = null; }
    if (openTimeout.current) { clearTimeout(openTimeout.current); openTimeout.current = null; }
  };

  // Premium hover model:
  //  - First-open: 90ms intent delay (filters out cursor "fly-overs").
  //  - Sibling switch (any other dropdown already open): INSTANT, 0ms.
  //    This is the single biggest "feels premium" lever — when you've
  //    committed to using the menu, switching tabs should be friction-free.
  //  - Close-on-leave: 180ms grace so a slight wobble back into the panel
  //    keeps it open. Click PINS the menu open until outside-click / ESC.
  const handleMouseEnter = () => {
    if (closeTimeout.current) { clearTimeout(closeTimeout.current); closeTimeout.current = null; }
    if (isOpen) return;
    if (openTimeout.current) return;
    if (anyOpen) {
      // Sibling already open → switch instantly, no delay.
      onOpen();
      return;
    }
    openTimeout.current = setTimeout(() => {
      openTimeout.current = null;
      onOpen();
    }, 90);
  };

  const handleMouseLeave = () => {
    if (openTimeout.current) { clearTimeout(openTimeout.current); openTimeout.current = null; }
    if (pinnedRef.current) return; // pinned via click — only outside-click closes
    closeTimeout.current = setTimeout(() => {
      closeTimeout.current = null;
      onClose();
    }, 180);
  };

  const handleTriggerClick = () => {
    clearAllTimers();
    if (isOpen) {
      // If the menu is open via HOVER (not yet pinned), a click should
      // PIN it — not close it. Closing on a click during the 180ms
      // close-grace window was the source of the "twitchy" feel: user
      // moves cursor → leaves → returns + clicks → menu vanishes.
      // Only a click while ALREADY pinned should close.
      if (pinnedRef.current) {
        pinnedRef.current = false;
        onClose();
      } else {
        pinnedRef.current = true;
      }
    } else {
      pinnedRef.current = true;
      onOpen();
    }
  };

  // Reset pinned state AND clear any pending timers whenever the parent
  // closes us (outside-click, ESC, OR opening a sibling). Without this,
  // a stale close-timer from menu A could fire after menu B opens and
  // wrongly close menu B (since onClose is `setOpenDropdown(null)`).
  useEffect(() => {
    if (!isOpen) {
      pinnedRef.current = false;
      clearAllTimers();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const focusFirstMenuItem = () => {
    // Wait one frame so the panel is mounted before we try to focus inside it.
    requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      items?.[0]?.focus();
    });
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
      (e.currentTarget as HTMLElement).focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!isOpen) {
        onOpen();
        focusFirstMenuItem();
      } else {
        focusFirstMenuItem();
      }
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (!items) return;
    const idx = Array.from(items).indexOf(e.target as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Escape") {
      onClose();
      (ref.current?.querySelector("button") as HTMLElement)?.focus();
    }
  };

  const Callout = dropdown.callout;

  return (
    <div ref={ref} className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <button
        type="button"
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
          isOpen
            ? "text-white bg-white/10"
            : "text-white/75 hover:text-white hover:bg-white/8"
        }`}
        data-testid={`nav-dropdown-${dropdown.label.toLowerCase()}`}
      >
        {dropdown.label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        {isActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full"
            style={{ background: "#C8A661" }}
            data-testid={`nav-active-underline-${dropdown.label.toLowerCase()}`}
          />
        )}
      </button>

      {isOpen && (
        <>
          {/* Invisible hover bridge — spans the FULL panel width (760px,
              centered on the trigger) and 8px tall, so the cursor can travel
              diagonally from the trigger to the panel without ever exiting
              the wrapper's hover region. Without this, leaving the narrow
              trigger en-route to the wide panel triggers mouseLeave and the
              menu starts closing for a frame before the panel re-captures. */}
          <div
            aria-hidden="true"
            className="absolute top-full left-1/2 -translate-x-1/2 h-2 w-[760px] max-w-[calc(100vw-2rem)]"
          />
          <div
            className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-[760px] max-w-[calc(100vw-2rem)] z-50 animate-in fade-in duration-100"
            data-testid={`nav-dropdown-content-${dropdown.label.toLowerCase()}`}
          >
            <div
              ref={menuRef}
              role="menu"
              aria-label={`${dropdown.label} menu`}
              className="bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg shadow-2xl overflow-hidden"
            >
              {/* Section header — icon + tagline + see-all anchor */}
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-950">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: "rgba(200,166,97,0.12)" }}>
                    <dropdown.icon className="h-4 w-4" style={{ color: "#C8A661" }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-widest text-[#09152B] dark:text-white">
                      {dropdown.label}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {dropdown.tagline}
                    </div>
                  </div>
                </div>
                <Link
                  href={dropdown.seeAllHref}
                  onClick={onClose}
                  role="menuitem"
                  tabIndex={-1}
                  onKeyDown={handleMenuKeyDown}
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal/80 whitespace-nowrap shrink-0 outline-none focus-visible:underline"
                  data-testid={`nav-see-all-header-${dropdown.label.toLowerCase()}`}
                >
                  {dropdown.seeAllLabel}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="grid grid-cols-12 gap-0">
                {/* Left — Tools (62%). Rendering modes:
                    - Grouped (any item.group set): stacked subgroups with
                      group-name subheads. Used by Learn → Learn + Connect.
                    - Default: highlight=true items rendered first under a
                      "Featured" gold subhead, the rest under "More tools".
                      Promotes the 3 anchor tools per Path so users land on
                      the highest-revenue surface first.                       */}
                <div className="col-span-12 lg:col-span-7 p-3 border-r border-gray-100 dark:border-gray-800">
                  {(() => {
                    const renderItem = (item: DropdownItem) => {
                      const Icon = item.icon;
                      const linkClasses = `group/item flex items-start gap-3 px-2 py-2 rounded-md transition-all duration-150 cursor-pointer outline-none ${
                        item.highlight
                          ? "hover:bg-[#C8A661]/8 dark:hover:bg-[#C8A661]/10 focus-visible:bg-[#C8A661]/10"
                          : "hover:bg-gray-50 dark:hover:bg-gray-900 focus-visible:bg-gray-50 dark:focus-visible:bg-gray-900"
                      }`;
                      const innerContent = (
                        <>
                          <div
                            className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors duration-150 ${
                              item.highlight
                                ? "bg-[#C8A661]/20 dark:bg-[#C8A661]/25 group-hover/item:bg-[#C8A661]/30"
                                : "bg-gray-100 dark:bg-white/8 group-hover/item:bg-[#C8A661]/15 dark:group-hover/item:bg-[#C8A661]/20"
                            }`}
                          >
                            <Icon
                              className={`h-3.5 w-3.5 transition-colors duration-150 ${
                                item.highlight
                                  ? "text-[#C8A661]"
                                  : "text-gray-500 dark:text-gray-400 group-hover/item:text-teal"
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-medium leading-snug flex items-center gap-1.5 flex-wrap ${
                                item.highlight ? "text-[#C8A661]" : "text-[#09152B] dark:text-white"
                              }`}
                            >
                              <span>{item.label}</span>
                              {item.isNew && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#C8A661] text-[#09152B] leading-none shrink-0">
                                  New
                                </span>
                              )}
                              {item.startHere && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal/15 text-teal border border-teal/30 leading-none shrink-0">
                                  Start here
                                </span>
                              )}
                            </div>
                            {item.desc && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                                {item.desc}
                              </div>
                            )}
                          </div>
                        </>
                      );
                      const testId = `nav-item-${dropdown.label.toLowerCase()}-${item.label.toLowerCase().replace(/\s+/g, "-")}`;
                      return item.external ? (
                        <a
                          key={item.label}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onClose}
                          role="menuitem"
                          tabIndex={-1}
                          onKeyDown={handleMenuKeyDown}
                          className={linkClasses}
                          data-testid={testId}
                        >
                          {innerContent}
                        </a>
                      ) : (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={onClose}
                          role="menuitem"
                          tabIndex={-1}
                          onKeyDown={handleMenuKeyDown}
                          className={linkClasses}
                          data-testid={testId}
                        >
                          {innerContent}
                        </Link>
                      );
                    };

                    const hasGroups = visibleItems.some((i) => i.group);
                    if (hasGroups) {
                      const groupNames = Array.from(
                        new Set(visibleItems.map((i) => i.group!).filter(Boolean))
                      );
                      return (
                        <div className="space-y-3">
                          {groupNames.map((g, idx) => (
                            <div
                              key={g}
                              className={idx > 0 ? "pt-3 border-t border-gray-100 dark:border-gray-800" : ""}
                            >
                              <div
                                className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500"
                                data-testid={`nav-group-${dropdown.label.toLowerCase()}-${g.toLowerCase()}`}
                              >
                                {g}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-1">
                                {visibleItems.filter((i) => i.group === g).map(renderItem)}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }

                    const featured = visibleItems.filter((i) => i.highlight);
                    const more = visibleItems.filter((i) => !i.highlight);
                    return (
                      <>
                        {featured.length > 0 && (
                          <div>
                            <div
                              className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-[#C8A661]"
                              data-testid={`nav-group-${dropdown.label.toLowerCase()}-featured`}
                            >
                              Featured
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-1">
                              {featured.map(renderItem)}
                            </div>
                          </div>
                        )}
                        {more.length > 0 && (
                          <div className={featured.length > 0 ? "mt-3 pt-3 border-t border-gray-100 dark:border-gray-800" : ""}>
                            {featured.length > 0 && (
                              <div
                                className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500"
                                data-testid={`nav-group-${dropdown.label.toLowerCase()}-more`}
                              >
                                More tools
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-1">
                              {more.map(renderItem)}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* Right — Get started callout (38%) */}
                <div className="col-span-12 lg:col-span-5 p-3" style={{ background: "linear-gradient(135deg, #09152B 0%, #142d5c 100%)" }}>
                  <div className="px-1 pb-1.5">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#C8A661]">
                      Get started
                    </span>
                  </div>
                  {Callout.external ? (
                    <a
                      href={Callout.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      role="menuitem"
                      tabIndex={-1}
                      onKeyDown={handleMenuKeyDown}
                      className="block group/cta outline-none rounded-md focus-visible:ring-2 focus-visible:ring-[#C8A661] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09152B]"
                      data-testid={`nav-callout-${dropdown.label.toLowerCase()}`}
                    >
                      <CalloutInner callout={Callout} />
                    </a>
                  ) : (
                    <Link
                      href={Callout.href}
                      onClick={onClose}
                      role="menuitem"
                      tabIndex={-1}
                      onKeyDown={handleMenuKeyDown}
                      className="block group/cta outline-none rounded-md focus-visible:ring-2 focus-visible:ring-[#C8A661] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09152B]"
                      data-testid={`nav-callout-${dropdown.label.toLowerCase()}`}
                    >
                      <CalloutInner callout={Callout} />
                    </Link>
                  )}
                </div>
              </div>

              {/* Bottom strip — soft Pro upsell. Renders only on dropdowns
                  that have proCta defined (Acquisitions / Underwriting /
                  Operations). Doubles every menu as a quiet sales surface
                  without polluting the main IA above. */}
              {dropdown.proCta && (
                <Link
                  href={dropdown.proCta.href}
                  onClick={onClose}
                  role="menuitem"
                  tabIndex={-1}
                  onKeyDown={handleMenuKeyDown}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-gray-100 dark:border-gray-800 bg-gradient-to-r from-[#C8A661]/8 to-[#C8A661]/4 dark:from-[#C8A661]/12 dark:to-[#C8A661]/6 hover:from-[#C8A661]/15 hover:to-[#C8A661]/8 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8A661] cursor-pointer"
                  data-testid={`nav-pro-cta-${dropdown.label.toLowerCase()}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Crown className="h-3.5 w-3.5 shrink-0" style={{ color: "#C8A661" }} />
                    <span className="text-xs font-semibold text-[#09152B] dark:text-white truncate">
                      {dropdown.proCta.label}
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: "#C8A661" }} />
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function CalloutInner({ callout }: { callout: JourneyCallout }) {
  return (
    <div className="px-1 py-1">
      <div className="text-xs font-semibold uppercase tracking-wider text-white/40 mb-1">
        {callout.eyebrow}
      </div>
      <div className="text-base font-bold text-white leading-tight mb-1.5">
        {callout.title}
      </div>
      <div className="text-xs text-white/60 leading-snug mb-3">
        {callout.desc}
      </div>
      <span
        className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded transition-transform duration-150 group-hover/cta:translate-x-0.5"
        style={{ background: "#C8A661", color: "#09152B" }}
      >
        {callout.cta}
        <ArrowRight className="h-3 w-3" />
      </span>
      {callout.proof && (
        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1.5 text-xs text-white/50">
          <Star className="h-2.5 w-2.5" style={{ color: "#C8A661" }} />
          <span className="truncate">{callout.proof}</span>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Visible search trigger (input-styled, 280px, ⌘K hint)
// ──────────────────────────────────────────────────────────────────────────────

function SearchTrigger({ onClick }: { onClick: () => void }) {
  const [modKey, setModKey] = useState("Ctrl");
  useEffect(() => {
    if (typeof navigator !== "undefined" && /Mac/i.test(navigator.platform)) {
      setModKey("⌘");
    }
  }, []);
  return (
    <>
      {/* Full search bar: md (no desktop nav competing) AND 2xl+ (lots of room).
          Bumped from xl→2xl after the Memo chip + Try Pro button landed at xl,
          which made 1280–1535px overflow without this. */}
      <button
        type="button"
        onClick={onClick}
        className="hidden md:flex lg:hidden 2xl:flex items-center gap-2 w-[260px] 2xl:w-[300px] h-9 px-3 rounded-md bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:border-white/20 transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#C8A661]"
        aria-label="Open search (Cmd or Ctrl + K)"
        data-testid="button-search-trigger"
      >
        <Search className="h-4 w-4 text-white/40 shrink-0" />
        <span className="text-sm flex-1 text-left truncate">Search tools, listings, articles…</span>
        <kbd className="hidden xl:inline-flex items-center gap-0.5 text-xs font-mono text-white/40 px-1.5 py-0.5 rounded bg-white/5 border border-white/10 shrink-0">
          {modKey}K
        </kbd>
      </button>
      {/* Icon-only: lg→2xl, where the dropdowns + flagships + CTAs share the bar */}
      <button
        type="button"
        onClick={onClick}
        className="hidden lg:flex 2xl:hidden items-center justify-center h-9 w-9 rounded-md bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:border-white/20 transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#C8A661]"
        aria-label="Open search (Cmd or Ctrl + K)"
        data-testid="button-search-trigger-icon"
      >
        <Search className="h-4 w-4" />
      </button>
    </>
  );
}

function MobileSearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 w-full h-10 px-3 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#1D3461]/50 hover:text-[#1D3461]/80 hover:bg-[#F1F5F9] transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#C8A661]"
      aria-label="Open search"
      data-testid="button-mobile-search-trigger"
    >
      <Search className="h-4 w-4 text-[#1D3461]/40 shrink-0" />
      <span className="text-sm flex-1 text-left truncate">Search tools, listings, articles…</span>
    </button>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Mobile menu
// ──────────────────────────────────────────────────────────────────────────────

function MobileMenuContent({
  onClose,
  onOpenSearch,
}: {
  onClose: () => void;
  onOpenSearch: () => void;
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [location] = useLocation();
  const { data: mobileCreditData } = useQuery<import("@/lib/credit-balance").CreditBalance>({
    queryKey: ["/api/credits/balance"],
    enabled: isAuthenticated,
  });
  const mobileCreditBalance = mobileCreditData?.total ?? 0;

  return (
    <div className="flex flex-col h-full" style={{ background: "white" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid #E2E8F0" }}>
        <Link href="/" onClick={onClose} data-testid="mobile-link-logo">
          <img src={logoFull} alt="WashBizHub — Strategy · Funding · Growth" className="h-[120px] w-auto object-contain" />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="text-[#1D3461]/50 hover:text-[#1D3461]"
          onClick={onClose}
          aria-label="Close menu"
          data-testid="button-mobile-close"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        {/* Search */}
        <div className="px-4">
          <MobileSearchTrigger
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
          />
        </div>

        {/* Aug 2026 nav simplification — primary links match the desktop nav:
            CLEANBI · Search Listings · Pricing. Tool discovery is preserved
            via a single collapsed "All Tools" accordion below. */}
        <div className="mt-4 px-4 space-y-1">
          {/* CLEANBI — flagship, gold accent mirroring the desktop treatment */}
          {(() => {
            const cleanbiActive = location?.startsWith?.("/cleanbi") ?? false;
            return (
              <Link href="/cleanbi-map" onClick={onClose}>
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150"
                  style={{
                    background: cleanbiActive ? "#2BB5B2" : "rgba(43,181,178,0.1)",
                    border: "1px solid rgba(43,181,178,0.3)",
                  }}
                  data-testid="mobile-link-cleanbi"
                >
                  <Layers className="h-4 w-4 shrink-0" style={{ color: cleanbiActive ? "white" : "#2BB5B2" }} />
                  <span className="text-sm font-bold" style={{ color: cleanbiActive ? "white" : "#2BB5B2" }}>
                    CLEANBI
                  </span>
                </div>
              </Link>
            );
          })()}

          {/* Search Listings */}
          {(() => {
            const listingsActive = location?.startsWith?.("/laundromat-listings") ?? false;
            return (
              <Link href="/laundromat-listings" onClick={onClose}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150 ${
                    listingsActive ? "bg-[#1D3461]/8 text-[#1D3461]" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="mobile-link-search-listings"
                >
                  <Building2 className="h-4 w-4 shrink-0 text-[#1D3461]/40" />
                  <span className="text-sm font-semibold">Search Listings</span>
                </div>
              </Link>
            );
          })()}

          {/* Analyze Listing */}
          {(() => {
            const analyzeActive = location?.startsWith?.("/analyze-listing") ?? false;
            return (
              <Link href="/analyze-listing" onClick={onClose}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150 ${
                    analyzeActive ? "bg-[#1D3461]/8 text-[#1D3461]" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="mobile-link-analyze-listing"
                >
                  <ScanLine className="h-4 w-4 shrink-0 text-[#1D3461]/40" />
                  <span className="text-sm font-semibold">Analyze Listing</span>
                </div>
              </Link>
            );
          })()}

          {/* Pricing */}
          {(() => {
            const pricingActive = location === "/pricing";
            return (
              <Link href="/pricing" onClick={onClose}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150 ${
                    pricingActive ? "bg-[#1D3461]/8 text-[#1D3461]" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="mobile-link-pricing"
                >
                  <DollarSign className="h-4 w-4 shrink-0 text-[#1D3461]/40" />
                  <span className="text-sm font-semibold">Pricing</span>
                </div>
              </Link>
            );
          })()}

          {/* Acquisition Memo */}
          {(() => {
            const memoActive = location?.startsWith?.("/acquisition-memo") ?? false;
            return (
              <Link href="/acquisition-memo" onClick={onClose}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150 ${
                    memoActive ? "bg-[#1D3461]/8 text-[#1D3461]" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="mobile-link-acq-memo"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[#1D3461]/40" />
                  <span className="text-sm font-semibold">Acquisition Memo</span>
                </div>
              </Link>
            );
          })()}

          {/* Deal Simulator */}
          {(() => {
            const simActive = location?.startsWith?.("/deal-simulator") ?? false;
            return (
              <Link href="/deal-simulator" onClick={onClose}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-150 ${
                    simActive ? "bg-[#1D3461]/8 text-[#1D3461]" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="mobile-link-deal-sim"
                >
                  <Calculator className="h-4 w-4 shrink-0 text-[#1D3461]/40" />
                  <span className="text-sm font-semibold">Deal Simulator</span>
                </div>
              </Link>
            );
          })()}
        </div>

        {/* All Tools — single collapsed accordion preserving full tool discovery.
            Replaces the 4 category accordions; users who want to explore tools
            expand this one section instead of hunting across 4 category headers. */}
        <div className="mt-3" style={{ borderTop: "1px solid #E2E8F0" }}>
          <button
            type="button"
            onClick={() => setExpandedSection(expandedSection === "all-tools" ? null : "all-tools")}
            className={`flex items-center justify-between w-full px-5 py-3 transition-all duration-200 hover:bg-[#1D3461]/5 border-l-2 ${
              expandedSection === "all-tools" ? "bg-[#1D3461]/3 border-l-[#2BB5B2]/50" : "border-l-transparent"
            }`}
            data-testid="mobile-section-all-tools"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                style={{ background: expandedSection === "all-tools" ? "rgba(43,181,178,0.15)" : "#F1F5F9" }}
              >
                <Layers
                  className="h-3.5 w-3.5"
                  style={{ color: expandedSection === "all-tools" ? "#2BB5B2" : "#1D3461" }}
                />
              </span>
              <span className="flex flex-col items-start min-w-0">
                <span className={`text-sm font-semibold transition-colors duration-150 ${expandedSection === "all-tools" ? "text-[#1D3461]" : "text-[#1D3461]/70"}`}>
                  All Tools
                </span>
                <span className="text-xs text-[#1D3461]/40 leading-snug">
                  Acquisitions · Underwriting · Operations · Insights
                </span>
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#2BB5B2]/60 transition-transform duration-200 shrink-0 ${expandedSection === "all-tools" ? "rotate-180" : ""}`}
            />
          </button>

          {expandedSection === "all-tools" && (
            <div className="animate-in fade-in slide-in-from-top-1 duration-150 pb-1" style={{ background: "#F8FAFC" }}>
              {NAV_DROPDOWNS.map((section) => {
                const sectionVisibleItems = isAuthenticated
                  ? section.items
                  : section.items.filter((i) => !i.signedInOnly);
                return (
                  <div key={section.label}>
                    {/* Category subheader */}
                    <div className="px-5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-[#2BB5B2]">
                      {section.label}
                    </div>
                    {sectionVisibleItems.map((item) => {
                      const Icon = item.icon;
                      const inner = (
                        <div
                          className={`flex items-center gap-3 px-7 py-2 hover:bg-[#1D3461]/5 transition-all duration-150 ${
                            item.highlight ? "text-[#2BB5B2]" : "text-[#1D3461]/65 hover:text-[#1D3461]"
                          }`}
                          data-testid={`mobile-link-${section.label.toLowerCase()}-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          <div
                            className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                              item.highlight ? "bg-[#2BB5B2]/15" : "bg-[#1D3461]/6"
                            }`}
                          >
                            <Icon className={`h-3 w-3 ${item.highlight ? "text-[#2BB5B2]" : "text-[#1D3461]/50"}`} />
                          </div>
                          <span className="text-sm flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className="break-words">{item.label}</span>
                            {item.isNew && (
                              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#2BB5B2] text-white leading-none shrink-0">
                                New
                              </span>
                            )}
                            {item.startHere && (
                              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#2BB5B2]/15 text-[#2BB5B2] border border-[#2BB5B2]/30 leading-none shrink-0">
                                Start here
                              </span>
                            )}
                          </span>
                        </div>
                      );
                      return item.external ? (
                        <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                          {inner}
                        </a>
                      ) : (
                        <Link key={item.label} href={item.href} onClick={onClose}>
                          {inner}
                        </Link>
                      );
                    })}
                  </div>
                );
              })}

              {/* Browse all link */}
              <Link href="/products" onClick={onClose}>
                <div
                  className="flex items-center justify-between gap-1 px-7 py-3 text-xs font-semibold text-teal hover:text-teal/80 transition-colors"
                  data-testid="mobile-all-tools-products"
                >
                  <span>Browse all products</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Persistent action footer — two high-contrast buttons that stay
          one tap away no matter how deep the user has scrolled. These are
          the two highest-revenue intents: a paid Score (lead-gen) and a
          funded Deal (AAdvantage equipment partner). Sits above the auth
          row so it's always visible without scrolling. */}
      <div
        className="px-4 pt-3 pb-2"
        style={{ borderTop: "1px solid #E2E8F0", background: "#F8FAFC" }}
      >
        <div className="grid grid-cols-2 gap-2">
          {MOBILE_FOOTER_ACTIONS.map((action) => {
            const Icon = action.icon;
            const isPrimary = action.tone === "primary";
            return (
              <Link key={action.href} href={action.href} onClick={onClose}>
                <Button
                  size="lg"
                  className="w-full min-w-0 min-h-11 px-3"
                  variant={isPrimary ? "default" : "outline"}
                  style={
                    isPrimary
                      ? { background: "#2BB5B2", color: "white" }
                      : { borderColor: "rgba(43,181,178,0.5)", color: "#2BB5B2", background: "transparent" }
                  }
                  data-testid={`mobile-footer-${action.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{action.label}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom auth section */}
      <div className="p-4" style={{ borderTop: "1px solid #E2E8F0" }}>
        {isAuthenticated && user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-md border border-[#1D3461]/10" style={{ background: "#F1F5F9" }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: "#2BB5B2", color: "white" }}>
                {user.email?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-[#1D3461] truncate">{user.email}</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-[#2BB5B2] capitalize">{user.subscriptionTier || "Free"} plan</span>
                  {mobileCreditBalance > 0 && (
                    <Badge
                      className="no-default-hover-elevate no-default-active-elevate border-0 text-xs gap-0.5 py-0"
                      style={{ background: "rgba(43,181,178,0.15)", color: "#2BB5B2" }}
                      data-testid="badge-mobile-credit-balance"
                    >
                      <Coins className="w-2.5 h-2.5" />
                      {mobileCreditBalance} credit{mobileCreditBalance !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/my-laundromat" onClick={onClose} className="flex-1">
                <Button className="w-full font-bold" style={{ background: "#2BB5B2", color: "white" }} data-testid="mobile-my-laundromat">
                  <Building2 className="h-4 w-4 mr-1.5" />
                  My Laundromat
                </Button>
              </Link>
              <Link href="/my-memos" onClick={onClose}>
                <Button variant="outline" size="icon" className="border-[#1D3461]/20 text-[#1D3461]/60" aria-label="My Memos" data-testid="mobile-my-memos">
                  <BookOpen className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/settings" onClick={onClose}>
                <Button variant="outline" size="icon" className="border-[#1D3461]/20 text-[#1D3461]/60" aria-label="Settings" data-testid="mobile-settings">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="icon"
                className="border-[#1D3461]/20 text-[#1D3461]/60"
                onClick={() => {
                  logout();
                  onClose();
                }}
                aria-label="Log out"
                data-testid="mobile-logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <Link href="/cleanbi-map" onClick={onClose} className="block">
              <Button className="w-full font-bold" style={{ background: "#2BB5B2", color: "white" }} data-testid="mobile-find-laundromat">
                <MapPin className="h-4 w-4 mr-1.5" />
                Score an Address
              </Button>
            </Link>
            <Link href="/sign-in" onClick={onClose} className="block">
              <Button variant="outline" className="w-full border-[#1D3461]/20 text-[#1D3461]" data-testid="mobile-signin">
                Sign In
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Top-level header
// ──────────────────────────────────────────────────────────────────────────────

export function MegaMenu() {
  const { user, isAuthenticated, logout, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [location] = useLocation();

  // Credit balance is now owned by <CreditPopover/> — it does its own
  // /api/credits/balance fetch. The previous duplicate query here was
  // dead state after the popover replaced the inline badge.

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location]);

  // Global Escape closes any open dropdown
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenDropdown(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const isPricingActive = location === "/pricing";
  // Computed once: which (if any) dropdown owns the current route. Routes that
  // appear in multiple dropdowns are owned by the first match in NAV_DROPDOWNS,
  // so the gold underline never shows on more than one trigger at a time.
  const activeDropdownLabel = getActiveDropdownLabel(location);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:p-4 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
        data-testid="link-skip-to-content"
      >
        Skip to main content
      </a>

      <header
        className="fixed top-0 left-0 right-0 z-50"
        style={{ background: "white", borderBottom: "1px solid #E2E8F0", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4">
          <div className="h-[90px] flex items-center justify-between gap-2 sm:gap-3">
            {/* Logo — image has heavy internal whitespace, so we render large
                and let it bleed vertically past the bar via -my-7. */}
            <Link href="/" data-testid="link-logo" className="shrink-0 flex items-center">
              <img
                src={logoFull}
                alt="WashBizHub — Strategy · Funding · Growth"
                style={{ height: 68, width: "auto", objectFit: "contain" }}
                loading="eager"
              />
            </Link>

            {/* Desktop Nav */}
            <nav
              className="hidden lg:flex items-center gap-0.5"
              data-testid="nav-desktop"
              aria-label="Main navigation"
            >
              {/* FLAGSHIP — CLEANBI gets first-class nav placement with gold
                  accent. This is the destination of the $79 ad funnel; burying
                  it inside a dropdown costs us paid traffic. */}
              {(() => {
                const cleanbiActive = location.startsWith("/cleanbi");
                return (
                  <Link href="/cleanbi-map">
                    <span
                      className="relative flex items-center gap-1.5 px-3 py-2 text-sm font-bold rounded-md transition-colors cursor-pointer"
                      style={{
                        color: cleanbiActive ? "white" : "#2BB5B2",
                        background: cleanbiActive ? "#2BB5B2" : "transparent",
                      }}
                      onMouseEnter={(e) => {
                        if (!cleanbiActive) e.currentTarget.style.background = "rgba(43,181,178,0.1)";
                      }}
                      onMouseLeave={(e) => {
                        if (!cleanbiActive) e.currentTarget.style.background = "transparent";
                      }}
                      data-testid="nav-link-cleanbi"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      CLEANBI
                      {cleanbiActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full"
                          style={{ background: "#2BB5B2" }}
                        />
                      )}
                    </span>
                  </Link>
                );
              })()}

              {/* Search Listings — flat link, no dropdown. Aug 2026 nav simplification:
                  4 mega-menus removed; buyer-focused nav is CLEANBI · Search Listings ·
                  Analyze Listing · Pricing · Sign In. Full tool discovery lives on /products
                  and the homepage sections. */}
              {(() => {
                const listingsActive = location.startsWith("/laundromat-listings");
                return (
                  <Link href="/laundromat-listings">
                    <span
                      className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        listingsActive ? "text-[#1D3461] bg-[#1D3461]/8" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                      }`}
                      data-testid="nav-link-listings"
                    >
                      Search Listings
                      {listingsActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full"
                          style={{ background: "#C8A661" }}
                        />
                      )}
                    </span>
                  </Link>
                );
              })()}

              {/* Analyze Listing — buyer analysis tool, direct nav placement */}
              {(() => {
                const analyzeActive = location.startsWith("/analyze-listing");
                return (
                  <Link href="/analyze-listing">
                    <span
                      className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        analyzeActive ? "text-[#1D3461] bg-[#1D3461]/8" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                      }`}
                      data-testid="nav-link-analyze-listing"
                    >
                      Analyze Listing
                      {analyzeActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full"
                          style={{ background: "#C8A661" }}
                        />
                      )}
                    </span>
                  </Link>
                );
              })()}

              <Link href="/pricing">
                <span
                  className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isPricingActive ? "text-[#1D3461] bg-[#1D3461]/8" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                  }`}
                  data-testid="nav-link-pricing"
                >
                  Pricing
                  {isPricingActive && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full"
                      style={{ background: "#2BB5B2" }}
                    />
                  )}
                </span>
              </Link>

              {/* Acquisition Memo — high-revenue tool, surfaced directly */}
              {(() => {
                const memoActive = location.startsWith("/acquisition-memo");
                return (
                  <Link href="/acquisition-memo">
                    <span
                      className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        memoActive ? "text-[#1D3461] bg-[#1D3461]/8" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                      }`}
                      data-testid="nav-link-acq-memo"
                    >
                      Acq. Memo
                      {memoActive && (
                        <span aria-hidden="true" className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full" style={{ background: "#2BB5B2" }} />
                      )}
                    </span>
                  </Link>
                );
              })()}

              {/* Deal Simulator — high-intent buyer tool */}
              {(() => {
                const simActive = location.startsWith("/deal-simulator");
                return (
                  <Link href="/deal-simulator">
                    <span
                      className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        simActive ? "text-[#1D3461] bg-[#1D3461]/8" : "text-[#1D3461]/70 hover:text-[#1D3461] hover:bg-[#1D3461]/5"
                      }`}
                      data-testid="nav-link-deal-sim"
                    >
                      Deal Sim
                      {simActive && (
                        <span aria-hidden="true" className="pointer-events-none absolute left-2 right-2 -bottom-[2px] h-[2px] rounded-full" style={{ background: "#2BB5B2" }} />
                      )}
                    </span>
                  </Link>
                );
              })()}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:block">
                <SearchTrigger onClick={() => setSearchOpen(true)} />
              </div>

              <div className="hidden lg:flex items-center gap-2">
                {isLoading ? (
                  <div className="w-20 h-4 bg-gray-200 rounded animate-pulse" />
                ) : isAuthenticated && user ? (
                  <div className="flex items-center gap-1.5">
                    {/* Always-visible credit counter. Click → popover with
                        balance breakdown, one-click pack purchase, and links
                        to /credits, /my-reports, /pricing. Pro users see an
                        "Unlimited" pill instead of a count. */}
                    <CreditPopover />
                    <Link href="/command-center">
                      <Button
                        variant="outline"
                        className="border-[#2BB5B2]/30 text-[#2BB5B2]"
                        data-testid="link-command-center"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />
                        Command Center
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-[#1D3461]/40 hover:text-[#1D3461]"
                      onClick={() => logout()}
                      aria-label="Log out"
                      data-testid="button-logout"
                    >
                      <LogOut className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Try Pro folded into Pricing per Aug 2026 nav simplification */}
                    <Link href="/sign-in">
                      <Button
                        variant="ghost"
                        className="text-[#1D3461]/70 hover:text-[#1D3461]"
                        data-testid="link-signin"
                      >
                        Sign In
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Auth-aware primary CTA */}
              {isAuthenticated ? (
                <div className="hidden lg:flex items-center gap-1.5">
                  <Link href="/my-reports">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[#1D3461]/70 hover:text-[#1D3461]"
                      data-testid="button-primary-cta-reports"
                    >
                      <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                      My Reports
                    </Button>
                  </Link>
                  <Link href="/my-laundromat">
                    <Button
                      className="bg-[#2BB5B2] text-white font-bold"
                      data-testid="button-primary-cta-owner"
                    >
                      <Building2 className="w-3.5 h-3.5 mr-1.5" />
                      My Laundromat
                    </Button>
                  </Link>
                </div>
              ) : (
                <Link href="/cleanbi-map" className="hidden lg:block">
                  <Button
                    className="bg-[#2BB5B2] text-white font-bold whitespace-nowrap"
                    data-testid="button-primary-cta-guest"
                  >
                    Score an Address
                  </Button>
                </Link>
              )}

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden text-[#1D3461]/70 hover:text-[#1D3461]"
                    aria-label="Open menu"
                    data-testid="button-mobile-menu"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-full max-w-xs p-0" hideCloseButton>
                  <VisuallyHidden.Root>
                    <SheetTitle>Navigation Menu</SheetTitle>
                    <SheetDescription>Main site navigation</SheetDescription>
                  </VisuallyHidden.Root>
                  <MobileMenuContent
                    onClose={() => setMobileOpen(false)}
                    onOpenSearch={() => setSearchOpen(true)}
                  />
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Global search modal — controlled by header so the input trigger and ⌘K share state */}
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

export default MegaMenu;
