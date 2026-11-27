/**
 * AnalysisDialogs — all modal dialogs used by the CLEANBI Explorer:
 *   - Email Report dialog
 *   - My Laundromat dialog
 *   - Buy-email-capture dialog (pre-Stripe)
 *   - Share dialog
 *   (TrialUnlockModal and CleanbiSampleReportModal are kept at the top level
 *    since they're lightweight wrappers around their own state.)
 */
import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Mail,
  Loader2,
  Store,
  Share2,
  Check,
} from "lucide-react";
import {
  GRADE_BG,
  GRADE_LABELS,
  type CLEANBIGrade,
} from "@shared/cleanbi-grades";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface AnalysisDialogsProps {
  // Email dialog
  isEmailDialogOpen: boolean;
  setIsEmailDialogOpen: (v: boolean) => void;
  emailAddress: string;
  setEmailAddress: (v: string) => void;
  isSendingEmail: boolean;
  handleSendEmail: () => void;

  // My Laundromat dialog
  isMyLaundromatDialogOpen: boolean;
  setIsMyLaundromatDialogOpen: (v: boolean) => void;
  isAddingToMyLaundromat: boolean;
  myLaundromatName: string;
  setMyLaundromatName: (v: string) => void;
  myLaundromatSqft: string;
  setMyLaundromatSqft: (v: string) => void;
  myLaundromatMachines: string;
  setMyLaundromatMachines: (v: string) => void;
  handleAddToMyLaundromat: () => void;

  // Buy email capture dialog
  showBuyEmailCapture: boolean;
  setShowBuyEmailCapture: (v: boolean) => void;
  buyEmail: string;
  setBuyEmail: (v: string) => void;
  isReportCheckingOut: boolean;
  initiateReportCheckout: (email: string) => void;

  // Share dialog
  isShareDialogOpen: boolean;
  setIsShareDialogOpen: (v: boolean) => void;
  shareUrl: string | null;
  isCreatingShare: boolean;
  shareCopied: boolean;
  copyShareUrl: () => void;

  // Shared data
  analysisResult: AnalysisResult | null;
  gradeColor: string;
  percentile: number;
  businessName: string;
}

export function AnalysisDialogs({
  isEmailDialogOpen,
  setIsEmailDialogOpen,
  emailAddress,
  setEmailAddress,
  isSendingEmail,
  handleSendEmail,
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
  showBuyEmailCapture,
  setShowBuyEmailCapture,
  buyEmail,
  setBuyEmail,
  isReportCheckingOut,
  initiateReportCheckout,
  isShareDialogOpen,
  setIsShareDialogOpen,
  shareUrl,
  isCreatingShare,
  shareCopied,
  copyShareUrl,
  analysisResult,
  gradeColor,
  percentile,
  businessName,
}: AnalysisDialogsProps) {
  return (
    <>
      {/* Email Report Dialog */}
      <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-email-results">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#C8A661]" />
              Email CLEANBI Report
            </DialogTitle>
            <DialogDescription>
              Send the full intelligence report to any email. Includes grade,
              scores, demographics, competitors, and valuation data.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {analysisResult && (
              <div
                className="flex items-center gap-3 p-3.5 rounded-lg"
                style={{ backgroundColor: GRADE_BG[analysisResult.grade as CLEANBIGrade] }}
              >
                <div
                  className="w-11 h-11 rounded-full flex flex-col items-center justify-center text-white font-black shrink-0"
                  style={{ backgroundColor: gradeColor }}
                >
                  <span className="text-sm leading-none">
                    {analysisResult.grade === "Needs Work" ? "NW" : analysisResult.grade}
                  </span>
                  <span className="text-[9px] leading-none opacity-90">
                    {analysisResult.cleanbiScore}
                  </span>
                </div>
                <div className="min-w-0">
                  {businessName.trim() && (
                    <p className="text-sm font-bold text-foreground truncate">
                      {businessName.trim()}
                    </p>
                  )}
                  <p
                    className={`${businessName.trim() ? "text-xs text-muted-foreground truncate" : "text-sm font-semibold text-foreground truncate"}`}
                  >
                    {analysisResult.address}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {GRADE_LABELS[analysisResult.grade as CLEANBIGrade]} · Top {percentile}%
                  </p>
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email-recipient">Recipient email</Label>
              <Input
                id="email-recipient"
                type="email"
                placeholder="you@example.com"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendEmail()}
                data-testid="input-email-recipient"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsEmailDialogOpen(false)}
                disabled={isSendingEmail}
                data-testid="button-cancel-email"
              >
                Cancel
              </Button>
              <Button
                className="flex-1 font-semibold"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                onClick={handleSendEmail}
                disabled={isSendingEmail || !emailAddress.trim()}
                data-testid="button-send-email"
              >
                {isSendingEmail ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" /> Send Report
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* My Laundromat Dialog */}
      <Dialog
        open={isMyLaundromatDialogOpen}
        onOpenChange={setIsMyLaundromatDialogOpen}
      >
        <DialogContent className="sm:max-w-md" data-testid="dialog-add-my-laundromat">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-[#C8A661]" />
              Add to My Laundromat
            </DialogTitle>
            <DialogDescription>
              Track this location in your owner dashboard with live valuation,
              financial tracking, and competitor intel.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {analysisResult && (
              <div
                className="flex items-center gap-3 p-3.5 rounded-lg"
                style={{ backgroundColor: GRADE_BG[analysisResult.grade as CLEANBIGrade] }}
              >
                <div
                  className="w-11 h-11 rounded-full flex flex-col items-center justify-center text-white font-black shrink-0"
                  style={{ backgroundColor: gradeColor }}
                >
                  <span className="text-sm leading-none">
                    {analysisResult.grade === "Needs Work" ? "NW" : analysisResult.grade}
                  </span>
                  <span className="text-[9px] leading-none opacity-90">
                    {analysisResult.cleanbiScore}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {analysisResult.address}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    CLEANBI Score: {analysisResult.cleanbiScore} · Grade{" "}
                    {analysisResult.grade}
                  </p>
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="my-laundromat-name">Business name</Label>
              <Input
                id="my-laundromat-name"
                placeholder="e.g. Fresh Spin Laundry"
                value={myLaundromatName}
                onChange={(e) => setMyLaundromatName(e.target.value)}
                data-testid="input-my-laundromat-name"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="my-laundromat-sqft">Square footage</Label>
                <Input
                  id="my-laundromat-sqft"
                  type="number"
                  placeholder="e.g. 2500"
                  value={myLaundromatSqft}
                  onChange={(e) => setMyLaundromatSqft(e.target.value)}
                  data-testid="input-my-laundromat-sqft"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="my-laundromat-machines">Machine count</Label>
                <Input
                  id="my-laundromat-machines"
                  type="number"
                  placeholder="e.g. 30"
                  value={myLaundromatMachines}
                  onChange={(e) => setMyLaundromatMachines(e.target.value)}
                  data-testid="input-my-laundromat-machines"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsMyLaundromatDialogOpen(false)}
                disabled={isAddingToMyLaundromat}
                data-testid="button-cancel-my-laundromat"
              >
                Cancel
              </Button>
              <Button
                className="flex-1 font-semibold"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                onClick={handleAddToMyLaundromat}
                disabled={isAddingToMyLaundromat}
                data-testid="button-confirm-my-laundromat"
              >
                {isAddingToMyLaundromat ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Adding...
                  </>
                ) : (
                  <>
                    <Store className="h-4 w-4 mr-2" /> Add Location
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              After adding, visit{" "}
              <Link href="/my-laundromat" className="text-[#C8A661] underline">
                My Laundromat
              </Link>{" "}
              to manage finances, equipment, and run what-if scenarios.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Buy Email Capture Dialog */}
      <Dialog open={showBuyEmailCapture} onOpenChange={setShowBuyEmailCapture}>
        <DialogContent className="sm:max-w-sm" data-testid="dialog-buy-email-capture">
          <DialogHeader>
            <DialogTitle className="text-base">
              One last step — your email
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              We'll send your full CLEANBI report (PDF + interactive) here right
              after checkout. $79 · 30-day money-back.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Input
              type="email"
              placeholder="you@example.com"
              value={buyEmail}
              onChange={(e) => setBuyEmail(e.target.value)}
              autoFocus
              data-testid="input-buy-email"
              onKeyDown={(e) => {
                if (e.key === "Enter" && buyEmail) {
                  setShowBuyEmailCapture(false);
                  initiateReportCheckout(buyEmail);
                }
              }}
            />
            <Button
              className="w-full font-bold h-11"
              style={{ backgroundColor: "#C8A661", color: "#09152B" }}
              disabled={!buyEmail || isReportCheckingOut}
              onClick={() => {
                setShowBuyEmailCapture(false);
                initiateReportCheckout(buyEmail);
              }}
              data-testid="button-buy-email-submit"
            >
              {isReportCheckingOut
                ? "Redirecting to Stripe…"
                : "Continue to Secure Checkout — $79"}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Secure Stripe checkout · No account needed · Instant PDF
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-public-share">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <Share2 className="h-4 w-4" style={{ color: "#C8A661" }} />
              Shareable Public Link
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Anyone with this link can view the CLEANBI grade card for this
              address — no account required. Great for sharing with brokers,
              partners, or on social media.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            {isCreatingShare ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-3 justify-center">
                <Loader2 className="h-4 w-4 animate-spin" /> Creating share link…
              </div>
            ) : shareUrl ? (
              <>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={shareUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="text-xs font-mono"
                    data-testid="input-share-url"
                  />
                  <Button
                    onClick={copyShareUrl}
                    size="sm"
                    variant={shareCopied ? "default" : "outline"}
                    className={
                      shareCopied
                        ? "bg-[#2BB5B2] text-white hover:bg-[#2BB5B2]/90"
                        : ""
                    }
                    data-testid="button-copy-share"
                  >
                    {shareCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 mr-1" /> Copied
                      </>
                    ) : (
                      <>Copy</>
                    )}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`CLEANBI Grade ${analysisResult?.grade?.toUpperCase()} for ${analysisResult?.address} — ${analysisResult?.cleanbiScore}/100`)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-muted transition-colors"
                    data-testid="link-share-twitter"
                  >
                    Share on X
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-muted transition-colors"
                    data-testid="link-share-linkedin"
                  >
                    Share on LinkedIn
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-muted transition-colors"
                    data-testid="link-share-facebook"
                  >
                    Share on Facebook
                  </a>
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  This is a static snapshot — the score won't change as new data
                  comes in. Generate a new link to refresh.
                </p>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
