import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { lazy } from "@/lib/lazy-retry";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { buildAuthRedirectQuery } from "@shared/safe-return-path";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { HelmetProvider, Helmet } from "react-helmet-async";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { TenantProvider } from "@/contexts/TenantContext";
import { LocationDesignProvider } from "@/contexts/LocationDesignContext";
import { PersonaProvider } from "@/contexts/PersonaContext";
import { AuthModalProvider } from "@/components/AuthModal";
import { DemoProvider } from "@/components/DemoMode";
import { SignOutConfirmationProvider } from "@/components/SignOutConfirmation";
import { ConversionProvider } from "@/contexts/ConversionContext";
import { SmartUpgradeBar } from "@/components/SmartUpgradeBar";
import { AnnualUpgradeBanner } from "@/components/AnnualUpgradeBanner";
// NOTE: DoctrineAcademyBanner retired as a global mount 2026-05 — the email
// cohort already pushes Academy to the same engaged-Pro segment. Per-surface
// upsells should now use <NextCTA /> (shared/next-cta.ts).
import { Footer } from "@/components/Footer";
import { usePageTracking, GoogleAnalytics } from "@/components/Analytics";
import { useAuth } from "@/hooks/useAuth";
import { ClerkProvider, SignIn, SignUp, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { getPageSEO } from "@/lib/seo-config";
import { LoadingFallback, FullPageLoadingFallback } from "@/components/LoadingFallback";
import { CleanbiPageSkeleton } from "@/components/cleanbi/CleanbiPageSkeleton";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PageTransition } from "@/components/PageTransition";
import { WashJinglePlayer } from "@/components/WashJinglePlayer";

// Lazy load heavy shell components to reduce build memory
const MegaMenu = lazy(() => import("@/components/MegaMenu").then(m => ({ default: m.MegaMenu })));
const SmartHelpWidget = lazy(() => import("@/components/SmartHelpWidget").then(m => ({ default: m.SmartHelpWidget })));
const ExitIntentModal = lazy(() => import("@/components/ExitIntentModal").then(m => ({ default: m.ExitIntentModal })));
const AdminBar = lazy(() => import("@/components/AdminBar"));
const TrialBanner = lazy(() => import("@/components/monetization").then(m => ({ default: m.TrialBanner })));

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

// ── Clerk setup (copy these blocks verbatim — they must match setup-and-customization.md) ──

// Resolves the key from window.location.hostname so the same build serves
// multiple Clerk custom domains. Do not inline the env var or leave it undefined.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in dev (Clerk hits FAPI directly). Auto-set in prod. Do NOT gate on NODE_ENV.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// Clerk passes full paths; wouter's setLocation prepends base — strip to avoid doubling.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  // Note: cssLayerName NOT set — this project uses Tailwind v3 / PostCSS, not v4
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#C8A661",
    colorForeground: "#ffffff",
    colorMutedForeground: "#94a3b8",
    colorDanger: "#ef4444",
    colorBackground: "#0A1628",
    colorInput: "#1a2744",
    colorInputForeground: "#ffffff",
    colorNeutral: "#C8A661",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl",
    card: "!shadow-none !border-0 !bg-[#0A1628] !rounded-none border border-[#C8A661]/20",
    footer: "!shadow-none !border-0 !bg-[#0A1628]/90 !rounded-none",
    headerTitle: "text-white font-bold text-xl",
    headerSubtitle: "text-slate-400",
    socialButtonsBlockButtonText: "text-white",
    formFieldLabel: "text-slate-300 font-medium",
    footerActionLink: "text-[#C8A661] hover:text-[#d4b47a] font-semibold",
    footerActionText: "text-slate-400",
    dividerText: "text-slate-500",
    identityPreviewEditButton: "text-[#C8A661]",
    formFieldSuccessText: "text-green-400",
    alertText: "text-red-300",
    logoBox: "flex justify-center mb-2",
    logoImage: "h-10 w-auto",
    socialButtonsBlockButton: "border-[#C8A661]/30 hover:border-[#C8A661] bg-[#1a2744] text-white",
    formButtonPrimary: "bg-[#C8A661] hover:bg-[#d4b47a] text-[#0A1628] font-bold",
    formFieldInput: "bg-[#1a2744] border-[#C8A661]/30 text-white focus:border-[#C8A661]",
    footerAction: "bg-[#0A1628]/80",
    dividerLine: "border-[#C8A661]/20",
    alert: "bg-red-900/30 border border-red-500/30",
    otpCodeFieldInput: "bg-[#1a2744] border-[#C8A661]/30 text-white",
    formFieldRow: "",
    main: "",
  },
};

/**
 * Carries a validated return destination across a legacy auth alias hop.
 *
 * Legacy aliases (/login, /auth, /signin, /signup) redirect to the canonical
 * Clerk routes. Dropping the query loses any `redirect_url`, so the user signs
 * in and lands on the homepage instead of where they started.
 *
 * This deliberately does NOT copy window.location.search verbatim. That value
 * is attacker-controlled, and forwarding it unchecked would let
 * /login?redirect_url=https://evil.example become an open redirect whenever the
 * SPA handles the route instead of the server. buildAuthRedirectQuery validates
 * the destination as an internal path and re-emits an explicit query — and is
 * the same function the server middleware uses, so the two cannot drift.
 */
function withSearch(path: string): string {
  if (typeof window === "undefined") return path;
  return `${path}${buildAuthRedirectQuery(window.location.search)}`;
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0A1628] px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl="/" />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0A1628] px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl="/" />
    </div>
  );
}

// Invalidates the QueryClient cache when the signed-in Clerk user changes.
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

// Wraps the app in ClerkProvider with wouter-based routing.
function ClerkProviderWrapper({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to your WashBizHub account",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Join WashBizHub — the laundromat industry hub",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <ClerkQueryClientCacheInvalidator />
      {children}
    </ClerkProvider>
  );
}

function ScrollToTop() {
  const [location] = useLocation();
  
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location]);
  
  return null;
}

function RouteAwareSEO() {
  const [location] = useLocation();
  const seo = getPageSEO(location);
  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="keywords" content={seo.keywords.join(', ')} />
      <link rel="canonical" href={seo.canonicalUrl} />
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:url" content={seo.canonicalUrl} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="WashBizHub" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
    </Helmet>
  );
}

// Lazy load analytics to defer non-critical tracking scripts


// ============================================================================
// STATIC IMPORTS - Only absolute critical path (minimal main bundle)
// ============================================================================
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";

// ============================================================================
// LAZY IMPORTS - SEO pages (still indexable, but code-split)
// ============================================================================
const CLEANBIMethodology = lazy(() => import("@/pages/cleanbi-methodology"));
const MethodologyPage = lazy(() => import("@/pages/methodology"));
const DemoShowcase = lazy(() => import("@/pages/demo-showcase"));
const DemosPage = lazy(() => import("@/pages/demos"));
const Pricing = lazy(() => import("@/pages/pricing"));
const CleanbiShare = lazy(() => import("@/pages/cleanbi-share-asset"));
const Credits = lazy(() => import("@/pages/credits"));
const AcquisitionMemoPage = lazy(() => import("@/pages/acquisition-memo"));
const AcquisitionMemoLanding = lazy(() => import("@/pages/acquisition-memo-landing"));
const OplbiLanding = lazy(() => import("@/pages/oplbi"));
const OplbiSuccess = lazy(() => import("@/pages/oplbi-success"));
const OplbiIntake = lazy(() => import("@/pages/oplbi-intake"));
const OplbiStatus = lazy(() => import("@/pages/oplbi-status"));
const OplbiCalculator = lazy(() => import("@/pages/oplbi-calculator"));
const CleanBICanadaPage = lazy(() => import("@/pages/cleanbi-canada"));
const MyMemosPage = lazy(() => import("@/pages/my-memos"));
const Shop = lazy(() => import("@/pages/shop"));
const Events = lazy(() => import("@/pages/events"));
const Leads = lazy(() => import("@/pages/leads"));
const LeadQualifier = lazy(() => import("@/pages/lead-qualifier"));
const Advertise = lazy(() => import("@/pages/advertise"));
const EnterprisePricing = lazy(() => import("@/pages/enterprise-pricing"));
const EnterpriseBranding = lazy(() => import("@/pages/enterprise-branding"));
const EnterpriseOnboarding = lazy(() => import("@/pages/enterprise-onboarding"));
const SingleAnalysis = lazy(() => import("@/pages/single-analysis"));
const Blog = lazy(() => import("@/pages/blog"));
const BlogPost = lazy(() => import("@/pages/blog-post"));
const BlogTagPage = lazy(() => import("@/pages/blog-tag"));
const BlogStatePage = lazy(() => import("@/pages/blog-state"));
const SizeGuidesHub = lazy(() => import("@/pages/size-guides-hub"));
const CoursesHub = lazy(() => import("@/pages/courses-hub"));
const Academy = lazy(() => import("@/pages/academy"));
const ForensicAcademy = lazy(() => import("@/pages/forensic-academy"));
const AboutUs = lazy(() => import("@/pages/about-us"));
const AuthorNickKremers = lazy(() => import("@/pages/author-nick-kremers"));
const ContactPage = lazy(() => import("@/pages/contact"));
const ShareYourStoryPage = lazy(() => import("@/pages/share-your-story"));
const WhyWashBizHub = lazy(() => import("@/pages/why-washbizhub"));

// ============================================================================
// LAZY IMPORTS - Code split by feature area for optimal chunking
// ============================================================================

// Design Studio / 3D Features (heavy Three.js dependencies)
const DesignStudio = lazy(() => import("@/pages/design-studio"));
const DesignStudioPro = lazy(() => import("@/pages/design-studio-pro"));

// POS Command Center (large dashboard)
// POSCommandCenter is now imported only inside my-laundromat.tsx (Operate tab).
const PosSuite = lazy(() => import("@/pages/pos-suite"));
const PosLanding = lazy(() => import("@/pages/landing/pos-landing"));
const CommercialWasherAppraiserPage = lazy(() => import("@/pages/landing/buying-intent").then(m => ({ default: m.CommercialWasherAppraiserPage })));
const LaundromatDueDiligenceChecklistPdfPage = lazy(() => import("@/pages/landing/buying-intent").then(m => ({ default: m.LaundromatDueDiligenceChecklistPdfPage })));
const MarketingLoyalty = lazy(() => import("@/pages/marketing-loyalty"));
const QRGenerator = lazy(() => import("@/pages/qr-generator"));

// IoT Dashboard (machine monitoring & dynamic pricing)
const IoTDashboard = lazy(() => import("@/pages/iot-dashboard"));

// Machine Booking System
const Bookings = lazy(() => import("@/pages/bookings"));
const BookingManagement = lazy(() => import("@/pages/booking-management"));

// Admin Pages (authenticated only)
const AdminDashboard = lazy(() => import("@/pages/admin/index"));
const AdminAds = lazy(() => import("@/pages/admin/ads"));
const AdminBlog = lazy(() => import("@/pages/admin/blog"));
const AdminCourses = lazy(() => import("@/pages/admin/courses"));
const AdminResources = lazy(() => import("@/pages/admin/resources"));
const AdminPartners = lazy(() => import("@/pages/admin/partners"));
const AdminMarketplace = lazy(() => import("@/pages/admin/marketplace"));
const AdminForum = lazy(() => import("@/pages/admin/forum"));
const AdminUsers = lazy(() => import("@/pages/admin/users"));
const AdminListingsScout = lazy(() => import("@/pages/admin/listings-scout"));
const AdminAnalytics = lazy(() => import("@/pages/admin/analytics"));
const AdminSettings = lazy(() => import("@/pages/admin/settings"));
const AdminPromoCodes = lazy(() => import("@/pages/admin/promo-codes"));
const AdminVideoTestimonialOffers = lazy(() => import("@/pages/admin/video-testimonial-offers"));
const AdminFeedbackDashboard = lazy(() => import("@/pages/admin/feedback-dashboard"));
const AdminSeoDashboard = lazy(() => import("@/pages/admin/seo-dashboard"));
const AdminNewsletter = lazy(() => import("@/pages/admin/newsletter"));
const AdminExport = lazy(() => import("@/pages/admin/export"));
const AdminIndexing = lazy(() => import("@/pages/admin-indexing"));
const AdminLogin = lazy(() => import("@/pages/admin-login"));
const AdminCommandCenter = lazy(() => import("@/pages/admin-dashboard"));

// AI Features
const AIBlogging = lazy(() => import("@/pages/ai-blogging"));
const BlogFactory = lazy(() => import("@/pages/blog-factory"));
const WhiteLabelAdmin = lazy(() => import("@/pages/white-label-admin"));
const DeveloperPortal = lazy(() => import("@/pages/developer-portal"));
const SEOOptimizer = lazy(() => import("@/pages/seo-optimizer"));
const AIContentStudio = lazy(() => import("@/pages/ai-content-studio"));
const ServiceGuyAI = lazy(() => import("@/pages/service-guy-ai"));
const ServiceGuyLanding = lazy(() => import("@/pages/service-guy-landing"));
const ServiceGuyPricing = lazy(() => import("@/pages/service-guy-pricing"));
const FaultClassifier = lazy(() => import("@/pages/fault-classifier"));
const SeoCommandCenter = lazy(() => import("@/pages/seo-command-center"));
const AdminSeoOptimizer = lazy(() => import("@/pages/admin-seo-optimizer"));
const UtilityBillScanner = lazy(() => import("@/pages/utility-bill-scanner"));
const SmartLocationScout = lazy(() => import("@/pages/smart-location-scout"));
const CompetitorIntelligence = lazy(() => import("@/pages/competitor-intelligence"));
const EquipmentAppraiser = lazy(() => import("@/pages/equipment-appraiser"));
const DemographicClusterer = lazy(() => import("@/pages/demographic-clusterer"));
const SampleDemographicsReport = lazy(() => import("@/pages/sample-demographics-report"));
const ReportSuccess = lazy(() => import("@/pages/report-success"));
const MemoSuccess = lazy(() => import("@/pages/memo-success"));
const CreditSuccess = lazy(() => import("@/pages/credit-success"));
const UtilityLoadForecaster = lazy(() => import("@/pages/utility-load-forecaster"));
const PricingElasticity = lazy(() => import("@/pages/pricing-elasticity"));
const DeliveryRouteOptimizer = lazy(() => import("@/pages/delivery-route-optimizer"));
const MarketingAttribution = lazy(() => import("@/pages/marketing-attribution"));
const AIBookSuite = lazy(() => import("@/pages/ai-book-suite"));
const AICommandCenter = lazy(() => import("@/pages/ai-command-center"));
const BookStudio = lazy(() => import("@/pages/book-studio"));
const AIMediaStudio = lazy(() => import("@/pages/ai-media-studio"));
const ContentEditor = lazy(() => import("@/pages/content-editor"));
const LarrysCommandCenter = lazy(() => import("@/pages/larrys-command-center"));
const LarrysContentEmpire = lazy(() => import("@/pages/larrys-content-empire"));
const LarrysEditor = lazy(() => import("@/pages/larrys-editor"));
const AskLarry = lazy(() => import("@/pages/ask-larry"));

// Persona Hub Pages
const ForBuyers = lazy(() => import("@/pages/for-buyers"));
const ForOwners = lazy(() => import("@/pages/for-owners"));
const ForSellers = lazy(() => import("@/pages/for-sellers"));
const SellMyLaundromat = lazy(() => import("@/pages/seo/sell-my-laundromat"));
const LaundromatExpert = lazy(() => import("@/pages/laundromat-expert"));

// Calculator Pages
const Calculator = lazy(() => import("@/pages/calculator"));
const ROICalculator = lazy(() => import("@/pages/roi-calculator"));
const ROICalculatorAdvanced = lazy(() => import("@/pages/roi-calculator-advanced"));
const ROICalculatorEnhanced = lazy(() => import("@/pages/roi-calculator-enhanced"));
const ValuationCalculator = lazy(() => import("@/pages/valuation-calculator"));
const MyLaundromat = lazy(() => import("@/pages/my-laundromat"));
const TPDCalculator = lazy(() => import("@/pages/tpd-calculator"));
const LoanCalculator = lazy(() => import("@/pages/loan-calculator"));
const UtilityCalculator = lazy(() => import("@/pages/utility-calculator"));
const LaborCalculator = lazy(() => import("@/pages/labor-calculator"));
const LTVCalculator = lazy(() => import("@/pages/ltv-calculator"));
const UtilityRateForecaster = lazy(() => import("@/pages/utility-rate-forecaster"));
const CACCalculator = lazy(() => import("@/pages/cac-calculator"));
const LTVCACDashboard = lazy(() => import("@/pages/ltv-cac-dashboard"));
const WDFEfficiencyCalculator = lazy(() => import("@/pages/wdf-efficiency-calculator"));
const WDFMarginMaster = lazy(() => import("@/pages/wdf-margin-master"));
const WDFPricingOptimizer = lazy(() => import("@/pages/wdf-pricing-optimizer"));
const WhatIfAnalysis = lazy(() => import("@/pages/what-if-analysis"));
const EquipmentMixOptimizer = lazy(() => import("@/pages/equipment-mix-optimizer"));
const CalculatorsHub = lazy(() => import("@/pages/calculators"));
const CalculatorBuilder = lazy(() => import("@/pages/calculator-builder"));
const IndustryBenchmarksPage = lazy(() => import("@/pages/industry-benchmarks"));
const StaffingLevelCalculator = lazy(() => import("@/pages/staffing-level-calculator"));
const DowntimeCostCalculator = lazy(() => import("@/pages/downtime-cost-calculator"));
const BreakEvenCalculator = lazy(() => import("@/pages/break-even-calculator"));
const PotentialValueCalculator = lazy(() => import("@/pages/potential-value-calculator"));
const StartupCostEstimator = lazy(() => import("@/pages/startup-cost-estimator"));
const LaundromatPlanner = lazy(() => import("@/pages/laundromat-planner"));
const SimulatorPage = lazy(() => import("@/pages/simulator"));
const SimulatorComparePage = lazy(() => import("@/pages/simulator-compare"));
const DealsPage = lazy(() => import("@/pages/deals"));
const OutcomeFeedbackPage = lazy(() => import("@/pages/outcome-feedback"));
const DealWorkspace = lazy(() => import("@/pages/deal-workspace"));
const LaundromatPlanViewer = lazy(() => import("@/pages/laundromat-plan-viewer"));
const RetoolCalculator = lazy(() => import("@/pages/retool-calculator"));
const PostPurchaseProforma = lazy(() => import("@/pages/post-purchase-proforma"));
const FinancingScenarioMixer = lazy(() => import("@/pages/financing-scenario-mixer"));
const RouteProfitOptimizer = lazy(() => import("@/pages/route-profit-optimizer"));
const MarketGapFinder = lazy(() => import("@/pages/market-gap-finder"));
const DueDiligenceVerifier = lazy(() => import("@/pages/due-diligence-verifier"));
const CustomerChurnPredictor = lazy(() => import("@/pages/customer-churn-predictor"));
const RevenueDiversificationPlanner = lazy(() => import("@/pages/revenue-diversification-planner"));
const ExpansionFeasibilityScorecard = lazy(() => import("@/pages/expansion-feasibility-scorecard"));

// Platform Directory
const PlatformDirectory = lazy(() => import("@/pages/platform-directory"));
const LaundromatAcquisitionSystem = lazy(() => import("@/pages/laundromat-acquisition-system"));
const AcquisitionSuccess = lazy(() => import("@/pages/acquisition-success"));
const SuccessStories = lazy(() => import("@/pages/success-stories"));
const Unsubscribe = lazy(() => import("@/pages/unsubscribe"));

// CLEANBI Explorer (Immersive Map Experience)
const CleanBIExplorer = lazy(() => import("@/pages/cleanbi-explorer"));
const CleanBIReports = lazy(() => import("@/pages/cleanbi-reports"));
const LocationReports = lazy(() => import("@/pages/location-reports"));
const CleanbiFulfillment = lazy(() => import("@/pages/cleanbi-fulfillment"));
const AnalysisHub = lazy(() => import("@/pages/analysis-hub"));
const CLEANBIMarketReport = lazy(() => import("@/pages/cleanbi-market-report"));
const ExpansionPlanner = lazy(() => import("@/pages/expansion-planner"));
const HoodPage = lazy(() => import("@/pages/hood"));
const BulkAnalysis = lazy(() => import("@/pages/bulk-analysis"));
const ProductsHub = lazy(() => import("@/pages/products"));
const ListYourLaundromat = lazy(() => import("@/pages/list-your-laundromat"));

// Forum Pages
const Forum = lazy(() => import("@/pages/forum"));
const ForumCategory = lazy(() => import("@/pages/forum-category"));
const ForumTopic = lazy(() => import("@/pages/forum-topic"));
const ForumNewTopic = lazy(() => import("@/pages/forum-new-topic"));

// Community Features
const CommunityHub = lazy(() => import("@/pages/community"));
const JobsBoard = lazy(() => import("@/pages/jobs"));
const JobDetail = lazy(() => import("@/pages/job-detail"));
const StoreShowcase = lazy(() => import("@/pages/showcase"));

// Messages / Direct Messaging
const Messages = lazy(() => import("@/pages/messages"));

// Network / Community
const Network = lazy(() => import("@/pages/network"));
const Activity = lazy(() => import("@/pages/activity"));

// User Profile Features
const SavedAnalyses = lazy(() => import("@/pages/saved-analyses"));
const SavedListings = lazy(() => import("@/pages/saved-listings"));
const CompareListings = lazy(() => import("@/pages/compare-listings"));
const AnalyzeListing = lazy(() => import("@/pages/analyze-listing"));

// Marketplace & Equipment
// NOTE: pages/marketplace removed 2026-05 — was duplicate of laundromat-listings. /marketplace now redirects (see bottom of router).
const BuyLaundromat = lazy(() => import("@/pages/buy-laundromat"));
const Brokers = lazy(() => import("@/pages/brokers"));
const Classifieds = lazy(() => import("@/pages/classifieds"));
const ClassifiedsSubmit = lazy(() => import("@/pages/classifieds-submit"));
const EquipmentHub = lazy(() => import("@/pages/equipment-hub"));
const AAdvantageEquipment = lazy(() => import("@/pages/aadvantage-equipment"));
const BlueWhale = lazy(() => import("@/pages/blue-whale"));
const EquipmentFunding = lazy(() => import("@/pages/equipment-funding"));
const GetStarted = lazy(() => import("@/pages/get-started"));
const IntakeQualifier = lazy(() => import("@/pages/intake-qualifier"));
const IndustryEventsHub = lazy(() => import("@/pages/industry-events").then(m => ({ default: m.IndustryEventsHub })));
const IndustryEventDetail = lazy(() => import("@/pages/industry-events").then(m => ({ default: m.IndustryEventDetail })));
const EquipmentBlogList = lazy(() => import("@/pages/equipment-blog").then(m => ({ default: m.EquipmentBlogList })));
const EquipmentBlogPost = lazy(() => import("@/pages/equipment-blog").then(m => ({ default: m.EquipmentBlogPost })));
const EquipmentMarketplace = lazy(() => import("@/pages/equipment-marketplace"));
const DigitalShowroom = lazy(() => import("@/pages/digital-showroom"));
const EquipmentConfigurator = lazy(() => import("@/pages/equipment-configurator"));
const JoinDirectory = lazy(() => import("@/pages/join-directory"));
const EquipmentDetail = lazy(() => import("@/pages/equipment-detail"));
const EquipmentMatcher = lazy(() => import("@/pages/equipment-matcher"));
const EquipmentWizard = lazy(() => import("@/pages/equipment-wizard"));
const EquipmentGuides = lazy(() => import("@/pages/equipment-guides"));
const EquipmentDiagnostics = lazy(() => import("@/pages/equipment-diagnostics"));
const MachineScanner = lazy(() => import("@/pages/machine-scanner"));
const EquipmentFinancing = lazy(() => import("@/pages/equipment-financing"));
const PartsInventory = lazy(() => import("@/pages/parts-inventory"));
const ListEquipment = lazy(() => import("@/pages/list-equipment"));
const ListSupplies = lazy(() => import("@/pages/list-supplies"));
const ListServices = lazy(() => import("@/pages/list-services"));
const ListOnWashBizHub = lazy(() => import("@/pages/list-on-washbizhub"));

// Superstore
const Superstore = lazy(() => import("@/pages/superstore"));
const SuperstoreProduct = lazy(() => import("@/pages/superstore-product"));
const ProductComparison = lazy(() => import("@/pages/product-comparison"));
const BuyersGuides = lazy(() => import("@/pages/buyers-guides"));

// Website Builder
const WebsiteBuilder = lazy(() => import("@/pages/website-builder"));
const WebsiteTemplates = lazy(() => import("@/pages/website-templates"));
const PublishingDashboard = lazy(() => import("@/pages/publishing-dashboard"));

// Dashboards
const Dashboard = lazy(() => import("@/pages/dashboard"));
const OwnerCommandCenter = lazy(() => import("@/pages/owner-command-center"));
const CommandCenter = lazy(() => import("@/pages/command-center"));
const BusinessBuilder = lazy(() => import("@/pages/business-builder"));
const AffiliateDashboard = lazy(() => import("@/pages/affiliate-dashboard"));
const BrokerDashboard = lazy(() => import("@/pages/broker-dashboard"));
const BrokerStorefront = lazy(() => import("@/pages/broker-storefront"));
const BrokerStorefrontPage = lazy(() => import("@/pages/broker/[brokerId]"));
const BrokerSignup = lazy(() => import("@/pages/broker-signup"));
const BrokerPartners = lazy(() => import("@/pages/broker-partners"));
const VendorDashboard = lazy(() => import("@/pages/vendor-dashboard"));
const SellerDashboard = lazy(() => import("@/pages/seller-dashboard"));

// Courses & Learning
const Courses = lazy(() => import("@/pages/courses"));
const CourseDetail = lazy(() => import("@/pages/course-detail"));
const Lesson = lazy(() => import("@/pages/lesson"));
const LearningPage = lazy(() => import("@/pages/learning"));
const CoursesLanding = lazy(() => import("@/pages/landing/courses-landing"));
const ServiceTechAcademy = lazy(() => import("@/pages/service-tech-academy"));

// Journey Landing Pages
const LearnLanding = lazy(() => import("@/pages/landing/learn"));
const BuyLanding = lazy(() => import("@/pages/landing/buy"));
const SellLanding = lazy(() => import("@/pages/landing/sell"));
const OperateLanding = lazy(() => import("@/pages/landing/operate"));
const StartLanding = lazy(() => import("@/pages/landing/start"));
const FundLanding = lazy(() => import("@/pages/landing/fund"));
const PartnerLanding = lazy(() => import("@/pages/landing/partner"));
const ServiceLanding = lazy(() => import("@/pages/landing/service"));
const DistributorsLanding = lazy(() => import("@/pages/landing/distributors"));
const DistributorCommandCenter = lazy(() => import("@/pages/distributor-command-center"));
const ServiceAIEnterpriseDemo = lazy(() => import("@/pages/service-ai-enterprise-demo"));
const ServiceGuyAdmin = lazy(() => import("@/pages/service-guy-admin"));
const TechDashboard = lazy(() => import("@/pages/tech-dashboard"));
const MachineDetail = lazy(() => import("@/pages/machine-detail"));
const ServiceGuyDemo = lazy(() => import("@/pages/service-guy-demo"));
// Funding Pages
const FundingWizard = lazy(() => import("@/pages/funding-wizard"));
const FundingMatcher = lazy(() => import("@/pages/funding-matcher"));
const Funding = lazy(() => import("@/pages/funding"));
const FundingHub = lazy(() => import("@/pages/funding-hub"));
const FundingTypePage = lazy(() => import("@/pages/funding/[slug]"));
const Investors = lazy(() => import("@/pages/investors"));
const RealEstateFinancing = lazy(() => import("@/pages/real-estate-financing"));
const GoKapital = lazy(() => import("@/pages/gokapital"));
const WorkingCapitalFinancing = lazy(() => import("@/pages/working-capital-financing"));
const StartupFunding = lazy(() => import("@/pages/startup-funding"));
const AcquisitionsFunding = lazy(() => import("@/pages/acquisitions-funding"));
const RealEstateFunding = lazy(() => import("@/pages/real-estate-funding"));
const FastCashFunding = lazy(() => import("@/pages/fast-cash-funding"));
const SBAReadiness = lazy(() => import("@/pages/sba-readiness"));
const SBALoans = lazy(() => import("@/pages/sba-loans"));
const BusinessPlanGenerator = lazy(() => import("@/pages/business-plan-generator"));
const PreferredFundingGroupPage = lazy(() => import("@/pages/funding/preferred-funding-group"));
const GoKapitalPage = lazy(() => import("@/pages/funding/gokapital"));
const SouthEndCapitalPage = lazy(() => import("@/pages/funding/south-end-capital"));
const RokFinancialPage = lazy(() => import("@/pages/funding/rok-financial"));
const AdvanceFundsNetworkPage = lazy(() => import("@/pages/funding/advance-funds-network"));
const DavidAllenCapitalPage = lazy(() => import("@/pages/funding/david-allen-capital"));
const NationalBusinessCapitalPage = lazy(() => import("@/pages/funding/national-business-capital"));

// Listings & Vendors
const VendorsHub = lazy(() => import("@/pages/vendors-hub"));
const CityLanding = lazy(() => import("@/pages/city-landing"));
const AddListing = lazy(() => import("@/pages/add-listing"));
const ListingForm = lazy(() => import("@/pages/listing-form"));
const AddListingFromImage = lazy(() => import("@/pages/add-listing-from-image"));
const VendorForm = lazy(() => import("@/pages/vendor-form"));
const ListingDetail = lazy(() => import("@/pages/listing-detail"));
const FeaturedListings = lazy(() => import("@/pages/featured-listings"));
const LaundromatListings = lazy(() => import("@/pages/laundromat-listings"));
// NOTE: pages/listings removed 2026-05 — orphan, never rendered. /listings redirects to /laundromat-listings.
const Vendors = lazy(() => import("@/pages/vendors"));
const VendorStorefront = lazy(() => import("@/pages/vendor-store"));
const ProductDetail = lazy(() => import("@/pages/product-detail"));

// Business Directory
const ListBusiness = lazy(() => import("@/pages/list-business"));
const Directory = lazy(() => import("@/pages/directory"));
const DirectoryListing = lazy(() => import("@/pages/directory-listing"));

// State SEO Landing Pages
const StatesDirectory = lazy(() => import("@/pages/seo/states-directory"));
const StateLanding = lazy(() => import("@/pages/state-landing"));

// Parts & Repair
const Parts = lazy(() => import("@/pages/parts"));
const PartsStore = lazy(() => import("@/pages/parts-store"));
const PartsCatalogue = lazy(() => import("@/pages/parts-catalogue"));
const RepairGuide = lazy(() => import("@/pages/repair-guide"));
const ErrorCodes = lazy(() => import("@/pages/error-codes"));
const ErrorCodeDetail = lazy(() => import("@/pages/error-code-detail"));
const ErrorCodeScanner = lazy(() => import("@/pages/error-code-scanner"));
const FlowGuide = lazy(() => import("@/pages/flow-guide"));

// Utility Bill Auditor
const UtilityBillAuditor = lazy(() => import("@/pages/utility-bill-auditor"));

// Locator Pages
const Locator = lazy(() => import("@/pages/locator"));
const DistributorLocator = lazy(() => import("@/pages/distributor-locator"));
const EquipmentBuilder = lazy(() => import("@/pages/equipment-builder"));
const LaundromatLocatorPage = lazy(() => import("@/pages/laundromat-locator"));
const CleanbiMapPage = lazy(() => import("@/pages/cleanbi-map"));

// Advertising
const Advertising = lazy(() => import("@/pages/advertising"));
const AdBuilder = lazy(() => import("@/pages/ad-builder"));

// Consultation & Partners
const ConsultantInquiry = lazy(() => import("@/pages/consultant-inquiry"));
const Feedback = lazy(() => import("@/pages/feedback"));
const Consultation = lazy(() => import("@/pages/consultation"));
const AIConsultationCouncil = lazy(() => import("@/pages/washbizhub-consulting"));
const ConsultationLanding = lazy(() => import("@/pages/consultation-landing"));
const InsurancePartners = lazy(() => import("@/pages/insurance-partners"));
const LarryLarsen = lazy(() => import("@/pages/larry-larsen"));
const LarrysAcademy = lazy(() => import("@/pages/larrys-academy"));
const OurPartnership = lazy(() => import("@/pages/our-partnership"));
const KremersLaundryEquipment = lazy(() => import("@/pages/kremers-laundry-equipment"));

// Order Portal
const LaundryOrderPortal = lazy(() => import("@/pages/laundry-order-portal"));

// Engagement & User Features
const ScoreHistory = lazy(() => import("@/pages/score-history"));
const ReferralProgram = lazy(() => import("@/pages/referral-program"));
const Referrals = lazy(() => import("@/pages/referrals"));
const HelpCenter = lazy(() => import("@/pages/help-center"));

// Customer Portal
const CustomerPortal = lazy(() => import("@/pages/customer-portal"));

// Buyer Engagement System
const BuyerDashboard = lazy(() => import("@/pages/buyer-dashboard"));
const BuyerMessaging = lazy(() => import("@/pages/buyer-messaging"));
const ListingComparison = lazy(() => import("@/pages/listing-comparison"));

// Route Optimization (PUD Operations)
const RouteOptimization = lazy(() => import("@/pages/route-optimization"));
const DriverMobile = lazy(() => import("@/pages/driver-mobile"));
const CustomerTracking = lazy(() => import("@/pages/customer-tracking"));

// Other Pages
const Book = lazy(() => import("@/pages/book"));
const BookAdPreview = lazy(() => import("@/pages/book-ad-preview"));
const LaundromatBible = lazy(() => import("@/pages/laundromat-bible"));
const Doctrine = lazy(() => import("@/pages/doctrine"));
const DoctrineChapter = lazy(() => import("@/pages/doctrine-chapter"));
const Subscribe = lazy(() => import("@/pages/subscribe"));
const SubscriptionSuccess = lazy(() => import("@/pages/subscription-success"));
const FacebookGroup = lazy(() => import("@/pages/FacebookGroup"));
const AtmServices = lazy(() => import("@/pages/AtmServices"));
const LaundromatRevenueBoosters = lazy(() => import("@/pages/laundromat-revenue-boosters"));
const Templates = lazy(() => import("@/pages/templates"));
const Vault = lazy(() => import("@/pages/vault"));
const TemplateVault = lazy(() => import("@/pages/template-vault"));
const UserLibrary = lazy(() => import("@/pages/user-library"));
const VaultBusinessPlan = lazy(() => import("@/pages/vault/business-plan"));
const VaultLeaseChecklist = lazy(() => import("@/pages/vault/lease-checklist"));
const VaultTemplateDetail = lazy(() => import("@/pages/vault/template-detail"));
const Resources = lazy(() => import("@/pages/resources"));
const ResourceDetail = lazy(() => import("@/pages/resource-detail"));
const Settings = lazy(() => import("@/pages/settings"));
const AccountSubscription = lazy(() => import("@/pages/account-subscription"));
const DealAlerts = lazy(() => import("@/pages/deal-alerts"));
const ProfilePage = lazy(() => import("@/pages/profile"));
const Signup = lazy(() => import("@/pages/signup"));
const SignedOut = lazy(() => import("@/pages/signed-out"));
const AuthVerify = lazy(() => import("@/pages/auth-verify"));
const AuthCallback = lazy(() => import("@/pages/auth-callback"));
const ForgotPassword = lazy(() => import("@/pages/forgot-password"));
const VerifyEmail = lazy(() => import("@/pages/verify-email"));
const FindMyPurchases = lazy(() => import("@/pages/find-my-purchases"));
const MyReportsPage = lazy(() => import("@/pages/my-reports"));
const AffiliateBlogsPage = lazy(() => import("@/pages/affiliate-blogs"));
const PrivacyPolicy = lazy(() => import("@/pages/privacy"));
const TermsOfService = lazy(() => import("@/pages/terms"));
const RefundPolicy = lazy(() => import("@/pages/refund-policy"));
const RefundSelfService = lazy(() => import("@/pages/refund"));
const SmsConsent = lazy(() => import("@/pages/sms-consent"));
const LegalDisclaimer = lazy(() => import("@/pages/legal-disclaimer"));
const TransparencyPage = lazy(() => import("@/pages/transparency"));
const LaundromatIndustryStatistics = lazy(() => import("@/pages/laundromat-industry-statistics"));
const StateLaundromatStatistics = lazy(() => import("@/pages/state-laundromat-statistics"));
const EquipmentBrandPage = lazy(() => import("@/pages/equipment-brand"));
const EquipmentComparePage = lazy(() => import("@/pages/equipment-compare"));
const LaundromatAttendantSalary = lazy(() => import("@/pages/laundromat-attendant-salary"));
const WidgetEmbedPage = lazy(() => import("@/pages/widget-embed"));
const WidgetCLEANBI = lazy(() => import("@/pages/widget-cleanbi"));
const SbaLenderPackPage = lazy(() => import("@/pages/sba-lender-pack"));
const SbaLenderPackSuccessPage = lazy(() => import("@/pages/sba-lender-pack-success"));
const LandlordProspectusPage = lazy(() => import("@/pages/landlord-prospectus"));
const LandlordProspectusSuccessPage = lazy(() => import("@/pages/landlord-prospectus-success"));
const ProjectBinderPage = lazy(() => import("@/pages/project-binder"));
const ProjectBinderSuccessPage = lazy(() => import("@/pages/project-binder-success"));
const AdminDocumentOrdersPage = lazy(() => import("@/pages/admin/document-orders"));
const BuyerBundlePage = lazy(() => import("@/pages/buyer-bundle"));
const BuyerBundleSuccessPage = lazy(() => import("@/pages/buyer-bundle-success"));
const LeaseGraderPage = lazy(() => import("@/pages/lease-grader"));
const SiteScorePage = lazy(() => import("@/pages/sitescore"));
const SiteScoreExamplePage = lazy(() => import("@/pages/sitescore-example"));
const VerticalExplorerPage = lazy(() => import("@/pages/vertical-explorer"));
const FreeGradeForVideoPage = lazy(() => import("@/pages/free-grade-for-video"));
const UploadTestimonialPage = lazy(() => import("@/pages/upload-testimonial"));
const CustomersPage = lazy(() => import("@/pages/customers"));
const CleanbiSharePage = lazy(() => import("@/pages/cleanbi-share"));
const IndustryReport2026 = lazy(() => import("@/pages/industry-report-2026"));
const MarketplaceLanding = lazy(() => import("@/pages/landing/marketplace-landing"));
const ROICalculatorLanding = lazy(() => import("@/pages/landing/roi-calculator-landing"));
const UtilityBillLanding = lazy(() => import("@/pages/landing/utility-bill-landing"));
const SellLaundromatStatePage = lazy(() => import("@/pages/landing/sell-laundromat-state"));
const LaundromatForSaleCityPage = lazy(() => import("@/pages/landing/laundromats-for-sale-city"));
const LaundromatForSaleHubPage = lazy(() => import("@/pages/landing/laundromats-for-sale-city").then(m => ({ default: m.LaundromatForSaleHubPage })));
const PlanPage = lazy(() => import("@/pages/plan"));
const EvaluatePage = lazy(() => import("@/pages/evaluate"));
const PartnerPage = lazy(() => import("@/pages/partner"));

// SEO Landing Pages (Multi-keyword optimization)
const LaundromatValuationSEO = lazy(() => import("@/pages/seo/laundromat-valuation"));
const LaundromatForSaleSEO = lazy(() => import("@/pages/seo/laundromat-for-sale"));
const LaundromatDueDiligenceSEO = lazy(() => import("@/pages/seo/laundromat-due-diligence"));
const LaundromatLocationAnalysisSEO = lazy(() => import("@/pages/seo/laundromat-location-analysis"));
const LaundromatROICalculatorSEO = lazy(() => import("@/pages/seo/laundromat-roi-calculator"));
const LaundromatEquipmentRepairSEO = lazy(() => import("@/pages/seo/laundromat-equipment-repair"));
const HowToStartLaundromatSEO = lazy(() => import("@/pages/seo/how-to-start-laundromat"));
const LaundromatFinancingSEO = lazy(() => import("@/pages/seo/laundromat-financing"));
const LaundromatBusinessPlanSEO = lazy(() => import("@/pages/seo/laundromat-business-plan"));
const BuyCoinLaundrySEO = lazy(() => import("@/pages/seo/buy-coin-laundry"));
const LaundromatStartupCostCalculatorSEO = lazy(() => import("@/pages/seo/laundromat-startup-cost-calculator"));
const LaundromatEquipmentComparisonSEO = lazy(() => import("@/pages/seo/laundromat-equipment-comparison"));
const LaundromatLeaseChecklistSEO = lazy(() => import("@/pages/seo/laundromat-lease-checklist"));
const LaundromatLOITemplateSEO = lazy(() => import("@/pages/seo/laundromat-loi-template"));
const LaundromatOperationsChecklistSEO = lazy(() => import("@/pages/seo/laundromat-operations-checklist"));
const OPLSolutionsHub = lazy(() => import("@/pages/opl-solutions-hub"));
const OPLIndustryPageWrapper = lazy(() => import("@/pages/opl-industry-page-wrapper"));
const CleanbiReportCardPage = lazy(() => import("@/pages/cleanbi-report-card"));
const AcquisitionModelingPage = lazy(() => import("@/pages/acquisition-modeling"));
const CompetitorRadarPage = lazy(() => import("@/pages/competitor-radar"));
const MarketplaceInvoicePage = lazy(() => import("@/pages/marketplace-invoice"));
const AcquisitionLegalPackPage = lazy(() => import("@/pages/acquisition-legal-pack"));
const LegalDocPage = lazy(() => import("@/pages/legal-doc"));
const AdminSeoAuditPage = lazy(() => import("@/pages/admin-seo-audit"));
const AdminOutreachPage = lazy(() => import("@/pages/admin-outreach"));
const AdminFunnelPage = lazy(() => import("@/pages/admin/funnel"));
const AdminTrialsPage = lazy(() => import("@/pages/admin/trials"));
const AdminHomepageAnalyticsPage = lazy(() => import("@/pages/admin/homepage-analytics"));
const AdminBlastPage = lazy(() => import("@/pages/admin/blast"));
const AdminPerfectionRunsPage = lazy(() => import("@/pages/admin-perfection-runs"));
const LaundromatCityPage = lazy(() => import("@/pages/laundromat-city"));
const LaundromatZipPage = lazy(() => import("@/pages/laundromat-zip"));

function AdminGuard({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth() as any;
  const [, setLoc] = useLocation();
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.isAdmin)) {
      setLoc('/');
    }
  }, [isLoading, isAuthenticated, user, setLoc]);
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }
  if (!isAuthenticated || !user?.isAdmin) {
    return <div className="flex items-center justify-center h-screen">Redirecting...</div>;
  }
  return <>{children}</>;
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Static routes - essential for SEO */}
      <Route path="/" component={Home} />
      <Route path="/cleanbi-explorer">
        <Suspense fallback={<CleanbiPageSkeleton />}>
          <CleanBIExplorer />
        </Suspense>
      </Route>
      <Route path="/cleanbi-share">
        <Suspense fallback={<LoadingFallback />}>
          <CleanbiShare />
        </Suspense>
      </Route>
      <Route path="/cleanbi-reports">
        <Suspense fallback={<LoadingFallback />}>
          <CleanBIReports />
        </Suspense>
      </Route>
      <Route path="/location-reports">
        <Suspense fallback={<LoadingFallback />}>
          <LocationReports />
        </Suspense>
      </Route>
      <Route path="/cleanbi/fulfillment/:sessionId">
        <Suspense fallback={<LoadingFallback />}>
          <CleanbiFulfillment />
        </Suspense>
      </Route>
      <Route path="/analysis-hub">
        <Suspense fallback={<LoadingFallback />}>
          <AnalysisHub />
        </Suspense>
      </Route>
      <Route path="/reports">
        <Suspense fallback={<LoadingFallback />}>
          <AnalysisHub />
        </Suspense>
      </Route>
      <Route path="/market-report">
        <Suspense fallback={<LoadingFallback />}>
          <CLEANBIMarketReport />
        </Suspense>
      </Route>
      <Route path="/cleanbi-market-report">
        <Suspense fallback={<LoadingFallback />}>
          <CLEANBIMarketReport />
        </Suspense>
      </Route>
      <Route path="/cleanbi-methodology">
        <Suspense fallback={<LoadingFallback />}>
          <CLEANBIMethodology />
        </Suspense>
      </Route>
      <Route path="/methodology">
        <Suspense fallback={<LoadingFallback />}>
          <MethodologyPage />
        </Suspense>
      </Route>
      <Route path="/expansion-planner">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <ExpansionPlanner />
        </Suspense>
      </Route>
      <Route path="/hood/:zip">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <HoodPage />
        </Suspense>
      </Route>
      <Route path="/hood">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <HoodPage />
        </Suspense>
      </Route>
      <Route path="/bulk-analysis">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <BulkAnalysis />
        </Suspense>
      </Route>
      <Route path="/products">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <ProductsHub />
        </Suspense>
      </Route>
      <Route path="/list-your-laundromat">
        <Suspense fallback={<LoadingFallback />}>
          <ListYourLaundromat />
        </Suspense>
      </Route>
      <Route path="/sell-your-laundromat"><Redirect to="/list-your-laundromat" /></Route>
      <Route path="/equipment-vault"><Redirect to="/machine-scanner" /></Route>
      <Route path="/pricing"><Suspense fallback={<LoadingFallback />}><Pricing /></Suspense></Route>
      <Route path="/credits"><Suspense fallback={<LoadingFallback />}><Credits /></Suspense></Route>
      <Route path="/acquisition-memo-demo"><Suspense fallback={<LoadingFallback />}><AcquisitionMemoPage /></Suspense></Route>
      <Route path="/acquisition-memo"><Suspense fallback={<LoadingFallback />}><AcquisitionMemoLanding /></Suspense></Route>
      <Route path="/oplbi"><Suspense fallback={<LoadingFallback />}><OplbiLanding /></Suspense></Route>
      <Route path="/oplbi-success"><Suspense fallback={<LoadingFallback />}><OplbiSuccess /></Suspense></Route>
      <Route path="/oplbi-intake"><Suspense fallback={<LoadingFallback />}><OplbiIntake /></Suspense></Route>
      <Route path="/oplbi-calculator"><Suspense fallback={<LoadingFallback />}><OplbiCalculator /></Suspense></Route>
      <Route path="/oplbi/:slug"><Suspense fallback={<LoadingFallback />}><OplbiStatus /></Suspense></Route>
      <Route path="/oplbi-status"><Suspense fallback={<LoadingFallback />}><OplbiStatus /></Suspense></Route>
      <Route path="/cleanbi-canada"><Suspense fallback={<LoadingFallback />}><CleanBICanadaPage /></Suspense></Route>
      <Route path="/acquisition-memo/:slug"><Suspense fallback={<LoadingFallback />}><AcquisitionMemoPage /></Suspense></Route>
      <Route path="/my-memos"><Suspense fallback={<LoadingFallback />}><MyMemosPage /></Suspense></Route>
      <Route path="/my-reports"><Suspense fallback={<LoadingFallback />}><MyReportsPage /></Suspense></Route>
      <Route path="/find-my-purchases"><Suspense fallback={<LoadingFallback />}><FindMyPurchases /></Suspense></Route>
      <Route path="/shop"><Suspense fallback={<LoadingFallback />}><Shop /></Suspense></Route>
      <Route path="/events"><Suspense fallback={<LoadingFallback />}><Events /></Suspense></Route>
      <Route path="/leads"><Suspense fallback={<LoadingFallback />}><Leads /></Suspense></Route>
      <Route path="/qualifier">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier />
        </Suspense>
      </Route>
      <Route path="/lead-qualifier">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier />
        </Suspense>
      </Route>
      <Route path="/how-can-we-help">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier />
        </Suspense>
      </Route>
      <Route path="/funding-help">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier preselectedNeed="funding" />
        </Suspense>
      </Route>
      <Route path="/equipment-help">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier preselectedNeed="equipment" />
        </Suspense>
      </Route>
      <Route path="/consulting-help">
        <Suspense fallback={<LoadingFallback />}>
          <LeadQualifier preselectedNeed="consulting" />
        </Suspense>
      </Route>
      <Route path="/advertise"><Suspense fallback={<LoadingFallback />}><Advertise /></Suspense></Route>
      <Route path="/demo">
        <Suspense fallback={<LoadingFallback />}>
          <DemoShowcase />
        </Suspense>
      </Route>
      <Route path="/demos">
        <Suspense fallback={<LoadingFallback />}>
          <DemosPage />
        </Suspense>
      </Route>
      <Route path="/enterprise-pricing">
        <Suspense fallback={<LoadingFallback />}>
          <EnterprisePricing />
        </Suspense>
      </Route>
      <Route path="/enterprise-branding">
        <Suspense fallback={<LoadingFallback />}>
          <EnterpriseBranding />
        </Suspense>
      </Route>
      <Route path="/enterprise-branding/:distributorId">
        <Suspense fallback={<LoadingFallback />}>
          <EnterpriseBranding />
        </Suspense>
      </Route>
      <Route path="/enterprise-onboarding">
        <Suspense fallback={<LoadingFallback />}>
          <EnterpriseOnboarding />
        </Suspense>
      </Route>
      <Route path="/single-analysis">
        <Suspense fallback={<LoadingFallback />}>
          <SingleAnalysis />
        </Suspense>
      </Route>
      <Route path="/reports">
        <Suspense fallback={<LoadingFallback />}>
          <SingleAnalysis />
        </Suspense>
      </Route>
      <Route path="/blog"><Suspense fallback={<LoadingFallback />}><Blog /></Suspense></Route>
      <Route path="/blog/tag/:tag">
        <Suspense fallback={<LoadingFallback />}>
          <BlogTagPage />
        </Suspense>
      </Route>
      <Route path="/blog/state/:state">
        <Suspense fallback={<LoadingFallback />}>
          <BlogStatePage />
        </Suspense>
      </Route>
      <Route path="/blog/:id">
        <Suspense fallback={<LoadingFallback />}>
          <BlogPost />
        </Suspense>
      </Route>
      <Route path="/laundromat-startup-guides">
        <Suspense fallback={<LoadingFallback />}>
          <SizeGuidesHub />
        </Suspense>
      </Route>
      <Route path="/courses"><Suspense fallback={<LoadingFallback />}><CoursesHub /></Suspense></Route>
      <Route path="/academy"><Suspense fallback={<LoadingFallback />}><Academy /></Suspense></Route>
      <Route path="/forensic-academy">
        <Suspense fallback={<LoadingFallback />}>
          <ForensicAcademy />
        </Suspense>
      </Route>
      <Route path="/ai-book-suite">
        <Suspense fallback={<LoadingFallback />}>
          <AIBookSuite />
        </Suspense>
      </Route>
      <Route path="/book-studio">
        <Suspense fallback={<LoadingFallback />}>
          <BookStudio />
        </Suspense>
      </Route>
      <Route path="/media-studio">
        <Suspense fallback={<LoadingFallback />}>
          <AIMediaStudio />
        </Suspense>
      </Route>
      <Route path="/ai-media-studio">
        <Suspense fallback={<LoadingFallback />}>
          <AIMediaStudio />
        </Suspense>
      </Route>
      <Route path="/ai-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <AICommandCenter />
        </Suspense>
      </Route>
      <Route path="/larrys-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <LarrysCommandCenter />
        </Suspense>
      </Route>
      <Route path="/content-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <LarrysCommandCenter />
        </Suspense>
      </Route>
      <Route path="/larrys-content-empire">
        <Suspense fallback={<LoadingFallback />}>
          <LarrysContentEmpire />
        </Suspense>
      </Route>
      <Route path="/content-empire">
        <Suspense fallback={<LoadingFallback />}>
          <LarrysContentEmpire />
        </Suspense>
      </Route>
      <Route path="/larrys-editor">
        <Suspense fallback={<LoadingFallback />}>
          <AdminGuard><LarrysEditor /></AdminGuard>
        </Suspense>
      </Route>
      <Route path="/content-editor">
        <Suspense fallback={<LoadingFallback />}>
          <ContentEditor />
        </Suspense>
      </Route>
      <Route path="/content-editor/:id">
        <Suspense fallback={<LoadingFallback />}>
          <ContentEditor />
        </Suspense>
      </Route>
      <Route path="/ask-larry">
        <Suspense fallback={<LoadingFallback />}>
          <AskLarry />
        </Suspense>
      </Route>
      <Route path="/about-us"><Redirect to="/about" /></Route>
      <Route path="/about"><Suspense fallback={<LoadingFallback />}><AboutUs /></Suspense></Route>
      <Route path="/author/nick-kremers"><Suspense fallback={<LoadingFallback />}><AuthorNickKremers /></Suspense></Route>
      <Route path="/author-nick-kremers"><Suspense fallback={<LoadingFallback />}><AuthorNickKremers /></Suspense></Route>
      <Route path="/contact">
        <Suspense fallback={<LoadingFallback />}>
          <ContactPage />
        </Suspense>
      </Route>
      <Route path="/share-your-story">
        <Suspense fallback={<LoadingFallback />}>
          <ShareYourStoryPage />
        </Suspense>
      </Route>
      
      {/* Persona Hub Pages */}
      <Route path="/for-buyers">
        <Suspense fallback={<LoadingFallback />}>
          <ForBuyers />
        </Suspense>
      </Route>
      <Route path="/for-owners">
        <Suspense fallback={<LoadingFallback />}>
          <ForOwners />
        </Suspense>
      </Route>
      <Route path="/for-sellers">
        <Suspense fallback={<LoadingFallback />}>
          <ForSellers />
        </Suspense>
      </Route>
      <Route path="/sell-my-laundromat">
        <Suspense fallback={<LoadingFallback />}>
          <SellMyLaundromat />
        </Suspense>
      </Route>
      <Route path="/laundromat-expert">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatExpert />
        </Suspense>
      </Route>
      <Route path="/laundromat-ai">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatExpert />
        </Suspense>
      </Route>
      
      <Route path="/platform-directory"><Suspense fallback={<LoadingFallback />}><PlatformDirectory /></Suspense></Route>
      <Route path="/laundromat-acquisition-system"><Suspense fallback={<LoadingFallback />}><LaundromatAcquisitionSystem /></Suspense></Route>
      <Route path="/acquisition-success"><Suspense fallback={<LoadingFallback />}><AcquisitionSuccess /></Suspense></Route>
      <Route path="/success-stories"><Suspense fallback={<LoadingFallback />}><SuccessStories /></Suspense></Route>
      <Route path="/unsubscribe"><Suspense fallback={<LoadingFallback />}><Unsubscribe /></Suspense></Route>
      <Route path="/features"><Suspense fallback={<LoadingFallback />}><PlatformDirectory /></Suspense></Route>
      <Route path="/all-features"><Suspense fallback={<LoadingFallback />}><PlatformDirectory /></Suspense></Route>
      <Route path="/why-washbizhub"><Redirect to="/why" /></Route>
      <Route path="/why"><Suspense fallback={<LoadingFallback />}><WhyWashBizHub /></Suspense></Route>

      {/* SEO Landing Pages (Multi-keyword optimization) */}
      <Route path="/laundromat-valuation"><Redirect to="/valuation" /></Route>
      <Route path="/valuation">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatValuationSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-for-sale">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatForSaleSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-due-diligence">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatDueDiligenceSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-location-analysis">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatLocationAnalysisSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-roi-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatROICalculatorSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-equipment-repair">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatEquipmentRepairSEO />
        </Suspense>
      </Route>
      <Route path="/how-to-start-laundromat">
        <Suspense fallback={<LoadingFallback />}>
          <HowToStartLaundromatSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-financing">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatFinancingSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-business-plan">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatBusinessPlanSEO />
        </Suspense>
      </Route>
      <Route path="/buy-coin-laundry">
        <Suspense fallback={<LoadingFallback />}>
          <BuyCoinLaundrySEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-startup-cost-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatStartupCostCalculatorSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-equipment-comparison">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatEquipmentComparisonSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-lease-checklist">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatLeaseChecklistSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-loi-template">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatLOITemplateSEO />
        </Suspense>
      </Route>
      <Route path="/laundromat-operations-checklist">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatOperationsChecklistSEO />
        </Suspense>
      </Route>

      {/* Lazy-loaded routes wrapped in Suspense */}
      <Route path="/plan">
        <Suspense fallback={<LoadingFallback />}>
          <PlanPage />
        </Suspense>
      </Route>
      <Route path="/evaluate">
        <Suspense fallback={<LoadingFallback />}>
          <EvaluatePage />
        </Suspense>
      </Route>
      <Route path="/partner">
        <Suspense fallback={<LoadingFallback />}>
          <PartnerPage />
        </Suspense>
      </Route>

      {/* Design Studio / 3D Features */}
      <Route path="/design-studio">
        <Suspense fallback={<LoadingFallback />}>
          <DesignStudio />
        </Suspense>
      </Route>
      <Route path="/design-studio-pro">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <DesignStudioPro />
        </Suspense>
      </Route>

      {/* POS Command Center retired — folded into /my-laundromat?tab=operate.
          Server middleware in server/seo-middleware.ts 301's the legacy URLs. */}

      {/* IoT Dashboard - Machine Monitoring & Dynamic Pricing */}
      <Route path="/iot-dashboard">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <IoTDashboard />
        </Suspense>
      </Route>
      
      {/* Machine Booking System */}
      <Route path="/bookings">
        <Suspense fallback={<LoadingFallback />}>
          <Bookings />
        </Suspense>
      </Route>
      <Route path="/book-machine">
        <Suspense fallback={<LoadingFallback />}>
          <Bookings />
        </Suspense>
      </Route>
      <Route path="/booking-management">
        <Suspense fallback={<LoadingFallback />}>
          <BookingManagement />
        </Suspense>
      </Route>
      <Route path="/pos-landing">
        <Suspense fallback={<LoadingFallback />}>
          <PosLanding />
        </Suspense>
      </Route>
      <Route path="/pos-suite">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <PosSuite />
        </Suspense>
      </Route>
      <Route path="/marketing-loyalty">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <MarketingLoyalty />
        </Suspense>
      </Route>
      <Route path="/qr-generator">
        <Suspense fallback={<LoadingFallback />}>
          <QRGenerator />
        </Suspense>
      </Route>
      <Route path="/tools/qr-generator">
        <Suspense fallback={<LoadingFallback />}>
          <QRGenerator />
        </Suspense>
      </Route>

      {/* Engagement & User Features */}
      <Route path="/score-history">
        <Suspense fallback={<LoadingFallback />}>
          <ScoreHistory />
        </Suspense>
      </Route>
      <Route path="/referral-program">
        <Suspense fallback={<LoadingFallback />}>
          <ReferralProgram />
        </Suspense>
      </Route>
      <Route path="/referrals">
        <Suspense fallback={<LoadingFallback />}>
          <Referrals />
        </Suspense>
      </Route>
      <Route path="/help-center">
        <Suspense fallback={<LoadingFallback />}>
          <HelpCenter />
        </Suspense>
      </Route>

      {/* Industry Benchmarks */}
      <Route path="/industry-benchmarks">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryBenchmarksPage />
        </Suspense>
      </Route>

      {/* Industry Events & Trade Shows */}
      <Route path="/industry-events">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryEventsHub />
        </Suspense>
      </Route>
      <Route path="/industry-events/:eventId">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryEventDetail />
        </Suspense>
      </Route>

      {/* Calculator Routes */}
      <Route path="/calculators">
        <Suspense fallback={<LoadingFallback />}>
          <CalculatorsHub />
        </Suspense>
      </Route>
      <Route path="/calculators-suite">
        <Redirect to="/calculators" />
      </Route>
      <Route path="/calculators/builder">
        <Suspense fallback={<LoadingFallback />}>
          <CalculatorBuilder />
        </Suspense>
      </Route>
      <Route path="/calculator-builder">
        <Suspense fallback={<LoadingFallback />}>
          <CalculatorBuilder />
        </Suspense>
      </Route>
      <Route path="/calculator-marketplace">
        <Redirect to="/calculators" />
      </Route>
      <Route path="/tools">
        <Redirect to="/calculators" />
      </Route>
      <Route path="/calc/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <CalculatorsHub />
        </Suspense>
      </Route>
      <Route path="/calculator">
        <Suspense fallback={<LoadingFallback />}>
          <Calculator />
        </Suspense>
      </Route>
      <Route path="/roi-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <ROICalculator />
        </Suspense>
      </Route>
      <Route path="/roi-calculator-advanced">
        <Suspense fallback={<LoadingFallback />}>
          <ROICalculatorAdvanced />
        </Suspense>
      </Route>
      <Route path="/roi-calculator-enhanced">
        <Suspense fallback={<LoadingFallback />}>
          <ROICalculatorEnhanced />
        </Suspense>
      </Route>
      <Route path="/valuation-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <ValuationCalculator />
        </Suspense>
      </Route>
      <Route path="/tpd-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <TPDCalculator />
        </Suspense>
      </Route>
      <Route path="/loan-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <LoanCalculator />
        </Suspense>
      </Route>
      <Route path="/utility-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityCalculator />
        </Suspense>
      </Route>
      <Route path="/labor-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <LaborCalculator />
        </Suspense>
      </Route>
      <Route path="/ltv-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <LTVCalculator />
        </Suspense>
      </Route>
      <Route path="/customer-churn-predictor">
        <Suspense fallback={<LoadingFallback />}>
          <CustomerChurnPredictor />
        </Suspense>
      </Route>
      <Route path="/revenue-diversification-planner">
        <Suspense fallback={<LoadingFallback />}>
          <RevenueDiversificationPlanner />
        </Suspense>
      </Route>
      <Route path="/expansion-feasibility-scorecard">
        <Suspense fallback={<LoadingFallback />}>
          <ExpansionFeasibilityScorecard />
        </Suspense>
      </Route>
      <Route path="/utility-rate-forecaster">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityRateForecaster />
        </Suspense>
      </Route>
      <Route path="/utility-bill-scanner">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityBillScanner />
        </Suspense>
      </Route>
      <Route path="/equipment-appraiser">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentAppraiser />
        </Suspense>
      </Route>
      <Route path="/smart-location-scout">
        <Suspense fallback={<LoadingFallback />}>
          <SmartLocationScout />
        </Suspense>
      </Route>
      <Route path="/competitor-intelligence">
        <Suspense fallback={<LoadingFallback />}>
          <CompetitorIntelligence />
        </Suspense>
      </Route>
      <Route path="/demographic-clusterer">
        <Suspense fallback={<LoadingFallback />}>
          <DemographicClusterer />
        </Suspense>
      </Route>
      <Route path="/sample-demographics-report">
        <Suspense fallback={<LoadingFallback />}>
          <SampleDemographicsReport />
        </Suspense>
      </Route>
      <Route path="/report-success">
        <Suspense fallback={<LoadingFallback />}>
          <ReportSuccess />
        </Suspense>
      </Route>
      <Route path="/memo-success">
        <Suspense fallback={<LoadingFallback />}>
          <MemoSuccess />
        </Suspense>
      </Route>
      <Route path="/credits/success">
        <Suspense fallback={<LoadingFallback />}>
          <CreditSuccess />
        </Suspense>
      </Route>
      <Route path="/utility-load-forecaster">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityLoadForecaster />
        </Suspense>
      </Route>
      <Route path="/pricing-elasticity">
        <Suspense fallback={<LoadingFallback />}>
          <PricingElasticity />
        </Suspense>
      </Route>
      <Route path="/delivery-route-optimizer">
        <Suspense fallback={<LoadingFallback />}>
          <DeliveryRouteOptimizer />
        </Suspense>
      </Route>
      <Route path="/marketing-attribution">
        <Suspense fallback={<LoadingFallback />}>
          <MarketingAttribution />
        </Suspense>
      </Route>
      <Route path="/cac-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <CACCalculator />
        </Suspense>
      </Route>
      <Route path="/ltv-cac-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <LTVCACDashboard />
        </Suspense>
      </Route>
      <Route path="/wdf-efficiency-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <WDFEfficiencyCalculator />
        </Suspense>
      </Route>
      <Route path="/wdf-margin-master">
        <Suspense fallback={<LoadingFallback />}>
          <WDFMarginMaster />
        </Suspense>
      </Route>
      <Route path="/wdf-pricing-optimizer">
        <Suspense fallback={<LoadingFallback />}>
          <WDFPricingOptimizer />
        </Suspense>
      </Route>
      <Route path="/what-if-analysis">
        <Suspense fallback={<LoadingFallback />}>
          <WhatIfAnalysis />
        </Suspense>
      </Route>
      <Route path="/equipment-mix-optimizer">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentMixOptimizer />
        </Suspense>
      </Route>
      <Route path="/staffing-level-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <StaffingLevelCalculator />
        </Suspense>
      </Route>
      <Route path="/downtime-cost-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <DowntimeCostCalculator />
        </Suspense>
      </Route>
      <Route path="/break-even-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <BreakEvenCalculator />
        </Suspense>
      </Route>
      <Route path="/potential-value-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <PotentialValueCalculator />
        </Suspense>
      </Route>
      <Route path="/startup-cost-estimator">
        <Suspense fallback={<LoadingFallback />}>
          <StartupCostEstimator />
        </Suspense>
      </Route>
      <Route path="/laundromat-planner">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatPlanner />
        </Suspense>
      </Route>
      <Route path="/simulator/compare">
        <Suspense fallback={<LoadingFallback />}>
          <SimulatorComparePage />
        </Suspense>
      </Route>
      <Route path="/simulator">
        <Suspense fallback={<LoadingFallback />}>
          <SimulatorPage />
        </Suspense>
      </Route>
      <Route path="/outcome-feedback">
        <Suspense fallback={<LoadingFallback />}>
          <OutcomeFeedbackPage />
        </Suspense>
      </Route>
      <Route path="/deals/demo">
        <Suspense fallback={<LoadingFallback />}>
          <DealWorkspace demo />
        </Suspense>
      </Route>
      <Route path="/deals/share/:token">
        {(params) => (
          <Suspense fallback={<LoadingFallback />}>
            <DealWorkspace token={params.token} />
          </Suspense>
        )}
      </Route>
      <Route path="/deals/:id">
        {(params) => (
          <Suspense fallback={<LoadingFallback />}>
            <DealWorkspace dealId={params.id} />
          </Suspense>
        )}
      </Route>
      <Route path="/deals">
        <Suspense fallback={<LoadingFallback />}>
          <DealsPage />
        </Suspense>
      </Route>
      <Route path="/laundromat-plan/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatPlanViewer />
        </Suspense>
      </Route>
      <Route path="/retool-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <RetoolCalculator />
        </Suspense>
      </Route>
      <Route path="/post-purchase-proforma">
        <Suspense fallback={<LoadingFallback />}>
          <PostPurchaseProforma />
        </Suspense>
      </Route>
      <Route path="/financing-scenario-mixer">
        <Suspense fallback={<LoadingFallback />}>
          <FinancingScenarioMixer />
        </Suspense>
      </Route>
      <Route path="/route-profit-optimizer">
        <Suspense fallback={<LoadingFallback />}>
          <RouteProfitOptimizer />
        </Suspense>
      </Route>
      <Route path="/market-gap-finder">
        <Suspense fallback={<LoadingFallback />}>
          <MarketGapFinder />
        </Suspense>
      </Route>
      <Route path="/due-diligence-verifier">
        <Suspense fallback={<LoadingFallback />}>
          <DueDiligenceVerifier />
        </Suspense>
      </Route>

      {/* Dashboards */}
      <Route path="/owner">
        <Suspense fallback={<LoadingFallback />}>
          <OwnerCommandCenter />
        </Suspense>
      </Route>
      <Route path="/owner-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <OwnerCommandCenter />
        </Suspense>
      </Route>
      <Route path="/route-optimization">
        <Suspense fallback={<LoadingFallback />}>
          <RouteOptimization />
        </Suspense>
      </Route>
      <Route path="/driver">
        <Suspense fallback={<LoadingFallback />}>
          <DriverMobile />
        </Suspense>
      </Route>
      <Route path="/track/:token">
        <Suspense fallback={<LoadingFallback />}>
          <CustomerTracking />
        </Suspense>
      </Route>
      {/* /my-laundromat + /my-business retired — both 301 to /my-laundromat */}
      <Route path="/my-laundromat">
        <Suspense fallback={<LoadingFallback />}>
          <MyLaundromat />
        </Suspense>
      </Route>
      <Route path="/business-builder">
        <Suspense fallback={<LoadingFallback />}>
          <BusinessBuilder />
        </Suspense>
      </Route>
      <Route path="/build-my-business">
        <Suspense fallback={<LoadingFallback />}>
          <BusinessBuilder />
        </Suspense>
      </Route>
      <Route path="/affiliate">
        <Suspense fallback={<LoadingFallback />}>
          <AffiliateDashboard />
        </Suspense>
      </Route>
      <Route path="/affiliate-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <AffiliateDashboard />
        </Suspense>
      </Route>
      <Route path="/broker">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerDashboard />
        </Suspense>
      </Route>
      <Route path="/broker-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerDashboard />
        </Suspense>
      </Route>
      <Route path="/broker/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerStorefront />
        </Suspense>
      </Route>
      <Route path="/brokers/:brokerId">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerStorefrontPage />
        </Suspense>
      </Route>
      <Route path="/broker-signup">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerSignup />
        </Suspense>
      </Route>
      <Route path="/broker-partners">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerPartners />
        </Suspense>
      </Route>
      <Route path="/become-a-laundromat-broker">
        <Suspense fallback={<LoadingFallback />}>
          <BrokerPartners />
        </Suspense>
      </Route>
      <Route path="/vendor-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <VendorDashboard />
        </Suspense>
      </Route>
      <Route path="/seller-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <SellerDashboard />
        </Suspense>
      </Route>
      <Route path="/seller">
        <Suspense fallback={<LoadingFallback />}>
          <SellerDashboard />
        </Suspense>
      </Route>

      {/* Order Portal */}
      <Route path="/order">
        <Suspense fallback={<LoadingFallback />}>
          <LaundryOrderPortal />
        </Suspense>
      </Route>
      <Route path="/laundry-order">
        <Suspense fallback={<LoadingFallback />}>
          <LaundryOrderPortal />
        </Suspense>
      </Route>

      {/* Customer Portal */}
      <Route path="/customer-portal">
        <Suspense fallback={<LoadingFallback />}>
          <CustomerPortal />
        </Suspense>
      </Route>

      {/* Website Builder */}
      <Route path="/website-builder">
        <Suspense fallback={<LoadingFallback />}>
          <WebsiteBuilder />
        </Suspense>
      </Route>
      <Route path="/website-templates">
        <Suspense fallback={<LoadingFallback />}>
          <WebsiteTemplates />
        </Suspense>
      </Route>
      <Route path="/publishing-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <PublishingDashboard />
        </Suspense>
      </Route>

      {/* Funding */}
      <Route path="/funding-matcher">
        <Suspense fallback={<LoadingFallback />}>
          <FundingMatcher />
        </Suspense>
      </Route>
      <Route path="/matcher">
        <Suspense fallback={<LoadingFallback />}>
          <FundingMatcher />
        </Suspense>
      </Route>
      <Route path="/funding-wizard">
        <Suspense fallback={<LoadingFallback />}>
          <FundingWizard />
        </Suspense>
      </Route>
      <Route path="/funding">
        <Suspense fallback={<LoadingFallback />}>
          <Funding />
        </Suspense>
      </Route>
      <Route path="/funding-hub">
        <Suspense fallback={<LoadingFallback />}>
          <FundingHub />
        </Suspense>
      </Route>
      <Route path="/funding/sba-laundromat-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/equipment-financing">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/working-capital-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/business-line-of-credit">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/bridge-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/commercial-real-estate-financing">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/startup-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/term-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/merchant-cash-advance">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/accounts-receivable-financing">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/franchise-financing">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/funding/small-business-loans">
        <Suspense fallback={<LoadingFallback />}>
          <FundingTypePage />
        </Suspense>
      </Route>
      <Route path="/equipment-financing">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentFinancing />
        </Suspense>
      </Route>
      <Route path="/real-estate-financing">
        <Suspense fallback={<LoadingFallback />}>
          <RealEstateFinancing />
        </Suspense>
      </Route>
      <Route path="/gokapital">
        <Suspense fallback={<LoadingFallback />}>
          <GoKapital />
        </Suspense>
      </Route>
      <Route path="/working-capital-financing">
        <Suspense fallback={<LoadingFallback />}>
          <WorkingCapitalFinancing />
        </Suspense>
      </Route>
      <Route path="/startup-funding">
        <Suspense fallback={<LoadingFallback />}>
          <StartupFunding />
        </Suspense>
      </Route>
      <Route path="/funding/preferred-funding-group">
        <PageTransition>
          <PreferredFundingGroupPage />
        </PageTransition>
      </Route>
      <Route path="/funding/gokapital">
        <PageTransition>
          <GoKapitalPage />
        </PageTransition>
      </Route>
      <Route path="/funding/south-end-capital">
        <PageTransition>
          <SouthEndCapitalPage />
        </PageTransition>
      </Route>
      <Route path="/funding/rok-financial">
        <PageTransition>
          <RokFinancialPage />
        </PageTransition>
      </Route>
      <Route path="/funding/advance-funds-network">
        <PageTransition>
          <AdvanceFundsNetworkPage />
        </PageTransition>
      </Route>
      <Route path="/funding/david-allen-capital">
        <PageTransition>
          <DavidAllenCapitalPage />
        </PageTransition>
      </Route>
      <Route path="/funding/national-business-capital">
        <PageTransition>
          <NationalBusinessCapitalPage />
        </PageTransition>
      </Route>
      <Route path="/acquisitions-funding">
        <Suspense fallback={<LoadingFallback />}>
          <AcquisitionsFunding />
        </Suspense>
      </Route>
      <Route path="/real-estate-funding">
        <Suspense fallback={<LoadingFallback />}>
          <RealEstateFunding />
        </Suspense>
      </Route>
      <Route path="/fast-cash-funding">
        <Suspense fallback={<LoadingFallback />}>
          <FastCashFunding />
        </Suspense>
      </Route>
      <Route path="/sba-readiness">
        <Suspense fallback={<LoadingFallback />}>
          <SBAReadiness />
        </Suspense>
      </Route>
      <Route path="/sba-loans">
        <Suspense fallback={<LoadingFallback />}>
          <SBALoans />
        </Suspense>
      </Route>
      <Route path="/sba-loan-checker">
        <Suspense fallback={<LoadingFallback />}>
          <SBALoans />
        </Suspense>
      </Route>
      <Route path="/business-plan-generator">
        <Suspense fallback={<LoadingFallback />}>
          <BusinessPlanGenerator />
        </Suspense>
      </Route>
      <Route path="/insurance-partners">
        <Suspense fallback={<LoadingFallback />}>
          <InsurancePartners />
        </Suspense>
      </Route>
      <Route path="/investors">
        <Suspense fallback={<LoadingFallback />}>
          <Investors />
        </Suspense>
      </Route>

      {/* Journey Landing Pages */}
      <Route path="/learn">
        <Suspense fallback={<LoadingFallback />}>
          <LearnLanding />
        </Suspense>
      </Route>
      <Route path="/buy">
        <Suspense fallback={<LoadingFallback />}>
          <BuyLanding />
        </Suspense>
      </Route>
      <Route path="/sell">
        <Suspense fallback={<LoadingFallback />}>
          <SellLanding />
        </Suspense>
      </Route>
      <Route path="/operate">
        <Suspense fallback={<LoadingFallback />}>
          <OperateLanding />
        </Suspense>
      </Route>
      <Route path="/start">
        <Suspense fallback={<LoadingFallback />}>
          <StartLanding />
        </Suspense>
      </Route>
      <Route path="/fund">
        <Suspense fallback={<LoadingFallback />}>
          <FundLanding />
        </Suspense>
      </Route>
      <Route path="/partner">
        <Suspense fallback={<LoadingFallback />}>
          <PartnerLanding />
        </Suspense>
      </Route>
      <Route path="/service">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceLanding />
        </Suspense>
      </Route>
      <Route path="/distributors">
        <Suspense fallback={<LoadingFallback />}>
          <DistributorsLanding />
        </Suspense>
      </Route>
      <Route path="/distributor-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <DistributorCommandCenter />
        </Suspense>
      </Route>
      <Route path="/service-ai-demo">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceAIEnterpriseDemo />
        </Suspense>
      </Route>

      {/* Superstore */}
      <Route path="/superstore">
        <Suspense fallback={<LoadingFallback />}>
          <Superstore />
        </Suspense>
      </Route>
      <Route path="/superstore/product/:asin">
        <Suspense fallback={<LoadingFallback />}>
          <SuperstoreProduct />
        </Suspense>
      </Route>
      <Route path="/superstore/compare">
        <Suspense fallback={<LoadingFallback />}>
          <ProductComparison />
        </Suspense>
      </Route>
      <Route path="/buyers-guides">
        <Suspense fallback={<LoadingFallback />}>
          <BuyersGuides />
        </Suspense>
      </Route>

      {/* Courses & Learning */}
      <Route path="/courses/:courseId">
        <Suspense fallback={<LoadingFallback />}>
          <CourseDetail />
        </Suspense>
      </Route>
      <Route path="/courses/:courseId/lessons/:lessonId">
        <Suspense fallback={<LoadingFallback />}>
          <Lesson />
        </Suspense>
      </Route>
      <Route path="/learning">
        <Suspense fallback={<LoadingFallback />}>
          <LearningPage />
        </Suspense>
      </Route>
      <Route path="/courses-landing">
        <Suspense fallback={<LoadingFallback />}>
          <CoursesLanding />
        </Suspense>
      </Route>
      <Route path="/service-tech-academy">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceTechAcademy />
        </Suspense>
      </Route>

      {/* Book & Content */}
      <Route path="/book">
        <Suspense fallback={<LoadingFallback />}>
          <Book />
        </Suspense>
      </Route>
      <Route path="/laundromat-bible">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatBible />
        </Suspense>
      </Route>
      <Route path="/playbook">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatBible />
        </Suspense>
      </Route>
      <Route path="/book-ad-preview">
        <Suspense fallback={<LoadingFallback />}>
          <BookAdPreview />
        </Suspense>
      </Route>
      <Route path="/doctrine">
        <Suspense fallback={<LoadingFallback />}>
          <Doctrine />
        </Suspense>
      </Route>
      <Route path="/doctrine/:chapterId">
        <Suspense fallback={<LoadingFallback />}>
          <DoctrineChapter />
        </Suspense>
      </Route>

      {/* AI Features */}
      <Route path="/ai-blogging">
        <Suspense fallback={<LoadingFallback />}>
          <AIBlogging />
        </Suspense>
      </Route>
      <Route path="/blog-factory">
        <Suspense fallback={<LoadingFallback />}>
          <BlogFactory />
        </Suspense>
      </Route>
      <Route path="/admin-perfection-runs">
        <Suspense fallback={<LoadingFallback />}>
          <AdminPerfectionRunsPage />
        </Suspense>
      </Route>
      <Route path="/admin/perfection-runs">
        <Suspense fallback={<LoadingFallback />}>
          <AdminPerfectionRunsPage />
        </Suspense>
      </Route>
      <Route path="/admin/white-label">
        <Suspense fallback={<LoadingFallback />}>
          <WhiteLabelAdmin />
        </Suspense>
      </Route>
      <Route path="/developers">
        <Suspense fallback={<LoadingFallback />}>
          <DeveloperPortal />
        </Suspense>
      </Route>
      <Route path="/api-docs">
        <Suspense fallback={<LoadingFallback />}>
          <DeveloperPortal />
        </Suspense>
      </Route>
      <Route path="/seo-optimizer">
        <Suspense fallback={<LoadingFallback />}>
          <SEOOptimizer />
        </Suspense>
      </Route>
      <Route path="/admin/seo-rank-tracker">
        <Suspense fallback={<LoadingFallback />}>
          <AdminSeoOptimizer />
        </Suspense>
      </Route>
      <Route path="/seo">
        <Suspense fallback={<LoadingFallback />}>
          <SeoCommandCenter />
        </Suspense>
      </Route>
      <Route path="/seo-command-center">
        <Suspense fallback={<LoadingFallback />}>
          <SeoCommandCenter />
        </Suspense>
      </Route>
      <Route path="/ai-content-studio">
        <Suspense fallback={<LoadingFallback />}>
          <AIContentStudio />
        </Suspense>
      </Route>
      <Route path="/service-guy-ai/guides/:flowId">
        <Suspense fallback={<LoadingFallback />}>
          <FlowGuide />
        </Suspense>
      </Route>
      <Route path="/service-guy-ai">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceGuyAI />
        </Suspense>
      </Route>
      <Route path="/tech-dashboard">
        <Suspense fallback={<LoadingFallback />}>
          <TechDashboard />
        </Suspense>
      </Route>
      <Route path="/machine/:id">
        <Suspense fallback={<LoadingFallback />}>
          <MachineDetail />
        </Suspense>
      </Route>
      <Route path="/service-guy-admin">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceGuyAdmin />
        </Suspense>
      </Route>
      <Route path="/service-guy-demo">
        <Suspense fallback={<LoadingFallback />}>
          <ServiceGuyDemo />
        </Suspense>
      </Route>
      <Route path="/fault-classifier">
        <Suspense fallback={<LoadingFallback />}>
          <FaultClassifier />
        </Suspense>
      </Route>

      {/* Marketplace & Equipment */}
      {/* /marketplace removed 2026-05 — see redirect at bottom of router */}
      <Route path="/buy-laundromat">
        <Suspense fallback={<LoadingFallback />}>
          <BuyLaundromat />
        </Suspense>
      </Route>
      <Route path="/brokers">
        <Suspense fallback={<LoadingFallback />}>
          <Brokers />
        </Suspense>
      </Route>
      <Route path="/marketplace-landing">
        <Suspense fallback={<LoadingFallback />}>
          <MarketplaceLanding />
        </Suspense>
      </Route>
      <Route path="/landing/roi-calculator">
        <Suspense fallback={<LoadingFallback />}>
          <ROICalculatorLanding />
        </Suspense>
      </Route>
      <Route path="/landing/utility-bill">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityBillLanding />
        </Suspense>
      </Route>
      <Route path="/commercial-washer-appraiser">
        <Suspense fallback={<LoadingFallback />}>
          <CommercialWasherAppraiserPage />
        </Suspense>
      </Route>
      <Route path="/laundromat-due-diligence-checklist-pdf">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatDueDiligenceChecklistPdfPage />
        </Suspense>
      </Route>
      <Route path="/sell-laundromat/:state">
        <Suspense fallback={<LoadingFallback />}>
          <SellLaundromatStatePage />
        </Suspense>
      </Route>
      <Route path="/laundromats-for-sale/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatForSaleCityPage />
        </Suspense>
      </Route>
      <Route path="/laundromats-for-sale">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatForSaleHubPage />
        </Suspense>
      </Route>
      <Route path="/equipment">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentHub />
        </Suspense>
      </Route>
      <Route path="/equipment/blog">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentBlogList />
        </Suspense>
      </Route>
      <Route path="/equipment/blog/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentBlogPost />
        </Suspense>
      </Route>
      
      {/* Industry Events */}
      <Route path="/events">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryEventsHub />
        </Suspense>
      </Route>
      <Route path="/events/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryEventDetail />
        </Suspense>
      </Route>
      
      <Route path="/equipment-marketplace">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentMarketplace />
        </Suspense>
      </Route>
      <Route path="/digital-showroom">
        <Suspense fallback={<LoadingFallback />}>
          <DigitalShowroom />
        </Suspense>
      </Route>
      <Route path="/equipment-configurator">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentConfigurator />
        </Suspense>
      </Route>
      <Route path="/showroom">
        <Suspense fallback={<LoadingFallback />}>
          <DigitalShowroom />
        </Suspense>
      </Route>
      <Route path="/join-directory">
        <Suspense fallback={<LoadingFallback />}>
          <JoinDirectory />
        </Suspense>
      </Route>
      <Route path="/equipment-for-sale">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentMarketplace />
        </Suspense>
      </Route>
      <Route path="/equipment/compare/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentComparePage />
        </Suspense>
      </Route>
      <Route path="/equipment/:id">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentDetail />
        </Suspense>
      </Route>
      <Route path="/equipment-matcher">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentMatcher />
        </Suspense>
      </Route>
      <Route path="/equipment-wizard">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentWizard />
        </Suspense>
      </Route>
      <Route path="/equipment-guides">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentGuides />
        </Suspense>
      </Route>
      <Route path="/aadvantage-equipment">
        <Suspense fallback={<LoadingFallback />}>
          <AAdvantageEquipment />
        </Suspense>
      </Route>
      <Route path="/bluewhaleusa">
        <Suspense fallback={<LoadingFallback />}>
          <BlueWhale />
        </Suspense>
      </Route>
      <Route path="/blue-whale">
        <Suspense fallback={<LoadingFallback />}>
          <BlueWhale />
        </Suspense>
      </Route>
      <Route path="/bluewhale">
        <Suspense fallback={<LoadingFallback />}>
          <BlueWhale />
        </Suspense>
      </Route>
      <Route path="/blue-whale-equipment">
        <Suspense fallback={<LoadingFallback />}>
          <BlueWhale />
        </Suspense>
      </Route>
      <Route path="/aadvantage">
        <Suspense fallback={<LoadingFallback />}>
          <AAdvantageEquipment />
        </Suspense>
      </Route>
      <Route path="/dexter-equipment">
        <Suspense fallback={<LoadingFallback />}>
          <AAdvantageEquipment />
        </Suspense>
      </Route>
      <Route path="/on-premise-laundry">
        <Suspense fallback={<LoadingFallback />}>
          <OPLSolutionsHub />
        </Suspense>
      </Route>
      <Route path="/on-premise-laundry/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <OPLIndustryPageWrapper />
        </Suspense>
      </Route>
      <Route path="/opl">
        <Suspense fallback={<LoadingFallback />}>
          <OPLSolutionsHub />
        </Suspense>
      </Route>
      <Route path="/equipment-funding">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentFunding />
        </Suspense>
      </Route>
      <Route path="/get-started">
        <Suspense fallback={<LoadingFallback />}>
          <GetStarted />
        </Suspense>
      </Route>
      <Route path="/new-to-laundromats">
        <Suspense fallback={<LoadingFallback />}>
          <GetStarted />
        </Suspense>
      </Route>
      <Route path="/qualify">
        <Suspense fallback={<LoadingFallback />}>
          <IntakeQualifier />
        </Suspense>
      </Route>
      <Route path="/how-can-we-help">
        <Suspense fallback={<LoadingFallback />}>
          <IntakeQualifier />
        </Suspense>
      </Route>
      <Route path="/parts-inventory">
        <Suspense fallback={<LoadingFallback />}>
          <PartsInventory />
        </Suspense>
      </Route>
      <Route path="/equipment-diagnostics">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentDiagnostics />
        </Suspense>
      </Route>
      <Route path="/machine-scanner">
        <Suspense fallback={<LoadingFallback />}>
          <MachineScanner />
        </Suspense>
      </Route>
      <Route path="/list-equipment">
        <Suspense fallback={<LoadingFallback />}>
          <ListEquipment />
        </Suspense>
      </Route>
      <Route path="/list-supplies">
        <Suspense fallback={<LoadingFallback />}>
          <ListSupplies />
        </Suspense>
      </Route>
      <Route path="/list-services">
        <Suspense fallback={<LoadingFallback />}>
          <ListServices />
        </Suspense>
      </Route>
      <Route path="/list-on-washbizhub">
        <Suspense fallback={<LoadingFallback />}>
          <ListOnWashBizHub />
        </Suspense>
      </Route>

      {/* Classifieds - User-to-User Marketplace */}
      <Route path="/classifieds">
        <Suspense fallback={<LoadingFallback />}>
          <Classifieds />
        </Suspense>
      </Route>
      <Route path="/classifieds/submit">
        <Suspense fallback={<LoadingFallback />}>
          <ClassifiedsSubmit />
        </Suspense>
      </Route>

      {/* Parts & Repair */}
      <Route path="/parts">
        <Suspense fallback={<LoadingFallback />}>
          <Parts />
        </Suspense>
      </Route>
      <Route path="/parts-store">
        <Suspense fallback={<LoadingFallback />}>
          <PartsStore />
        </Suspense>
      </Route>
      <Route path="/parts-catalogue">
        <Suspense fallback={<LoadingFallback />}>
          <PartsCatalogue />
        </Suspense>
      </Route>
      <Route path="/repair-guide">
        <Suspense fallback={<LoadingFallback />}>
          <RepairGuide />
        </Suspense>
      </Route>
      <Route path="/error-codes">
        <Suspense fallback={<LoadingFallback />}>
          <ErrorCodes />
        </Suspense>
      </Route>
      <Route path="/error-codes/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <ErrorCodeDetail />
        </Suspense>
      </Route>
      <Route path="/error-scanner">
        <Suspense fallback={<LoadingFallback />}>
          <ErrorCodeScanner />
        </Suspense>
      </Route>
      
      {/* Utility Bill Auditor */}
      <Route path="/utility-bill-auditor">
        <Suspense fallback={<LoadingFallback />}>
          <UtilityBillAuditor />
        </Suspense>
      </Route>

      {/* Locator */}
      <Route path="/locator">
        <Suspense fallback={<LoadingFallback />}>
          <Locator />
        </Suspense>
      </Route>
      <Route path="/distributor-locator">
        <Suspense fallback={<LoadingFallback />}>
          <DistributorLocator />
        </Suspense>
      </Route>
      <Route path="/equipment-builder">
        <Suspense fallback={<LoadingFallback />}>
          <EquipmentBuilder />
        </Suspense>
      </Route>
      <Route path="/laundromat-locator">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatLocatorPage />
        </Suspense>
      </Route>
      <Route path="/cleanbi-map">
        <Suspense fallback={<LoadingFallback />}>
          <CleanbiMapPage />
        </Suspense>
      </Route>

      {/* Subscription & Newsletter */}
      <Route path="/subscribe">
        <Suspense fallback={<LoadingFallback />}>
          <Subscribe />
        </Suspense>
      </Route>
      <Route path="/subscription-success">
        <Suspense fallback={<LoadingFallback />}>
          <SubscriptionSuccess />
        </Suspense>
      </Route>

      {/* Consultation — /consult is the canonical short URL, /consultation is the alias */}
      <Route path="/consult">
        <Suspense fallback={<LoadingFallback />}>
          <Consultation />
        </Suspense>
      </Route>
      <Route path="/consultation">
        <Suspense fallback={<LoadingFallback />}>
          <Consultation />
        </Suspense>
      </Route>
      <Route path="/consultation-landing">
        <Suspense fallback={<LoadingFallback />}>
          <ConsultationLanding />
        </Suspense>
      </Route>
      <Route path="/consultant-inquiry">
        <Suspense fallback={<LoadingFallback />}>
          <ConsultantInquiry />
        </Suspense>
      </Route>
      <Route path="/feedback">
        <Suspense fallback={<LoadingFallback />}>
          <Feedback />
        </Suspense>
      </Route>
      <Route path="/washbizhub-consulting">
        <Suspense fallback={<LoadingFallback />}>
          <AIConsultationCouncil />
        </Suspense>
      </Route>
      {/* Legacy URL redirects — preserve SEO juice from old AI Consultation Council branding */}
      <Route path="/ai-consultation-council"><Redirect to="/washbizhub-consulting" /></Route>
      <Route path="/ai-consultation"><Redirect to="/washbizhub-consulting" /></Route>
      <Route path="/larry-larsen">
        <Suspense fallback={<LoadingFallback />}>
          <LarryLarsen />
        </Suspense>
      </Route>
      <Route path="/larrys-academy">
        <Suspense fallback={<LoadingFallback />}>
          <LarrysAcademy />
        </Suspense>
      </Route>
      <Route path="/our-partnership">
        <Suspense fallback={<LoadingFallback />}>
          <OurPartnership />
        </Suspense>
      </Route>
      <Route path="/kremers-laundry-equipment">
        <Suspense fallback={<LoadingFallback />}>
          <KremersLaundryEquipment />
        </Suspense>
      </Route>

      {/* Listings & Vendors */}
      {/* /listings redirect lives in the alternate-paths section at the bottom of the router */}
      <Route path="/listings/:listingId">
        <Suspense fallback={<LoadingFallback />}>
          <ListingDetail />
        </Suspense>
      </Route>
      <Route path="/listing/:listingId">
        <Suspense fallback={<LoadingFallback />}>
          <ListingDetail />
        </Suspense>
      </Route>
      <Route path="/add-listing">
        <Suspense fallback={<LoadingFallback />}>
          <AddListing />
        </Suspense>
      </Route>
      <Route path="/listing-form">
        <Suspense fallback={<LoadingFallback />}>
          <ListingForm />
        </Suspense>
      </Route>
      <Route path="/add-listing-from-image">
        <Suspense fallback={<LoadingFallback />}>
          <AddListingFromImage />
        </Suspense>
      </Route>
      
      {/* Business Directory */}
      <Route path="/directory">
        <Suspense fallback={<LoadingFallback />}>
          <Directory />
        </Suspense>
      </Route>
      <Route path="/directory/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <DirectoryListing />
        </Suspense>
      </Route>
      <Route path="/list-business">
        <Suspense fallback={<LoadingFallback />}>
          <ListBusiness />
        </Suspense>
      </Route>
      
      <Route path="/featured-listings">
        <Suspense fallback={<LoadingFallback />}>
          <FeaturedListings />
        </Suspense>
      </Route>
      <Route path="/laundromat-listings">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatListings />
        </Suspense>
      </Route>

      {/* Geo-targeted City Landing Pages for Local SEO - most specific first */}
      <Route path="/laundromats-for-sale/:state/:city">
        <Suspense fallback={<LoadingFallback />}>
          <CityLanding />
        </Suspense>
      </Route>
      
      {/* State SEO Landing Pages */}
      <Route path="/laundromats-for-sale/:state">
        {(params) => (
          <Suspense fallback={<LoadingFallback />}>
            <StateLanding stateSlug={params.state} />
          </Suspense>
        )}
      </Route>
      <Route path="/laundromats-for-sale">
        <Suspense fallback={<LoadingFallback />}>
          <StatesDirectory />
        </Suspense>
      </Route>
      <Route path="/cleanbi/:state/:city">
        <Suspense fallback={<LoadingFallback />}>
          <CityLanding />
        </Suspense>
      </Route>

      <Route path="/vendors">
        <Suspense fallback={<LoadingFallback />}>
          <VendorsHub />
        </Suspense>
      </Route>
      <Route path="/vendors/:storeSlug/products/:productSlug">
        <Suspense fallback={<LoadingFallback />}>
          <ProductDetail />
        </Suspense>
      </Route>
      <Route path="/vendors/:storeSlug">
        <Suspense fallback={<LoadingFallback />}>
          <VendorStorefront />
        </Suspense>
      </Route>
      <Route path="/vendor-form">
        <Suspense fallback={<LoadingFallback />}>
          <VendorForm />
        </Suspense>
      </Route>

      <Route path="/ad-builder">
        <Suspense fallback={<LoadingFallback />}>
          <AdBuilder />
        </Suspense>
      </Route>

      {/* Resources & Templates */}
      <Route path="/templates">
        <Suspense fallback={<LoadingFallback />}>
          <Templates />
        </Suspense>
      </Route>
      <Route path="/vault">
        <Suspense fallback={<LoadingFallback />}>
          <Vault />
        </Suspense>
      </Route>
      <Route path="/template-vault">
        <Suspense fallback={<LoadingFallback />}>
          <TemplateVault />
        </Suspense>
      </Route>
      <Route path="/vault/business-plan">
        <Suspense fallback={<LoadingFallback />}>
          <VaultBusinessPlan />
        </Suspense>
      </Route>
      <Route path="/vault/lease-checklist">
        <Suspense fallback={<LoadingFallback />}>
          <VaultLeaseChecklist />
        </Suspense>
      </Route>
      <Route path="/vault/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <VaultTemplateDetail />
        </Suspense>
      </Route>
      <Route path="/my-library">
        <Suspense fallback={<LoadingFallback />}>
          <UserLibrary />
        </Suspense>
      </Route>
      <Route path="/resources">
        <Suspense fallback={<LoadingFallback />}>
          <Resources />
        </Suspense>
      </Route>
      <Route path="/resources/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <ResourceDetail />
        </Suspense>
      </Route>

      {/* Social */}
      <Route path="/facebook-group">
        <Suspense fallback={<LoadingFallback />}>
          <FacebookGroup />
        </Suspense>
      </Route>
      <Route path="/atm-services">
        <Suspense fallback={<LoadingFallback />}>
          <AtmServices />
        </Suspense>
      </Route>
      <Route path="/laundromat-revenue-boosters">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatRevenueBoosters />
        </Suspense>
      </Route>
      <Route path="/affiliate-blogs">
        <Suspense fallback={<LoadingFallback />}>
          <AffiliateBlogsPage />
        </Suspense>
      </Route>

      {/* Forum */}
      <Route path="/forum">
        <Suspense fallback={<LoadingFallback />}>
          <Forum />
        </Suspense>
      </Route>
      <Route path="/forum/new">
        <Suspense fallback={<LoadingFallback />}>
          <ForumNewTopic />
        </Suspense>
      </Route>
      <Route path="/forum/category/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <ForumCategory />
        </Suspense>
      </Route>
      <Route path="/forum/topic/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <ForumTopic />
        </Suspense>
      </Route>

      {/* Community Features */}
      <Route path="/community">
        <Suspense fallback={<LoadingFallback />}>
          <CommunityHub />
        </Suspense>
      </Route>
      <Route path="/jobs">
        <Suspense fallback={<LoadingFallback />}>
          <JobsBoard />
        </Suspense>
      </Route>
      <Route path="/community/jobs">
        <Suspense fallback={<LoadingFallback />}>
          <JobsBoard />
        </Suspense>
      </Route>
      <Route path="/community/jobs/:id">
        <Suspense fallback={<LoadingFallback />}>
          <JobDetail />
        </Suspense>
      </Route>
      <Route path="/showcase">
        <Suspense fallback={<LoadingFallback />}>
          <StoreShowcase />
        </Suspense>
      </Route>
      {/* Direct Messages */}
      <Route path="/messages">
        <Suspense fallback={<LoadingFallback />}>
          <Messages />
        </Suspense>
      </Route>
      <Route path="/messages/:conversationId">
        <Suspense fallback={<LoadingFallback />}>
          <Messages />
        </Suspense>
      </Route>

      {/* Network / Community */}
      <Route path="/network">
        <Suspense fallback={<LoadingFallback />}>
          <Network />
        </Suspense>
      </Route>
      <Route path="/activity">
        <Suspense fallback={<LoadingFallback />}>
          <Activity />
        </Suspense>
      </Route>

      {/* User Dashboard — consolidated into the single canonical Command Center */}
      <Route path="/dashboard"><Redirect to="/command-center" /></Route>
      <Route path="/dashboard-home"><Redirect to="/command-center" /></Route>
      <Route path="/my-dashboard"><Redirect to="/command-center" /></Route>
      
      {/* /my-laundromat retired — 301 to /my-laundromat */}
      <Route path="/command-center">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <CommandCenter />
        </Suspense>
      </Route>

      {/* User Profile */}
      <Route path="/profile/:username">
        <Suspense fallback={<LoadingFallback />}>
          <ProfilePage />
        </Suspense>
      </Route>

      {/* Saved Analyses */}
      <Route path="/saved-analyses">
        <Suspense fallback={<LoadingFallback />}>
          <SavedAnalyses />
        </Suspense>
      </Route>
      <Route path="/saved-listings">
        <Suspense fallback={<LoadingFallback />}>
          <SavedListings />
        </Suspense>
      </Route>
      <Route path="/compare-listings">
        <Suspense fallback={<LoadingFallback />}>
          <CompareListings />
        </Suspense>
      </Route>
      <Route path="/analyze-listing">
        <Suspense fallback={<LoadingFallback />}>
          <AnalyzeListing />
        </Suspense>
      </Route>

      {/* Settings & Auth */}
      <Route path="/settings">
        <Suspense fallback={<LoadingFallback />}>
          <Settings />
        </Suspense>
      </Route>
      <Route path="/account/subscription">
        <Suspense fallback={<LoadingFallback />}>
          <AccountSubscription />
        </Suspense>
      </Route>
      <Route path="/deal-alerts">
        <Suspense fallback={<LoadingFallback />}>
          <DealAlerts />
        </Suspense>
      </Route>
      
      {/* Buyer Engagement */}
      <Route path="/buyer/dashboard">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <BuyerDashboard />
        </Suspense>
      </Route>
      <Route path="/buyer/messages/:threadId">
        <Suspense fallback={<LoadingFallback />}>
          <BuyerMessaging />
        </Suspense>
      </Route>
      <Route path="/buyer/comparison/:comparisonId">
        <Suspense fallback={<LoadingFallback />}>
          <ListingComparison />
        </Suspense>
      </Route>
      {/* Legacy auth paths — all consolidated into Clerk's canonical sign-in/sign-up.
          The query string is carried across the hop so a redirect_url attached to
          a legacy path (e.g. /login?redirect_url=/cleanbi-explorer?address=…) is not
          dropped, which would silently strand the user on the homepage. */}
      <Route path="/login"><Redirect to={withSearch("/sign-in")} /></Route>
      <Route path="/auth"><Redirect to={withSearch("/sign-in")} /></Route>
      <Route path="/signin"><Redirect to={withSearch("/sign-in")} /></Route>
      <Route path="/signup"><Redirect to={withSearch("/sign-up")} /></Route>
      <Route path="/signed-out">
        <Suspense fallback={<LoadingFallback />}>
          <SignedOut />
        </Suspense>
      </Route>
      <Route path="/auth/verify">
        <Suspense fallback={<LoadingFallback />}>
          <AuthVerify />
        </Suspense>
      </Route>
      <Route path="/auth/callback">
        <Suspense fallback={<LoadingFallback />}>
          <AuthCallback />
        </Suspense>
      </Route>
      <Route path="/forgot-password">
        <Suspense fallback={<LoadingFallback />}>
          <ForgotPassword />
        </Suspense>
      </Route>
      <Route path="/verify-email">
        <Suspense fallback={<LoadingFallback />}>
          <VerifyEmail />
        </Suspense>
      </Route>

      {/* Legal */}
      <Route path="/privacy-policy"><Redirect to="/privacy" /></Route>
      <Route path="/privacy">
        <Suspense fallback={<LoadingFallback />}>
          <PrivacyPolicy />
        </Suspense>
      </Route>
      <Route path="/terms-of-service"><Redirect to="/terms" /></Route>
      <Route path="/terms">
        <Suspense fallback={<LoadingFallback />}>
          <TermsOfService />
        </Suspense>
      </Route>
      <Route path="/sms-consent">
        <Suspense fallback={<LoadingFallback />}>
          <SmsConsent />
        </Suspense>
      </Route>
      <Route path="/legal-disclaimer">
        <Suspense fallback={<LoadingFallback />}>
          <LegalDisclaimer />
        </Suspense>
      </Route>
      <Route path="/refund-policy">
        <Suspense fallback={<LoadingFallback />}>
          <RefundPolicy />
        </Suspense>
      </Route>
      <Route path="/refund">
        <Suspense fallback={<LoadingFallback />}>
          <RefundSelfService />
        </Suspense>
      </Route>
      <Route path="/refund-yourself">
        <Suspense fallback={<LoadingFallback />}>
          <RefundSelfService />
        </Suspense>
      </Route>
      <Route path="/refunds">
        <Suspense fallback={<LoadingFallback />}>
          <RefundPolicy />
        </Suspense>
      </Route>
      <Route path="/guarantee">
        <Suspense fallback={<LoadingFallback />}>
          <RefundPolicy />
        </Suspense>
      </Route>
      <Route path="/disclaimer">
        <Suspense fallback={<LoadingFallback />}>
          <LegalDisclaimer />
        </Suspense>
      </Route>
      <Route path="/transparency">
        <Suspense fallback={<LoadingFallback />}>
          <TransparencyPage />
        </Suspense>
      </Route>
      <Route path="/laundromat-industry-statistics">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatIndustryStatistics />
        </Suspense>
      </Route>
      <Route path="/laundromat-statistics/:state">
        <Suspense fallback={<LoadingFallback />}>
          <StateLaundromatStatistics />
        </Suspense>
      </Route>
      <Route path="/laundromat-attendant-salary">
        <Suspense fallback={<LoadingFallback />}>
          <LaundromatAttendantSalary />
        </Suspense>
      </Route>
      <Route path="/widget">
        <Suspense fallback={<LoadingFallback />}>
          <WidgetEmbedPage />
        </Suspense>
      </Route>
      <Route path="/widget/cleanbi">
        <Suspense fallback={<LoadingFallback />}>
          <WidgetCLEANBI />
        </Suspense>
      </Route>
      <Route path="/sba-lender-pack">
        <Suspense fallback={<LoadingFallback />}>
          <SbaLenderPackPage />
        </Suspense>
      </Route>
      <Route path="/sba-lender-pack/success">
        <Suspense fallback={<LoadingFallback />}>
          <SbaLenderPackSuccessPage />
        </Suspense>
      </Route>
      <Route path="/landlord-prospectus">
        <Suspense fallback={<LoadingFallback />}>
          <LandlordProspectusPage />
        </Suspense>
      </Route>
      <Route path="/landlord-prospectus/success">
        <Suspense fallback={<LoadingFallback />}>
          <LandlordProspectusSuccessPage />
        </Suspense>
      </Route>
      <Route path="/project-binder">
        <Suspense fallback={<LoadingFallback />}>
          <ProjectBinderPage />
        </Suspense>
      </Route>
      <Route path="/project-binder/success">
        <Suspense fallback={<LoadingFallback />}>
          <ProjectBinderSuccessPage />
        </Suspense>
      </Route>
      <Route path="/admin/document-orders">
        <Suspense fallback={<LoadingFallback />}>
          <AdminDocumentOrdersPage />
        </Suspense>
      </Route>
      <Route path="/buyer-bundle">
        <Suspense fallback={<LoadingFallback />}>
          <BuyerBundlePage />
        </Suspense>
      </Route>
      <Route path="/buyer-bundle/success">
        <Suspense fallback={<LoadingFallback />}>
          <BuyerBundleSuccessPage />
        </Suspense>
      </Route>
      <Route path="/lease-grader">
        <Suspense fallback={<LoadingFallback />}>
          <LeaseGraderPage />
        </Suspense>
      </Route>
      <Route path="/sitescore">
        <Suspense fallback={<LoadingFallback />}>
          <SiteScorePage />
        </Suspense>
      </Route>
      <Route path="/vertical-explorer">
        <Suspense fallback={<LoadingFallback />}>
          <VerticalExplorerPage />
        </Suspense>
      </Route>
      <Route path="/sitescore/example/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <SiteScoreExamplePage />
        </Suspense>
      </Route>
      <Route path="/free-grade-for-video">
        <Suspense fallback={<LoadingFallback />}>
          <FreeGradeForVideoPage />
        </Suspense>
      </Route>
      <Route path="/upload-testimonial">
        <Suspense fallback={<LoadingFallback />}>
          <UploadTestimonialPage />
        </Suspense>
      </Route>
      <Route path="/customers">
        <Suspense fallback={<LoadingFallback />}>
          <CustomersPage />
        </Suspense>
      </Route>
      <Route path="/r/:slug/card">
        <Suspense fallback={<LoadingFallback />}>
          <CleanbiReportCardPage />
        </Suspense>
      </Route>
      <Route path="/r/:slug">
        <Suspense fallback={<LoadingFallback />}>
          <CleanbiSharePage />
        </Suspense>
      </Route>
      <Route path="/acquisition-modeling">
        <Suspense fallback={<LoadingFallback />}>
          <AcquisitionModelingPage />
        </Suspense>
      </Route>
      <Route path="/competitor-radar">
        <Suspense fallback={<LoadingFallback />}>
          <CompetitorRadarPage />
        </Suspense>
      </Route>
      <Route path="/marketplace/invoice/:listingId">
        <Suspense fallback={<LoadingFallback />}>
          <MarketplaceInvoicePage />
        </Suspense>
      </Route>
      <Route path="/acquisition-legal-pack">
        <Suspense fallback={<LoadingFallback />}>
          <AcquisitionLegalPackPage />
        </Suspense>
      </Route>
      <Route path="/legal-doc/:docType">
        <Suspense fallback={<LoadingFallback />}>
          <LegalDocPage />
        </Suspense>
      </Route>
      <Route path="/admin/seo-audit">
        <Suspense fallback={<LoadingFallback />}>
          <AdminSeoAuditPage />
        </Suspense>
      </Route>
      <Route path="/admin/outreach">
        <Suspense fallback={<LoadingFallback />}>
          <AdminOutreachPage />
        </Suspense>
      </Route>
      <Route path="/laundromat-industry-report-2026">
        <Suspense fallback={<LoadingFallback />}>
          <IndustryReport2026 />
        </Suspense>
      </Route>

      {/* Programmatic SEO: per-city + per-ZIP laundromat market pages.
          One route dispatches to ZIP page when slug is 5 digits, city
          page otherwise. Adds 30K+ city URLs + 15K+ ZIP URLs. */}
      <Route path="/laundromats/:state/:slug">
        {(params: { state?: string; slug?: string }) => (
          <Suspense fallback={<LoadingFallback />}>
            {/^\d{5}$/.test(params.slug || "") ? <LaundromatZipPage /> : <LaundromatCityPage />}
          </Suspense>
        )}
      </Route>

      {/* Admin Routes - specific routes first, then catch-all */}
      <Route path="/admin/funnel">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminFunnelPage />
        </Suspense>
      </Route>
      <Route path="/admin/trials">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminTrialsPage />
        </Suspense>
      </Route>
      <Route path="/admin/homepage-analytics">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminHomepageAnalyticsPage />
        </Suspense>
      </Route>
      <Route path="/admin/blast">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminBlastPage />
        </Suspense>
      </Route>
      <Route path="/admin/ads">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminAds />
        </Suspense>
      </Route>
      <Route path="/admin/blog">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminBlog />
        </Suspense>
      </Route>
      <Route path="/admin/courses">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminCourses />
        </Suspense>
      </Route>
      <Route path="/admin/resources">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminResources />
        </Suspense>
      </Route>
      <Route path="/admin/partners">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminPartners />
        </Suspense>
      </Route>
      <Route path="/admin/marketplace">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminMarketplace />
        </Suspense>
      </Route>
      <Route path="/admin/forum">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminForum />
        </Suspense>
      </Route>
      <Route path="/admin/users">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminUsers />
        </Suspense>
      </Route>
      <Route path="/admin/listings-scout">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminListingsScout />
        </Suspense>
      </Route>
      <Route path="/admin/analytics">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminAnalytics />
        </Suspense>
      </Route>
      <Route path="/admin/promo-codes">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminPromoCodes />
        </Suspense>
      </Route>
      <Route path="/admin/video-testimonial-offers">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminVideoTestimonialOffers />
        </Suspense>
      </Route>
      <Route path="/admin/newsletter">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminNewsletter />
        </Suspense>
      </Route>
      <Route path="/admin/feedback">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminFeedbackDashboard />
        </Suspense>
      </Route>
      <Route path="/admin/seo">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminSeoDashboard />
        </Suspense>
      </Route>
      <Route path="/admin/settings">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminSettings />
        </Suspense>
      </Route>
      <Route path="/admin/indexing">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminIndexing />
        </Suspense>
      </Route>
      <Route path="/admin-login">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminLogin />
        </Suspense>
      </Route>
      <Route path="/admin/export">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminExport />
        </Suspense>
      </Route>
      <Route path="/admin/login">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminLogin />
        </Suspense>
      </Route>
      <Route path="/admin/dashboard">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminCommandCenter />
        </Suspense>
      </Route>
      {/* Admin catch-all - must be last among /admin routes */}
      <Route path="/admin">
        <Suspense fallback={<FullPageLoadingFallback />}>
          <AdminDashboard />
        </Suspense>
      </Route>

      {/* ====================================================
          REDIRECT ALIASES — zero 404s / soft 404s
          All common alternate paths redirect to canonical URLs
          ==================================================== */}
      <Route path="/service-guy"><Suspense fallback={<LoadingFallback />}><ServiceGuyLanding /></Suspense></Route>
      <Route path="/service-guy-pricing"><Suspense fallback={<LoadingFallback />}><ServiceGuyPricing /></Suspense></Route>
      <Route path="/marketplace"><Redirect to="/laundromat-listings" /></Route>
      <Route path="/listings"><Redirect to="/laundromat-listings" /></Route>
      <Route path="/advertising"><Redirect to="/advertise" /></Route>
      <Route path="/cleanbi"><Redirect to="/cleanbi-explorer" /></Route>
      <Route path="/sba-pack"><Redirect to="/sba-lender-pack" /></Route>
      <Route path="/hood-report"><Redirect to="/hood" /></Route>
      <Route path="/sell-laundromat"><Redirect to="/list-your-laundromat" /></Route>
      {/* /about is now canonical — see route above */}
      <Route path="/locator"><Redirect to="/laundromat-locator" /></Route>
      <Route path="/shop"><Redirect to="/superstore" /></Route>
      <Route path="/tools"><Redirect to="/calculators" /></Route>
      <Route path="/buy"><Redirect to="/for-buyers" /></Route>
      <Route path="/community/hub"><Redirect to="/community" /></Route>
      <Route path="/learn/hub"><Redirect to="/learn" /></Route>
      <Route path="/store-showcase"><Redirect to="/showcase" /></Route>
      <Route path="/calc/labor-cost"><Redirect to="/labor-calculator" /></Route>

      {/* Broken link aliases — all redirect to their correct canonical destinations */}
      <Route path="/account-subscription"><Redirect to="/account/subscription" /></Route>
      <Route path="/ai-consultant"><Redirect to="/consult" /></Route>
      <Route path="/washbizhub-consulting"><Redirect to="/washbizhub-consulting" /></Route>
      <Route path="/broker/profile/edit"><Redirect to="/broker-dashboard" /></Route>
      <Route path="/buyer-messaging"><Redirect to="/messages" /></Route>
      <Route path="/cleanbi-auto"><Redirect to="/cleanbi-explorer" /></Route>
      <Route path="/contact-sales"><Redirect to="/contact" /></Route>
      {/* /listings-hub is the legacy URL of the old browse page; route to the real browse page,
          NOT to /saved-listings (which is the user's private bookmarks dashboard). Matches
          server/seo-middleware.ts so SSR + SPA agree. */}
      <Route path="/listings-hub"><Redirect to="/laundromat-listings" /></Route>
      <Route path="/profile"><Redirect to="/settings" /></Route>
      <Route path="/my-profile"><Redirect to="/settings" /></Route>
      <Route path="/support"><Redirect to="/consult" /></Route>
      <Route path="/user-dashboard"><Redirect to="/command-center" /></Route>
      {/* /valuation is now the canonical SEO page — see SEO Landing Pages section */}
      <Route path="/calculators/valuation"><Redirect to="/valuation-calculator" /></Route>
      <Route path="/vendor-inventory"><Redirect to="/vendor-dashboard" /></Route>
      <Route path="/vendor-orders"><Redirect to="/vendor-dashboard" /></Route>
      <Route path="/vendor-products"><Redirect to="/vendor-dashboard" /></Route>
      <Route path="/vendor-products/new"><Redirect to="/vendor-dashboard" /></Route>
      <Route path="/vendor-settings"><Redirect to="/vendor-dashboard" /></Route>
      <Route path="/what-if"><Redirect to="/what-if-analysis" /></Route>
      <Route path="/help"><Redirect to="/consult" /></Route>
      <Route path="/search"><Redirect to="/" /></Route>

      {/* Clerk authentication pages — paths MUST be exactly "/sign-in/*?" and "/sign-up/*?" */}
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />

      {/* 404 Not Found */}
      <Route component={NotFound} />
    </Switch>
  );
}

const ROUTES_WITH_CUSTOM_FOOTER = new Set<string>([]);

function AppContent() {
  usePageTracking();
  const [location] = useLocation();
  const { user, isAuthenticated } = useAuth();
  
  // Kiosk / admin-only routes that intentionally hide the global MegaMenu.
  // DO NOT add user-facing premium tools here unless the page renders its own
  // top-level navigation — users on a chrome-less page have no way back.
  // (`/cleanbi-explorer` and `/cleanbi-map` were removed for that exact reason.)
  const fullScreenRoutes = ['/design-studio-pro', '/pos', '/admin/dashboard', '/admin/login', '/admin-login'];
  const isFullScreenApp = fullScreenRoutes.includes(location) ||
    location.startsWith('/sign-in') || location.startsWith('/sign-up');
  const hasCustomFooter = ROUTES_WITH_CUSTOM_FOOTER.has(location);

  
  if (isFullScreenApp) {
    return (
      <>
        <GoogleAnalytics />
        <Suspense fallback={null}>
          <AdminBar />
        </Suspense>
        {isAuthenticated && user?.trialEndDate && (
          <Suspense fallback={null}>
            <TrialBanner trialEndDate={user.trialEndDate} />
          </Suspense>
        )}
        <ScrollToTop />
        <RouteErrorBoundary>
          <PageTransition>
            <Suspense fallback={<FullPageLoadingFallback />}>
              <Router />
            </Suspense>
          </PageTransition>
        </RouteErrorBoundary>
      </>
    );
  }
  
  return (
    <>
      <GoogleAnalytics />
      <Suspense fallback={null}>
        <AdminBar />
      </Suspense>
      {isAuthenticated && user?.trialEndDate && (
        <Suspense fallback={null}>
          <TrialBanner trialEndDate={user.trialEndDate} />
        </Suspense>
      )}
      <ScrollToTop />
      <RouteAwareSEO />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://maps.googleapis.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://api.stripe.com" />
      </Helmet>
      <div className="min-h-screen flex flex-col">
        <Suspense fallback={
          <div
            className="fixed top-0 inset-x-0 h-[90px] bg-[#0A1628] border-b border-[#C8A661]/20 z-50 flex items-center px-4 sm:px-6"
            role="navigation"
            aria-label="Site navigation loading"
            data-testid="nav-skeleton"
          >
            <span
              className="text-[#C8A661] font-bold tracking-[0.15em] text-lg sm:text-xl select-none"
              style={{ fontFamily: '"Bebas Neue", sans-serif' }}
            >
              WASHBIZHUB
            </span>
          </div>
        }>
          <MegaMenu />
        </Suspense>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:bg-[#C8A661] focus:text-[#0A1628] focus:px-4 focus:py-2 focus:rounded-md focus:font-bold focus:text-sm" data-testid="link-skip-to-content">Skip to main content</a>
        <div className="h-[90px] shrink-0 bg-[#0A1628]" aria-hidden="true" />
        <main id="main-content" role="main" className="flex-1">
          <RouteErrorBoundary>
            <PageTransition>
              <Suspense fallback={<LoadingFallback />}>
                <Router />
              </Suspense>
            </PageTransition>
          </RouteErrorBoundary>
        </main>
        {!hasCustomFooter && <Footer />}
      </div>
      <Suspense fallback={null}>
        <SmartHelpWidget />
      </Suspense>
      <SmartUpgradeBar />
      <AnnualUpgradeBanner />
      {/* Global exit-intent: shows once per session on mouse-exit-viewport.
          Pages that already mount ExitIntentModal locally (e.g. equipment-comparison)
          are safe — the component's localStorage/sessionStorage gate prevents double-show. */}
      <Suspense fallback={null}>
        <ExitIntentModal />
      </Suspense>
      {/* DoctrineAcademyBanner removed 2026-05 — see <NextCTA /> + shared/next-cta.ts */}
    </>
  );
}

function App() {
  return (
    <ErrorBoundary variant="page" showError={process.env.NODE_ENV === "development"}>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <ClerkProviderWrapper>
          {GOOGLE_CLIENT_ID ? (
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <TenantProvider>
                <ThemeProvider>
                  <PersonaProvider>
                    <LocationDesignProvider>
                      <TooltipProvider>
                        <SignOutConfirmationProvider>
                          <AuthModalProvider>
                            <ConversionProvider>
                              <DemoProvider>
                                <AppContent />
                                {/* <WashJinglePlayer /> */}
                                <Toaster />
                              </DemoProvider>
                            </ConversionProvider>
                          </AuthModalProvider>
                        </SignOutConfirmationProvider>
                      </TooltipProvider>
                    </LocationDesignProvider>
                  </PersonaProvider>
                </ThemeProvider>
              </TenantProvider>
            </GoogleOAuthProvider>
          ) : (
            <TenantProvider>
              <ThemeProvider>
                <PersonaProvider>
                  <LocationDesignProvider>
                    <TooltipProvider>
                      <SignOutConfirmationProvider>
                        <AuthModalProvider>
                          <ConversionProvider>
                            <DemoProvider>
                              <AppContent />
                              {/* <WashJinglePlayer /> */}
                              <Toaster />
                            </DemoProvider>
                          </ConversionProvider>
                        </AuthModalProvider>
                      </SignOutConfirmationProvider>
                    </TooltipProvider>
                  </LocationDesignProvider>
                </PersonaProvider>
              </ThemeProvider>
            </TenantProvider>
          )}
          </ClerkProviderWrapper>
        </QueryClientProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

export default App;
