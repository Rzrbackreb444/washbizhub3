import { Link } from "wouter";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONEY_BACK_GUARANTEE_DAYS } from "@shared/subscription-tiers";
import { buildSignInUrl } from "@shared/safe-return-path";

interface AnonymousLockOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  headline?: string;
  subCopy?: string;
  minHeight?: number;
  /**
   * Live count of locked data points for this analysis. When provided and
   * `headline` is not overridden, the headline becomes "N More Data Points
   * Locked" so anonymous visitors see exactly how much intel they're missing.
   */
  lockedFieldCount?: number;
  /** Optional click handler — when set, opens an in-page modal instead of navigating to /pricing. */
  onUnlock?: () => void;
}

export function AnonymousLockOverlay({
  children,
  headline,
  subCopy = `Sign up free to see Census-grade demographics and a letter grade — or unlock the full 17-factor CLEANBI with income data, competitor proximity, growth signals, and full market intelligence. ${MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee on Pro.`,
  className = "",
  minHeight = 280,
  lockedFieldCount,
  onUnlock,
  ...rest
}: AnonymousLockOverlayProps) {
  const resolvedHeadline =
    headline ??
    (typeof lockedFieldCount === "number" && lockedFieldCount > 0
      ? `${lockedFieldCount} More Data Points Locked`
      : "Unlock 13 More Critical Factors");
  return (
    <div
      className={`relative overflow-hidden rounded-lg ${className}`}
      style={{ minHeight }}
      {...rest}
    >
      <div
        className="pointer-events-none select-none"
        style={{ filter: "blur(6px) grayscale(30%)", opacity: 0.4, userSelect: "none" }}
        aria-hidden="true"
      >
        {children}
      </div>

      <div
        className="absolute inset-0 flex flex-col items-center justify-center z-10 px-4 py-6"
        style={{
          background: `linear-gradient(to bottom, hsl(var(--background) / 0.3) 0%, hsl(var(--background) / 0.88) 35%, hsl(var(--background)) 100%)`,
        }}
      >
        <div className="text-center max-w-xs w-full">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mb-3 border"
            style={{ backgroundColor: "rgba(200,166,97,0.15)", borderColor: "rgba(200,166,97,0.35)" }}
          >
            <Lock className="h-3 w-3" style={{ color: "#C8A661" }} />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "#C8A661" }}>
              Pro Feature
            </span>
          </div>

          <h3 className="text-sm font-bold text-white mb-2 leading-snug" data-testid="text-anon-lock-headline">{resolvedHeadline}</h3>

          <p className="text-xs mb-4 leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
            {subCopy}
          </p>

          {onUnlock ? (
            <Button
              size="sm"
              onClick={onUnlock}
              className="w-full font-bold mb-2 no-default-hover-elevate no-default-active-elevate"
              style={{ backgroundColor: "#C8A661", color: "#09152B" }}
              data-testid="button-anon-lock-trial"
            >
              Unlock Full CLEANBI
              <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          ) : (
            <Link href="/pricing">
              <Button
                size="sm"
                className="w-full font-bold mb-2 no-default-hover-elevate no-default-active-elevate"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                data-testid="button-anon-lock-trial"
              >
                Unlock Full CLEANBI
                <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
              </Button>
            </Link>
          )}

          {/* Carry the current location in redirect_url so Clerk returns the user
              to where they were instead of the homepage. buildSignInUrl strips
              address/businessName first — the pending intent in localStorage
              restores the analysis, so the address never needs to travel through
              the identity provider. */}
          <Link
            href={
              typeof window !== "undefined"
                ? buildSignInUrl(window.location.pathname, window.location.search)
                : "/sign-in"
            }
          >
            <span
              className="text-xs underline underline-offset-2 cursor-pointer"
              style={{ color: "rgba(255,255,255,0.45)" }}
              data-testid="link-anon-lock-login"
            >
              Or login to your Pro account
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
