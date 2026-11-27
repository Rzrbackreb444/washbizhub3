/**
 * cleanbi-explorer.tsx — CLEANBI Explorer page (orchestration only).
 *
 * All state + logic lives in useCleanbiExplorer.
 * All JSX sections live in client/src/components/cleanbi/.
 * This file is deliberately ≤ 800 lines: imports, hook destructure, render wiring.
 */
import { useLocation, Link } from "wouter";
import { trackEvent } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { useUsageQuota } from "@/hooks/useUsageQuota";
import { useCleanbiExplorer } from "@/hooks/useCleanbiExplorer";
import { TrialUnlockModal } from "@/components/monetization/TrialUnlockModal";
import { CleanbiSampleReportModal } from "@/components/CleanbiSampleReportModal";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { ToolFeedbackWidget } from "@/components/ToolFeedbackWidget";
import { CLEANBIReportBanner } from "@/components/cleanbi/CLEANBIReportBanner";
import { ScoreTrustBanner } from "@/components/cleanbi/ScoreTrustBanner";
import { CriticalFlagsCard } from "@/components/cleanbi/CriticalFlagsCard";
import { DataQualityPanel } from "@/components/cleanbi/DataQualityPanel";
import { WhatThisIncludesPanel } from "@/components/cleanbi/WhatThisIncludesPanel";
import { CompareBar, CompareView } from "@/components/cleanbi/CompareBar";

// Section components (extracted from this file)
import { CleanbiPageSEO } from "@/components/cleanbi/CleanbiPageSEO";
import { StickyCtaBar } from "@/components/cleanbi/StickyCtaBar";
import { SearchHeroSection } from "@/components/cleanbi/SearchHeroSection";
import { ScoreHeroCard } from "@/components/cleanbi/ScoreHeroCard";
import { ExecutiveSummaryCard } from "@/components/cleanbi/ExecutiveSummaryCard";
import { QuickActionsCard } from "@/components/cleanbi/QuickActionsCard";
import { ContextualSection } from "@/components/cleanbi/ContextualSection";
import { AnonMetricTeasers } from "@/components/cleanbi/AnonMetricTeasers";
import { PaywallSection } from "@/components/cleanbi/PaywallSection";
import { AnonymousUnlockSection } from "@/components/cleanbi/AnonymousUnlockSection";
import { DeepIntelligenceSection } from "@/components/cleanbi/DeepIntelligenceSection";
import { AnalysisFooterSection } from "@/components/cleanbi/AnalysisFooterSection";
import { PersistentUpgradeBar } from "@/components/cleanbi/PersistentUpgradeBar";
import { AnalysisDialogs } from "@/components/cleanbi/AnalysisDialogs";
import { CleanbiGallerySection } from "@/components/cleanbi/CleanbiGallerySection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

// ─────────────────────────────────────────────────────────────────────────────
//  Static Helpers & Extracted Local Components
// ─────────────────────────────────────────────────────────────────────────────

const PrintStyles = () => (
  <style>{`
    @media print {
      nav, header, footer, .no-print, [data-testid="button-sidebar-toggle"] { display: none !important; }
      body { background: white !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
      .print-page { padding: 0 !important; }
      [data-testid="card-grade-hero"] { break-inside: avoid; box-shadow: none !important; border: 2px solid #1e2d4e !important; }
      * { box-shadow: none !important; }
    }
  `}</style>
);

function PeakIntentTrialCard() {
  return (
    <Card
      className="overflow-hidden border border-[#2BB5B2]/20 bg-gradient-to-br from-[#EFF9F9] to-[#F0F7FF]"
      data-testid="card-peak-intent-trial-cta"
    >
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-[11px] font-bold tracking-[0.15em] text-[#2BB5B2] mb-1.5">
              SEARCHING FOR A LAUNDROMAT TO BUY?
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#1D3461] leading-tight mb-1.5">
              Don't fall into a money pit.
            </h3>
            <p className="text-sm text-[#1D3461]/80 leading-relaxed">
              Run this address through CLEANBI + Deal Simulator + the
              Acquisition Memo before you make an offer. Pro unlocks all
              three plus unlimited scoring —{" "}
              <strong className="text-[#1D3461]">
                30-day money-back guarantee
              </strong>
              .
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <Button
              onClick={() => {
                window.location.href = "/pricing?intent=cleanbi_peak&trial=pro";
              }}
              className="h-10 px-5 font-bold text-sm border-0 w-full sm:w-auto bg-[#C8A661] text-[#1D3461] hover:bg-[#b59556] transition-colors"
              data-testid="button-peak-intent-trial"
            >
              Get Pro →
            </Button>
            <Link
              href="/simulator"
              className="text-xs text-[#2BB5B2] hover:underline font-semibold"
              data-testid="link-peak-intent-simulator"
            >
              or run the Deal Simulator first →
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  CleanBIExplorerContent
// ─────────────────────────────────────────────────────────────────────────────

function CleanBIExplorerContent() {
  const {
    // User & Auth
    user,
    authLoading,
    isAdmin,

    // Search & Input
    address,
    setAddress,
    businessName,
    setBusinessName,
    addressInputRef,
    searchTab,
    setSearchTab,

    // Core Analysis State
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

    // Access & Monetization
    analysisAccessLevel,
    setAnalysisAccessLevel,
    hasAnalysisAccess,
    hasQuickLookAccess,
    isCheckingAccess,
    paywallRef,
    showUpgradeModal,
    setShowUpgradeModal,
    showSampleModal,
    setShowSampleModal,

    // Scores & Insights
    scoreBreakdownOpen,
    setScoreBreakdownOpen,
    categoryScores,
    strategicInsights,
    executiveSummary,
    aiInsight,
    gradeColor,
    gradeBg,
    percentile,
    locationIntelligence,
    scoreType,
    inputCompleteness,

    // UI / Interactions
    compare,
    showCompareView,
    setShowCompareView,
    cleanFrameworkOpen,
    setCleanFrameworkOpen,
    stickyCtaDismissed,
    setStickyCtaDismissed,

    // Checkout & Lead Gen
    purchasePdfUrl,
    purchasePdfStatus,
    isReportCheckingOut,
    showBuyEmailCapture,
    setShowBuyEmailCapture,
    buyEmail,
    setBuyEmail,
    initiateReportCheckout,
    handleBuyReport,

    // Saving & Sharing
    isSaving,
    isSaved,
    handleSave,
    isShareDialogOpen,
    setIsShareDialogOpen,
    shareUrl,
    isCreatingShare,
    shareCopied,
    handleCreatePublicShare,
    copyShareUrl,

    // Email
    isEmailDialogOpen,
    setIsEmailDialogOpen,
    emailAddress,
    setEmailAddress,
    isSendingEmail,
    handleSendEmail,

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
    handleAddToMyLaundromat,

    // Listing Intel
    listingUrl,
    setListingUrl,
    listingData,
    listingMutation,
    formatListingCurrency,

    // Actions & Setters
    setValidatedAddress,
    setAnalysisResult,
    setCompetitors,
    analyzeLocation,
    handleRecentSelect,
  } = useCleanbiExplorer();

  // Local hook bindings still needed in render wiring
  const { toast } = useToast();
  const quota = useUsageQuota();
  const [, setLocation] = useLocation();

  return (
    <>
      {/* ── Sticky CTA bar ────────────────────────────────────────────────── */}
      <StickyCtaBar
        analysisResult={analysisResult}
        stickyCtaDismissed={stickyCtaDismissed}
        setStickyCtaDismissed={setStickyCtaDismissed}
        showBuyEmailCapture={showBuyEmailCapture}
        handleBuyReport={handleBuyReport}
        isReportCheckingOut={isReportCheckingOut}
      />

      {/* ── SEO / Schema ─────────────────────────────────────────────────── */}
      <CleanbiPageSEO />

      {/* Print styles */}
      <PrintStyles />

      <div className="min-h-screen bg-background print-page">
        {/* ── Hero + Search ────────────────────────────────────────────────── */}
        <SearchHeroSection
          address={address}
          setAddress={setAddress}
          businessName={businessName}
          setBusinessName={setBusinessName}
          addressInputRef={addressInputRef}
          searchTab={searchTab}
          setSearchTab={setSearchTab}
          isAnalyzing={isAnalyzing}
          analysisResult={analysisResult}
          validatedAddress={validatedAddress}
          setValidatedAddress={setValidatedAddress}
          quota={quota}
          user={user}
          isAdmin={isAdmin}
          setShowUpgradeModal={setShowUpgradeModal}
          listingUrl={listingUrl}
          setListingUrl={setListingUrl}
          listingMutation={listingMutation}
          analyzeLocation={analyzeLocation}
          handleRecentSelect={handleRecentSelect}
          paywallRef={paywallRef}
          setShowSampleModal={setShowSampleModal}
          setLocation={setLocation}
        />

        {/* ── Analysis results ─────────────────────────────────────────────── */}
        {!isAnalyzing && analysisResult && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            {/* Branded report banner */}
            <CLEANBIReportBanner
              address={analysisResult.address}
              generatedAt={new Date().toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            />

            {/* Trust banner */}
            {scoreType && inputCompleteness && (
              <ScoreTrustBanner
                scoreType={scoreType}
                inputCompleteness={inputCompleteness}
                onUnlockFull={() => setShowUpgradeModal(true)}
              />
            )}

            {/* Peak-intent trial CTA (free tier only) */}
            {(!user?.subscriptionTier || user.subscriptionTier === "free") &&
              !hasAnalysisAccess && <PeakIntentTrialCard />}

            {/* Critical flags / grade cap */}
            {analysisResult.criticalFlags &&
              analysisResult.criticalFlags.length > 0 && (
                <CriticalFlagsCard
                  flags={analysisResult.criticalFlags}
                  gradeCapApplied={analysisResult.gradeCapApplied}
                  rawScoreBeforeCap={analysisResult.rawScoreBeforeCap}
                  finalScore={analysisResult.cleanbiScore}
                />
              )}

            {/* ── Grade Hero Card ─────────────────────────────────────────── */}
            <ScoreHeroCard
              analysisResult={analysisResult}
              hasAnalysisAccess={hasAnalysisAccess}
              hasQuickLookAccess={hasQuickLookAccess}
              businessName={businessName}
              gradeColor={gradeColor}
              gradeBg={gradeBg}
              percentile={percentile}
              analysisTimestamp={analysisTimestamp}
              aiInsight={aiInsight}
              locationIntelligence={locationIntelligence}
              setShowUpgradeModal={setShowUpgradeModal}
              setShowSampleModal={setShowSampleModal}
              handleBuyReport={handleBuyReport}
              isReportCheckingOut={isReportCheckingOut}
              toast={toast}
              trackEvent={trackEvent}
            />

            {/* Trust strip: Data Quality + What's Included */}
            {dataQuality &&
              dataQuality.sourcesUsed &&
              dataQuality.sourcesUsed.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  data-testid="section-data-quality"
                  className="space-y-3"
                >
                  <DataQualityPanel quality={dataQuality} />
                  <WhatThisIncludesPanel
                    sourcesUsed={dataQuality.sourcesUsed}
                    competitorCount={competitors.length}
                    durationMs={analysisDurationMs}
                  />
                </motion.div>
              )}

            {/* ── Executive Summary ─────────────────────────────────────── */}
            {executiveSummary && hasAnalysisAccess && (
              <ExecutiveSummaryCard
                executiveSummary={executiveSummary}
                analysisResult={analysisResult}
                gradeColor={gradeColor}
              />
            )}

            {/* ── Quick Actions + CLEAN Framework ──────────────────────── */}
            <QuickActionsCard
              analysisResult={analysisResult}
              isSaving={isSaving}
              isSaved={isSaved}
              handleSave={handleSave}
              compare={compare}
              businessName={businessName}
              setMyLaundromatName={setMyLaundromatName}
              setIsMyLaundromatDialogOpen={setIsMyLaundromatDialogOpen}
              handleCreatePublicShare={handleCreatePublicShare}
              setIsEmailDialogOpen={setIsEmailDialogOpen}
              user={user}
              setShowUpgradeModal={setShowUpgradeModal}
              setAnalysisResult={setAnalysisResult}
              setCompetitors={setCompetitors}
              setAddress={setAddress}
              setBusinessName={setBusinessName}
              setStickyCtaDismissed={setStickyCtaDismissed}
              cleanFrameworkOpen={cleanFrameworkOpen}
              setCleanFrameworkOpen={setCleanFrameworkOpen}
              locationIntelligence={locationIntelligence}
              toast={toast}
            />

            {/* ── Contextual CTAs + Listing Intel + Strategic Verdict ───── */}
            <ContextualSection
              locationIntelligence={locationIntelligence}
              listingData={listingData}
              formatListingCurrency={formatListingCurrency}
              strategicInsights={strategicInsights}
              hasAnalysisAccess={hasAnalysisAccess}
              user={user}
              setShowUpgradeModal={setShowUpgradeModal}
              purchasePdfStatus={purchasePdfStatus}
              purchasePdfUrl={purchasePdfUrl}
              analysisResult={analysisResult}
              gradeColor={gradeColor}
              gradeBg={gradeBg}
            />

            {/* ── Anonymous metric teasers (non-subscriber) ────────────── */}
            {!user && !hasAnalysisAccess && (
              <AnonMetricTeasers
                analysisResult={analysisResult}
                deepIntelligence={deepIntelligence}
              />
            )}

            {/* ── Paywall gate + full report sections ──────────────────── */}
            <PaywallSection
              analysisResult={analysisResult}
              hasAnalysisAccess={hasAnalysisAccess}
              hasQuickLookAccess={hasQuickLookAccess}
              isCheckingAccess={isCheckingAccess}
              authLoading={authLoading}
              categoryScores={categoryScores}
              competitors={competitors}
              compareItems={compare.items}
              setAddress={setAddress}
              analyzeLocation={analyzeLocation}
              scoreBreakdownOpen={scoreBreakdownOpen}
              setScoreBreakdownOpen={setScoreBreakdownOpen}
              setAnalysisAccessLevel={setAnalysisAccessLevel}
              setShowSampleModal={setShowSampleModal}
              handleBuyReport={handleBuyReport}
            />

            {/* ── Anonymous unlock / lead nurture (non-paying only) ────── */}
            {!hasAnalysisAccess && (
              <AnonymousUnlockSection
                user={user}
                analysisResult={analysisResult}
                hasAnalysisAccess={hasAnalysisAccess}
                isCheckingAccess={isCheckingAccess}
                competitors={competitors}
                handleBuyReport={handleBuyReport}
                isReportCheckingOut={isReportCheckingOut}
              />
            )}

            {/* ── Property + Deep Intelligence ─────────────────────────── */}
            <DeepIntelligenceSection
              propertyData={propertyData}
              deepIntelligence={deepIntelligence}
              hasAnalysisAccess={hasAnalysisAccess}
              user={user}
              dataSources={dataSources}
              dataQuality={dataQuality}
            />

            {/* ── Footer: data sources, methodology, next steps ────────── */}
            <AnalysisFooterSection
              analysisResult={analysisResult}
              dataSources={dataSources}
              dataQuality={dataQuality}
              propertyData={propertyData}
              setAddress={setAddress}
              analyzeLocation={analyzeLocation}
              onListingReset={() => {
                setListingUrl("");
              }}
            />
          </div>
        )}
      </div>

      {/* ── Persistent upgrade bar ───────────────────────────────────────── */}
      <PersistentUpgradeBar
        analysisResult={analysisResult}
        hasAnalysisAccess={hasAnalysisAccess}
        isCheckingAccess={isCheckingAccess}
        gradeColor={gradeColor}
        competitors={competitors}
        handleBuyReport={handleBuyReport}
        isReportCheckingOut={isReportCheckingOut}
      />

      {/* ── Compare bar + side-by-side view ─────────────────────────────── */}
      <CompareBar
        items={compare.items}
        onRemove={compare.removeFromCompare}
        onClear={compare.clearCompare}
        onCompare={() => setShowCompareView(true)}
      />
      {showCompareView && (
        <CompareView
          items={compare.items}
          onClose={() => setShowCompareView(false)}
        />
      )}

      {/* ── Modals / Dialogs ─────────────────────────────────────────────── */}
      <AnalysisDialogs
        isEmailDialogOpen={isEmailDialogOpen}
        setIsEmailDialogOpen={setIsEmailDialogOpen}
        emailAddress={emailAddress}
        setEmailAddress={setEmailAddress}
        isSendingEmail={isSendingEmail}
        handleSendEmail={handleSendEmail}
        isMyLaundromatDialogOpen={isMyLaundromatDialogOpen}
        setIsMyLaundromatDialogOpen={setIsMyLaundromatDialogOpen}
        isAddingToMyLaundromat={isAddingToMyLaundromat}
        myLaundromatName={myLaundromatName}
        setMyLaundromatName={setMyLaundromatName}
        myLaundromatSqft={myLaundromatSqft}
        setMyLaundromatSqft={setMyLaundromatSqft}
        myLaundromatMachines={myLaundromatMachines}
        setMyLaundromatMachines={setMyLaundromatMachines}
        handleAddToMyLaundromat={handleAddToMyLaundromat}
        showBuyEmailCapture={showBuyEmailCapture}
        setShowBuyEmailCapture={setShowBuyEmailCapture}
        buyEmail={buyEmail}
        setBuyEmail={setBuyEmail}
        isReportCheckingOut={isReportCheckingOut}
        initiateReportCheckout={initiateReportCheckout}
        isShareDialogOpen={isShareDialogOpen}
        setIsShareDialogOpen={setIsShareDialogOpen}
        shareUrl={shareUrl || null}
        isCreatingShare={isCreatingShare}
        shareCopied={shareCopied}
        copyShareUrl={copyShareUrl}
        analysisResult={analysisResult}
        gradeColor={gradeColor}
        percentile={percentile}
        businessName={businessName}
      />

      <TrialUnlockModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
      />
      <CleanbiSampleReportModal
        open={showSampleModal}
        onOpenChange={setShowSampleModal}
      />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Default export — outer shell: content + gallery
// ─────────────────────────────────────────────────────────────────────────────

export default function CleanBIExplorer() {
  return (
    <>
      <CleanBIExplorerContent />

      {/* Screenshot gallery with self-contained lightbox */}
      <CleanbiGallerySection />

      <div className="max-w-4xl mx-auto px-4 py-6">
        <ToolFeedbackWidget
          toolSlug="cleanbi-explorer"
          toolName="CLEANBI Explorer"
        />
      </div>
      <EcosystemCTA
        context="cleanbi"
        title="What's Your Next Move?"
        subtitle="Found a great location? Get equipment, secure funding, browse listings, or start building."
        showNextCta
      />
    </>
  );
}