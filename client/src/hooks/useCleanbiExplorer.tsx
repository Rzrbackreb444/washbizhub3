/**
 * useCleanbiExplorer — central state + logic hook for the CLEANBI Explorer page.
 *
 * Extracted from CleanBIExplorerContent. The component now calls this hook and
 * uses the returned values for its render — keeping the component body as
 * pure render logic wired to hook outputs.
 */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useUsageQuota } from "@/hooks/useUsageQuota";
import { apiRequest } from "@/lib/queryClient";
import {
  savePendingCleanbiIntent,
  loadPendingCleanbiIntent,
  clearPendingCleanbiIntent,
} from "@/lib/pendingIntent";
import { useMutation } from "@tanstack/react-query";
import { useCompare } from "@/components/cleanbi/CompareBar";
import { useSafeConversion } from "@/contexts/ConversionContext";
import {
  resolveCleanbiAccessLevel,
  type CleanbiAccessLevel,
} from "@shared/cleanbi-access";
import {
  GRADE_COLORS,
  GRADE_BG,
  OPPORTUNITY_LEVELS as OPPORTUNITY_LABELS,
  GRADE_EBITDA_RANGE as EBITDA_RANGE,
  type CLEANBIGrade,
} from "@shared/cleanbi-grades";
import { useGoogleAutocomplete } from "./useGoogleAutocomplete";
import { saveRecentGrade } from "@/components/cleanbi/RecentGradesStrip";
import {
  buildAnalyzePayload,
  buildCheckoutPayload,
  CLEANBI_ANALYZE_ENDPOINT,
  CLEANBI_CHECKOUT_ENDPOINT,
} from "@shared/cleanbi-payloads";
import {
  generateStrategicInsights,
  generateExecutiveSummary,
  generateAIInsight,
  generateCategoryScores,
  getPercentile,
} from "@/features/cleanbi/utils/insights";
import type {
  AnalysisResult,
  DataQuality,
  PropertyData,
  Competitor,
  ListingData,
} from "@/features/cleanbi/types";
import type { InputCompleteness } from "@/components/cleanbi/ScoreTrustBanner";

export function useCleanbiExplorer() {
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const [locationPath] = useLocation();
  const quota = useUsageQuota();
  const isAdmin = !!user?.isAdmin;
  const compare = useCompare();
  const conversion = useSafeConversion();
  const [showCompareView, setShowCompareView] = useState(false);

  const [address, setAddress] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null,
  );
  const [validatedAddress, setValidatedAddress] = useState<string | null>(null);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [dataQuality, setDataQuality] = useState<DataQuality | null>(null);
  const [propertyData, setPropertyData] = useState<PropertyData | null>(null);
  const [deepIntelligence, setDeepIntelligence] = useState<any>(null);
  const [dataSources, setDataSources] = useState<string[]>([]);

  // ENTITLEMENT MODEL — "full" unlocks the full-report UI; "quick_look" is a
  // strictly limited paid state (score + reduced payload only); "none" shows
  // the paywall. SECURITY: only admin/subscriber/full-report purchases may
  // ever produce "full" — a Quick Look purchase must never unlock full UI.
  const [analysisAccessLevel, setAnalysisAccessLevel] =
    useState<CleanbiAccessLevel>("none");
  const hasAnalysisAccess = analysisAccessLevel === "full";
  const hasQuickLookAccess = analysisAccessLevel === "quick_look";
  const [isCheckingAccess, setIsCheckingAccess] = useState(false);
  const [isReportCheckingOut, setIsReportCheckingOut] = useState(false);
  const [showBuyEmailCapture, setShowBuyEmailCapture] = useState(false);
  const [buyEmail, setBuyEmail] = useState("");
  const [stickyCtaDismissed, setStickyCtaDismissed] = useState(false);
  const [showSampleModal, setShowSampleModal] = useState(false);

  // Returning paid customers land here with ?accessToken=… — poll for their PDF.
  const [purchasePdfUrl, setPurchasePdfUrl] = useState<string | null>(null);
  const [purchasePdfStatus, setPurchasePdfStatus] = useState<
    "none" | "pending" | "generating" | "ready" | "failed"
  >("none");

  // URL accessToken kept in state so the PDF polling effect re-runs when the
  // token appears mid-session (e.g., AnalysisPaywall.handleSpendCredit stamps
  // the URL via history.replaceState + dispatches popstate after a credit redeem).
  const [urlAccessToken, setUrlAccessToken] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("accessToken");
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onUrlChange = () => {
      const t = new URLSearchParams(window.location.search).get("accessToken");
      setUrlAccessToken((prev) => (prev === t ? prev : t));
    };
    window.addEventListener("popstate", onUrlChange);
    return () => window.removeEventListener("popstate", onUrlChange);
  }, []);

  const [locationIntelligence, setLocationIntelligence] = useState<{
    locationType: "existing_laundromat" | "potential_site" | "other_business";
    locationTypeConfidence: number;
    locationTypeSignals: string[];
    matchedLaundromat: { id: string; name: string; address: string } | null;
  } | null>(null);

  // Trust signals (Phase A): tells the user what % of the score is backed by
  // verified data vs estimated. Customer-facing endpoint always returns
  // location_only (~25% verified — demographics + competition only).
  const [scoreType, setScoreType] = useState<
    "location_only" | "full_17_factor" | null
  >(null);
  const [inputCompleteness, setInputCompleteness] =
    useState<InputCompleteness | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [emailAddress, setEmailAddress] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isMyLaundromatDialogOpen, setIsMyLaundromatDialogOpen] =
    useState(false);
  const [isAddingToMyLaundromat, setIsAddingToMyLaundromat] = useState(false);
  const [myLaundromatName, setMyLaundromatName] = useState("");
  const [myLaundromatSqft, setMyLaundromatSqft] = useState("");
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [isCreatingShare, setIsCreatingShare] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [myLaundromatMachines, setMyLaundromatMachines] = useState("");
  const [searchTab, setSearchTab] = useState<string>("address");
  const [cleanFrameworkOpen, setCleanFrameworkOpen] = useState(false);
  const [listingUrl, setListingUrl] = useState("");
  const [listingData, setListingData] = useState<ListingData | null>(null);
  const [analysisTimestamp, setAnalysisTimestamp] = useState<Date | null>(null);
  const [analysisDurationMs, setAnalysisDurationMs] = useState<number | null>(
    null,
  );
  const [scoreBreakdownOpen, setScoreBreakdownOpen] = useState(false);

  const addressInputRef = useRef<HTMLInputElement>(null);
  const paywallRef = useRef<HTMLDivElement>(null);

  // ── analyzeLocation ──────────────────────────────────────────────────────────

  const analyzeLocation = async (
    targetAddress?: string,
    targetBusinessName?: string,
  ) => {
    const addr = targetAddress || address;
    // targetBusinessName explicitly overrides closure-captured `businessName` so callers
    // (like the post-auth auto-resume) can pass values that haven't been committed to state yet.
    const bName =
      targetBusinessName !== undefined ? targetBusinessName : businessName;
    if (!addr.trim()) {
      toast({
        title: "Enter an address",
        description: "Type a street address, city, or zip code to analyze.",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setValidatedAddress(null);
    setIsSaved(false);
    setAnalysisResult(null);
    setCompetitors([]);
    setAnalysisDurationMs(null);
    setShareUrl(""); // Reset share link so a new one is generated for this analysis
    const __analysisStart = Date.now();
    try {
      const response = await apiRequest(
        "POST",
        CLEANBI_ANALYZE_ENDPOINT,
        buildAnalyzePayload(addr, {
          businessName: bName || undefined,
          accessToken: urlAccessToken,
        }),
      );
      const data = await response.json();

      if (data.rateLimited) {
        // Use the server's own wording. It distinguishes the monthly free-preview
        // ceiling ("all 3 free score-letter previews this month") from per-day and
        // per-minute tier limits. The previous hardcoded "Daily Limit Reached"
        // told monthly-capped users to come back tomorrow when they actually have
        // to wait until the 1st — a promise the product could not keep.
        const titleByLimitType: Record<string, string> = {
          monthly: "Monthly Free Limit Reached",
          daily: "Daily Limit Reached",
          minute: "Too Many Requests",
        };
        toast({
          title: titleByLimitType[data.limitType as string] ?? "Limit Reached",
          description:
            data.error ||
            "You've reached your scoring limit. Upgrade to WashBizHub Pro for unlimited analyses.",
          variant: "destructive",
        });
        setIsAnalyzing(false);
        return;
      }

      if (data.prePurchase) {
        const normalized = data.normalizedAddress || addr.trim();
        setAddress(normalized);
        setValidatedAddress(normalized);
        setAnalysisAccessLevel("none");
        toast({
          title: "Address verified",
          description: "Choose the buyer report that fits this decision.",
        });
        return;
      }

      if (data.success) {
        setValidatedAddress(null);
        setAnalysisResult({
          ...data.analysis,
          paidOfferId: data.paidOfferId,
        });
        setCompetitors(data.competitors || []);
        setDataQuality(data.dataQuality || null);
        setDeepIntelligence(data.deepIntelligence || null);
        setDataSources(data.dataSources || []);
        setLocationIntelligence(data.locationIntelligence || null);
        setScoreType(data.scoreType ?? "location_only");
        setInputCompleteness(
          data.inputCompleteness ?? {
            financial: false,
            lease: false,
            equipment: false,
            utilities: false,
            operational: false,
            anyProvided: false,
            verifiedWeight: 0.25,
          },
        );
        setPropertyData(null);
        setAnalysisTimestamp(new Date());
        setAnalysisDurationMs(Date.now() - __analysisStart);
        setScoreBreakdownOpen(false);
        saveRecentGrade(data.analysis, businessName.trim() || undefined);

        // Persist the analysed address so it survives a trip through sign-in.
        //
        // The paywall's sign-in CTA sends the user to Clerk and back. Nothing
        // used to carry the address across that hop, so a buyer who analysed an
        // address and then signed in returned to a blank /cleanbi-explorer with
        // their result gone. `savePendingCleanbiIntent` was built for exactly
        // this and was imported by the page but never actually called, leaving
        // the restore path below as dead code.
        //
        // Deliberately NOT mirrored into the URL. An address here is often a
        // home or a private acquisition target; writing it to the query string
        // would leak it into browser history, referrer headers, and analytics,
        // and would then be embedded again inside Clerk's redirect_url. The
        // localStorage intent is same-browser — which is exactly the scope of
        // an auth round trip — and keeps the address out of all of that.
        savePendingCleanbiIntent({
          address: data.analysis?.address || addr.trim(),
          businessName: bName?.trim() || undefined,
        });

        quota.refetch();
        conversion?.trackInteraction(
          "cleanbi_analysis",
          addr,
          data.analysis.grade,
        );

        if (
          data.dataQuality?.sourcesUsed?.some((s: string) =>
            s.toLowerCase().includes("attom"),
          ) &&
          data.analysis
        ) {
          try {
            const propRes = await fetch(
              `/api/cleanbi-explorer/property?lat=${data.analysis.lat}&lng=${data.analysis.lng}&address=${encodeURIComponent(data.analysis.address)}`,
              { credentials: "include" },
            );
            const propData = await propRes.json();
            if (propData.success && propData.property) {
              setPropertyData({
                assessedValue:
                  propData.property.taxAssessedValue ||
                  propData.property.estimatedValue ||
                  0,
                marketValue: propData.property.estimatedValue || 0,
                yearBuilt: propData.property.yearBuilt || 0,
                buildingSqFt: propData.property.buildingSqFt || 0,
                propertyType: propData.property.propertyType || "",
                taxAmount: 0,
                dataSource: "attom_api",
                dataConfidence: 0.8,
              });
            }
          } catch {}
        }
      } else {
        toast({
          title: "Analysis Failed",
          description: data.error || "Unable to analyze this location.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ── Listing mutation ──────────────────────────────────────────────────────────

  const listingMutation = useMutation({
    mutationFn: async (url: string) => {
      const response = await apiRequest("POST", "/api/listing-analyzer", {
        url,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to analyze listing");
      }
      return response.json();
    },
    onSuccess: (data: any) => {
      const ld: ListingData = {
        title: data.listing?.title,
        askingPrice: data.listing?.askingPrice,
        annualRevenue: data.listing?.annualRevenue,
        cashFlow: data.listing?.cashFlow,
        sqft: data.listing?.sqft,
        fullAddress: data.listing?.fullAddress,
        city: data.listing?.city,
        state: data.listing?.state,
        confidence: data.listing?.confidence || 0,
        url: data.listing?.url || listingUrl,
        source: data.listing?.source || "unknown",
        suggestedAddress: data.suggestedAddress,
        priceToRevenueMultiple: data.dealMetrics?.priceToRevenueMultiple,
        priceToCashFlowMultiple: data.dealMetrics?.priceToCashFlowMultiple,
        verdict: data.dealMetrics?.verdict,
        verdictLabel: data.dealMetrics?.verdictLabel,
        verdictColor: data.dealMetrics?.verdictColor,
        analysis: data.dealMetrics?.analysis,
      };
      setListingData(ld);
      if (data.readyForCleanbi && data.suggestedAddress) {
        setAddress(data.suggestedAddress);
        setBusinessName(data.listing?.title || "");
        toast({
          title: "Listing analyzed",
          description: `Found: ${data.listing?.title || data.suggestedAddress}. Running CLEANBI...`,
        });
        analyzeLocation(data.suggestedAddress);
      } else {
        toast({
          title: "Listing analyzed",
          description: data.listing?.title || "Data extracted",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatListingCurrency = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toLocaleString()}`;
  };

  // ── Autocomplete ──────────────────────────────────────────────────────────────

  useGoogleAutocomplete(addressInputRef, (selectedAddress) => {
    setAddress(selectedAddress);
    setTimeout(() => analyzeLocation(selectedAddress), 100);
  });

  // ── PDF polling effect ────────────────────────────────────────────────────────

  useEffect(() => {
    const token = urlAccessToken;
    if (!token) return;
    const urlOfferId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("offerId")
        : null;
    // Quick Look is intentionally a web-only deliverable. Do not poll the
    // full-report PDF endpoint or leave the buyer in a permanent spinner.
    if (urlOfferId === "cleanbi_quick_look") {
      setPurchasePdfStatus("none");
      setPurchasePdfUrl(null);
      return;
    }
    let cancelled = false;
    let attempts = 0;
    const MAX_ATTEMPTS = 60; // 60 * 5s = 5 min max polling
    setPurchasePdfStatus("generating");
    const poll = async () => {
      if (cancelled) return;
      attempts++;
      try {
        const res = await fetch(
          `/api/cleanbi/report-pdf-status?token=${encodeURIComponent(token)}`,
        );
        if (res.ok) {
          const data = await res.json();
          if (cancelled) return;
          setPurchasePdfStatus(
            data.status === "ready"
              ? "ready"
              : data.status === "failed"
                ? "failed"
                : data.status === "none"
                  ? "none"
                  : "generating",
          );
          if (data.pdfUrl) setPurchasePdfUrl(data.pdfUrl);
          if (
            data.status === "ready" ||
            data.status === "failed" ||
            data.status === "none"
          )
            return;
        }
      } catch {}
      if (attempts < MAX_ATTEMPTS && !cancelled) {
        setTimeout(poll, 5000);
      } else if (!cancelled) {
        // Polling window exhausted — surface the graceful fallback so users aren't
        // stuck staring at a spinner. The interactive report on this page is fully
        // unlocked; PDF can be re-requested via support.
        setPurchasePdfStatus("failed");
      }
    };
    poll();
    return () => {
      cancelled = true;
    };
  }, [urlAccessToken]);

  // ── Initial URL params effect ─────────────────────────────────────────────────

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlAddress = params.get("address");
    const urlBusinessName = params.get("businessName");
    if (urlAddress) {
      setAddress(urlAddress);
      // Restore the business name too — analyzeLocation writes both to the URL,
      // so a shared link or a return from sign-in reproduces the same analysis
      // rather than silently dropping the business name and scoring the bare
      // address.
      if (urlBusinessName) setBusinessName(urlBusinessName);
      analyzeLocation(urlAddress, urlBusinessName || undefined);
    }

    const purchaseSuccess = params.get("purchase_success");
    const addonSuccess = params.get("addon_success");
    const sessionId = params.get("session_id");
    const shouldCleanUrl =
      (purchaseSuccess === "true" || !!addonSuccess) && !!sessionId;
    if (purchaseSuccess === "true" && sessionId) {
      apiRequest("POST", "/api/cleanbi/post-purchase-enroll", {
        session_id: sessionId,
      })
        .then(() => {
          toast({
            title: "Purchase confirmed",
            description:
              "Your full CLEANBI report is ready. We've also queued a follow-up email with a 3-pack upgrade offer.",
          });
        })
        .catch((err) => {
          console.error("[CLEANBI post-purchase enroll] failed:", err);
        });
    }

    if (addonSuccess && sessionId) {
      const addonClaimNonce = params.get("claim_nonce");
      const addonNonceParam = addonClaimNonce
        ? `&claim_nonce=${encodeURIComponent(addonClaimNonce)}`
        : "";
      apiRequest(
        "GET",
        `/api/cleanbi/addon/verify?session_id=${encodeURIComponent(sessionId)}${addonNonceParam}`,
      )
        .then((res) => res.json())
        .then(
          (data: {
            ok: boolean;
            addonName?: string;
            deliverableUrl?: string;
          }) => {
            if (data?.ok && data.deliverableUrl) {
              toast({
                title: `${data.addonName} unlocked`,
                description:
                  "Your address-specific report is ready. Click here to open it now.",
                action: (
                  <a
                    href={data.deliverableUrl}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-md border bg-primary px-3 text-sm font-medium text-primary-foreground"
                    data-testid="link-addon-deliverable"
                  >
                    Open
                  </a>
                ) as any,
                duration: 12000,
              });
            }
          },
        )
        .catch((err) => {
          console.error("[CLEANBI addon verify] failed:", err);
        });
    }

    if (shouldCleanUrl) {
      const cleanUrl =
        window.location.pathname +
        (urlAddress ? `?address=${encodeURIComponent(urlAddress)}` : "");
      window.history.replaceState({}, "", cleanUrl);
    }
  }, []);

  // ── Access-level resolution effect ───────────────────────────────────────────

  useEffect(() => {
    if (!analysisResult) {
      setAnalysisAccessLevel("none");
      setIsSaved(false);
      return;
    }
    // Optimistic access for users who already have full entitlement.
    const isPaidSubscriber =
      !!user?.subscriptionTier && user.subscriptionTier !== "free";
    if (isAdmin || isPaidSubscriber) {
      setAnalysisAccessLevel("full");
      setIsCheckingAccess(false);
      return;
    }
    const checkAccess = async () => {
      setIsCheckingAccess(true);
      try {
        const params = new URLSearchParams({ address: analysisResult.address });
        const urlToken = new URLSearchParams(window.location.search).get(
          "accessToken",
        );
        if (urlToken) params.set("accessToken", urlToken);
        const res = await fetch(`/api/report-access/cleanbi?${params}`, {
          credentials: "include",
        });
        const data = await res.json();
        setAnalysisAccessLevel(resolveCleanbiAccessLevel(data));
      } catch {
        setAnalysisAccessLevel("none");
      } finally {
        setIsCheckingAccess(false);
      }
    };
    checkAccess();
  }, [analysisResult?.address, isAdmin]);

  // ── Computed / memoized values ────────────────────────────────────────────────

  const categoryScores = useMemo(() => {
    if (!analysisResult) return {};
    return generateCategoryScores(analysisResult.cleanbiScore, analysisResult);
  }, [analysisResult]);

  const analysisWithContext = useMemo(() => {
    if (!analysisResult) return null;
    return {
      ...analysisResult,
      locationType: locationIntelligence?.locationType || "potential_site",
    };
  }, [analysisResult, locationIntelligence]);

  const strategicInsights = useMemo(() => {
    if (!analysisWithContext) return null;
    return generateStrategicInsights(analysisWithContext, competitors);
  }, [analysisWithContext, competitors]);

  const executiveSummary = useMemo(() => {
    if (!analysisWithContext) return null;
    return generateExecutiveSummary(analysisWithContext, competitors);
  }, [analysisWithContext, competitors]);

  const aiInsight = useMemo(() => {
    if (!analysisWithContext) return null;
    return generateAIInsight(analysisWithContext, competitors);
  }, [analysisWithContext, competitors]);

  const opportunity = analysisResult
    ? OPPORTUNITY_LABELS[analysisResult.opportunityLevel] ||
      OPPORTUNITY_LABELS.moderate
    : null;
  const gradeColor = analysisResult
    ? GRADE_COLORS[analysisResult.grade as CLEANBIGrade] || GRADE_COLORS["Needs Work"]
    : "#C8A661";
  const gradeBg = analysisResult
    ? GRADE_BG[analysisResult.grade as CLEANBIGrade] || GRADE_BG["Needs Work"]
    : "rgba(200,166,97,0.12)";
  const percentile = analysisResult
    ? getPercentile(analysisResult.cleanbiScore)
    : 0;

  // ── Handlers ──────────────────────────────────────────────────────────────────

  const initiateReportCheckout = useCallback(
    async (email: string) => {
      if (!analysisResult?.address || !email) return;
      setIsReportCheckingOut(true);
      try {
        const response = await apiRequest(
          "POST",
          CLEANBI_CHECKOUT_ENDPOINT,
          buildCheckoutPayload(analysisResult.address, email),
        );
        const data = await response.json();
        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
        }
      } catch (error: any) {
        toast({
          title: "Checkout failed",
          description: error.message || "Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsReportCheckingOut(false);
      }
    },
    [analysisResult?.address, toast],
  );

  const handleBuyReport = useCallback(() => {
    if (!analysisResult?.address) return;
    if (user?.email) {
      initiateReportCheckout(user.email);
      return;
    }
    try {
      if (!buyEmail && typeof window !== "undefined") {
        const stash =
          window.localStorage.getItem("cleanbi:lead_email") ||
          window.localStorage.getItem("wbh:email") ||
          "";
        if (stash) setBuyEmail(stash);
      }
    } catch {
      /* storage access denied — proceed without prefill */
    }
    setShowBuyEmailCapture(true);
  }, [analysisResult?.address, user?.email, initiateReportCheckout, buyEmail]);

  const handleCreatePublicShare = useCallback(async () => {
    if (!analysisResult) return;
    setIsShareDialogOpen(true);
    if (shareUrl) return; // Already created
    setIsCreatingShare(true);
    try {
      const res = await apiRequest("POST", "/api/cleanbi/share", {
        address: analysisResult.address,
        score: analysisResult.cleanbiScore,
        grade: analysisResult.grade,
        opportunityLevel: analysisResult.opportunityLevel,
        snapshot: {
          populationDensity: analysisResult.populationDensity,
          medianIncome: analysisResult.medianIncome,
          competitorCount: analysisResult.competitorCount,
          trafficScore: analysisResult.trafficScore,
          walkScore: analysisResult.walkScore,
          transitScore: analysisResult.transitScore,
          bikeScore: analysisResult.bikeScore,
        },
      });
      const data = await res.json();
      if (data.url) {
        setShareUrl(data.url);
      } else {
        throw new Error(data.error || "Could not create share link");
      }
    } catch (err: any) {
      toast({
        title: "Share link failed",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
      setIsShareDialogOpen(false);
    } finally {
      setIsCreatingShare(false);
    }
  }, [analysisResult, shareUrl, toast]);

  const copyShareUrl = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      toast({
        title: "Copy failed",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  }, [shareUrl, toast]);

  const handleRecentSelect = useCallback((addr: string, bName?: string) => {
    setAddress(addr);
    setBusinessName(bName || "");
    analyzeLocation(addr);
  }, []);

  const handleSave = async () => {
    if (!analysisResult || isSaving || isSaved) return;
    if (!user) {
      toast({
        title: "Sign in to save",
        description: "Create a free account to save your CLEANBI analyses.",
        variant: "destructive",
      });
      return;
    }
    setIsSaving(true);
    try {
      const title = businessName.trim()
        ? `CLEANBI Analysis: ${businessName.trim()} — ${analysisResult.address}`
        : `CLEANBI Analysis: ${analysisResult.address}`;
      const res = await apiRequest("POST", "/api/analyses", {
        analysisType: "cleanbi",
        title,
        data: {
          ...analysisResult,
          businessName: businessName.trim() || undefined,
          categoryScores,
          competitors,
          savedAt: new Date().toISOString(),
        },
      });
      const saved = await res.json();
      if (saved.error) {
        throw new Error(saved.error);
      }
      setIsSaved(true);
      toast({
        title: "Analysis saved",
        description: "Find it in your User Library under Saved Analyses.",
      });
    } catch (err: any) {
      console.error("Save analysis error:", err);
      const msg = err?.message || "Something went wrong. Please try again.";
      toast({
        title: "Failed to save",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = () => {
    window.print();
  };

  const handleSendEmail = async () => {
    if (!analysisResult || !emailAddress.trim()) return;
    setIsSendingEmail(true);
    try {
      const opportunityItem = OPPORTUNITY_LABELS[analysisResult.opportunityLevel];
      const response = await apiRequest(
        "POST",
        "/api/cleanbi-explorer/email-results",
        {
          email: emailAddress.trim(),
          address: analysisResult.address,
          businessName: businessName.trim() || undefined,
          score: analysisResult.cleanbiScore,
          grade: analysisResult.grade,
          opportunityLabel: (opportunityItem as any)?.label,
          ebitdaRange: EBITDA_RANGE[analysisResult.grade as CLEANBIGrade],
          categoryScores,
          metrics: {
            trafficScore: analysisResult.trafficScore,
            walkScore: analysisResult.walkScore,
            transitScore: analysisResult.transitScore,
            populationDensity: analysisResult.populationDensity,
            medianIncome: analysisResult.medianIncome,
            competitorCount: analysisResult.competitorCount,
          },
          competitors: competitors.slice(0, 5),
          locationType: locationIntelligence?.locationType || undefined,
        },
      );
      const data = await response.json();
      if (data.success) {
        toast({
          title: "Report sent!",
          description: `CLEANBI analysis emailed to ${emailAddress}`,
        });
        setIsEmailDialogOpen(false);
        setEmailAddress("");
      } else {
        toast({
          title: "Failed to send",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Failed to send",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleAddToMyLaundromat = async () => {
    if (!analysisResult || isAddingToMyLaundromat) return;
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Create a free account to add this to your portfolio.",
        variant: "destructive",
      });
      return;
    }
    setIsAddingToMyLaundromat(true);
    try {
      const res = await apiRequest("POST", "/api/my-laundromat/properties", {
        name:
          myLaundromatName.trim() ||
          businessName.trim() ||
          `My Laundromat at ${analysisResult.address.split(",")[0]}`,
        address: analysisResult.address,
        lat: String(analysisResult.lat),
        lng: String(analysisResult.lng),
        squareFootage: myLaundromatSqft
          ? parseInt(myLaundromatSqft)
          : undefined,
        machineCount: myLaundromatMachines
          ? parseInt(myLaundromatMachines)
          : undefined,
        cleanbiScore: analysisResult.cleanbiScore,
        cleanbiGrade: analysisResult.grade,
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      toast({
        title: "Added to My Laundromat",
        description:
          "Track your business performance, valuation, and local intel.",
      });
      setIsMyLaundromatDialogOpen(false);
      setMyLaundromatName("");
      setMyLaundromatSqft("");
      setMyLaundromatMachines("");
    } catch (err: any) {
      toast({
        title: "Failed to add",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAddingToMyLaundromat(false);
    }
  };

  // ── Auto-scroll to paywall after address verification ─────────────────────────

  useEffect(() => {
    if (!validatedAddress) return;
    const timer = setTimeout(() => {
      paywallRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 380);
    return () => clearTimeout(timer);
  }, [validatedAddress]);

  // ── Auto-resume pending intent after auth ─────────────────────────────────────

  const resumeTriggeredRef = useRef(false);
  useEffect(() => {
    if (resumeTriggeredRef.current) return;
    if (!user) return;
    if (isAnalyzing) return;
    if (analysisResult) return;
    // When the address survived in the URL, the mount effect is already
    // analysing it. Consume the stored intent without replaying it, otherwise
    // the same address is analysed twice and burns two quota credits.
    if (new URLSearchParams(window.location.search).get("address")) {
      resumeTriggeredRef.current = true;
      clearPendingCleanbiIntent();
      return;
    }
    const intent = loadPendingCleanbiIntent();
    if (!intent) return;
    resumeTriggeredRef.current = true;
    setAddress(intent.address);
    if (intent.businessName) setBusinessName(intent.businessName);
    clearPendingCleanbiIntent();
    toast({
      title: "Welcome back — unlocking your report",
      description: `Re-running the full analysis for ${intent.address}…`,
    });
    setTimeout(
      () => analyzeLocation(intent.address, intent.businessName || ""),
      50,
    );
  }, [user, isAnalyzing, analysisResult, toast]);

  // ── Return ────────────────────────────────────────────────────────────────────

  return {
    // Auth / context
    user,
    authLoading,
    isAdmin,
    locationPath,
    compare,
    showCompareView,
    setShowCompareView,
    // Address / search
    address,
    setAddress,
    businessName,
    setBusinessName,
    addressInputRef,
    paywallRef,
    searchTab,
    setSearchTab,
    cleanFrameworkOpen,
    setCleanFrameworkOpen,
    // Analysis state
    isAnalyzing,
    analysisResult,
    validatedAddress,
    competitors,
    dataQuality,
    propertyData,
    deepIntelligence,
    dataSources,
    analysisTimestamp,
    analysisDurationMs,
    // Access / entitlement
    analysisAccessLevel,
    setAnalysisAccessLevel,
    hasAnalysisAccess,
    hasQuickLookAccess,
    isCheckingAccess,
    // Score breakdown
    scoreBreakdownOpen,
    setScoreBreakdownOpen,
    categoryScores,
    analysisWithContext,
    strategicInsights,
    executiveSummary,
    aiInsight,
    // Derived values
    opportunity,
    gradeColor,
    gradeBg,
    percentile,
    // Location intelligence
    locationIntelligence,
    scoreType,
    inputCompleteness,
    // PDF
    purchasePdfUrl,
    purchasePdfStatus,
    urlAccessToken,
    // Checkout / buy
    isReportCheckingOut,
    showBuyEmailCapture,
    setShowBuyEmailCapture,
    buyEmail,
    setBuyEmail,
    stickyCtaDismissed,
    setStickyCtaDismissed,
    showSampleModal,
    setShowSampleModal,
    showUpgradeModal,
    setShowUpgradeModal,
    // Save
    isSaving,
    isSaved,
    // Email
    isEmailDialogOpen,
    setIsEmailDialogOpen,
    emailAddress,
    setEmailAddress,
    isSendingEmail,
    // Share
    isShareDialogOpen,
    setIsShareDialogOpen,
    shareUrl,
    isCreatingShare,
    shareCopied,
    // My Laundromat
    isMyLaundromatDialogOpen,
    setIsMyLaundromatDialogOpen,
    isAddingToMyLaundromat,
    myLaundromatName,
    setMyLaundromatName,
    myLaundromatSqft,
    setMyLaundromatSqft,
    myLaundromatMachines,
    setMyLaundromatMachines,
    // Listing
    listingUrl,
    setListingUrl,
    listingData,
    listingMutation,
    formatListingCurrency,
    // Setters exposed for direct JSX use
    setValidatedAddress,
    setAnalysisResult,
    setCompetitors,
    // Handlers
    analyzeLocation,
    initiateReportCheckout,
    handleBuyReport,
    handleCreatePublicShare,
    copyShareUrl,
    handleRecentSelect,
    handleSave,
    handleExportPDF,
    handleSendEmail,
    handleAddToMyLaundromat,
  };
}
