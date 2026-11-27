import { ShieldCheck } from "lucide-react";
import { Link } from "wouter";

type Variant = "inline" | "card" | "promise";

interface GuaranteeBadgeProps {
  variant?: Variant;
  className?: string;
  productLabel?: string;
}

export function GuaranteeBadge({
  variant = "inline",
  className = "",
  productLabel,
}: GuaranteeBadgeProps) {
  if (variant === "inline") {
    return (
      <Link
        href="/refund-policy"
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline ${className}`}
        data-testid="link-guarantee-inline"
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        30-day no-questions-asked guarantee
      </Link>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={`flex items-start gap-3 rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3 ${className}`}
        data-testid="card-guarantee"
      >
        <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-sm">
          <div className="font-semibold text-emerald-900 dark:text-emerald-100">
            30-day no-questions-asked guarantee
          </div>
          <div className="text-emerald-800/80 dark:text-emerald-200/80 mt-0.5">
            {productLabel
              ? `If ${productLabel} doesn't help you make a smarter decision, we refund it.`
              : "If the report doesn't help you make a smarter decision, we refund it."}{" "}
            Email us, we refund — same hour.{" "}
            <Link href="/refund-policy" className="underline" data-testid="link-guarantee-card">
              Policy
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border-2 border-emerald-300 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/40 dark:to-background p-5 ${className}`}
      data-testid="promise-guarantee"
    >
      <div className="flex items-center gap-2 mb-2">
        <ShieldCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
        <span className="text-base font-bold text-emerald-900 dark:text-emerald-100">
          30-day no-questions-asked guarantee
        </span>
      </div>
      <p className="text-sm text-emerald-900/80 dark:text-emerald-100/80 leading-relaxed">
        If the report doesn't help you make a smarter decision, we refund it. Period.
        Email <a href="mailto:support@washbizhub.com?subject=Refund%20request" className="underline font-medium">support@washbizhub.com</a> — we refund same hour.
        Funds usually back on your card in 5–10 days (Stripe's timeline, not ours).
      </p>
      <Link
        href="/refund-policy"
        className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline mt-2 inline-block"
        data-testid="link-guarantee-promise"
      >
        Read the full policy →
      </Link>
    </div>
  );
}

export default GuaranteeBadge;
