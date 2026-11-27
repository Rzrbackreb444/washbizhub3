import { CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface OperatorTakeawaysProps {
  /** From post.keyTakeaways — shown as the bullet list when present */
  takeaways?: string[];
  /** Post category — used to pick fallback takeaways when none stored */
  category?: string;
  /** Optional click handler (e.g. for conversion tracking) */
  onCtaClick?: () => void;
}

const TEAL = "#2BB5B2";

const FALLBACK_BY_CATEGORY: Record<string, string[]> = {
  "Buying & Selling": [
    "Verify trailing-12-month revenue with bank statements, not owner claims.",
    "Run a CLEANBI location score before signing any LOI — demographics can make or break ROI.",
    "Factor in deferred maintenance when calculating your purchase price.",
  ],
  "Startup & Launch": [
    "Secure your lease with a right-of-first-refusal clause before spending on build-out.",
    "Budget 15–20% above your initial equipment quote for surprises.",
    "A CLEANBI A-grade location outperforms a B-grade one with better equipment, every time.",
  ],
  "Operations & Management": [
    "Track coin collection variance weekly — consistent variance signals machine problems.",
    "Price-sensitive renters respond to loyalty cards; price-sensitive travellers don't.",
    "Replace the highest-revenue machines first, not the most broken ones.",
  ],
  "Finance & Funding": [
    "SBA 7(a) and 504 loans both work for laundromats; 504 locks in equipment rates.",
    "Lenders want 3 years of clean tax returns — start reconciling now.",
    "Equipment financing can preserve cash for working capital in year one.",
  ],
  "Equipment": [
    "Factory-direct pricing saves 15–25% vs buying through a distributor.",
    "Match washer capacity to your highest-traffic 4-hour window, not average daily use.",
    "Stack dryers above matching-cycle washers to cut cycle-wait complaints.",
  ],
};

const DEFAULT_FALLBACK = [
  "Use data — not gut feel — to evaluate any laundromat opportunity.",
  "A CLEANBI score surfaces demographic, competition, and traffic signals in under a minute.",
  "The best operators review their numbers weekly and their market position quarterly.",
];

function getTakeaways(takeaways?: string[], category?: string): string[] {
  if (takeaways && takeaways.length >= 2) return takeaways.slice(0, 5);
  const cat = category || "";
  for (const key of Object.keys(FALLBACK_BY_CATEGORY)) {
    if (cat.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(cat.toLowerCase())) {
      return FALLBACK_BY_CATEGORY[key];
    }
  }
  return DEFAULT_FALLBACK;
}

export default function OperatorTakeaways({ takeaways, category, onCtaClick }: OperatorTakeawaysProps) {
  const bullets = getTakeaways(takeaways, category);

  return (
    <div
      className="my-10 rounded-xl overflow-hidden"
      style={{ border: `1px solid ${TEAL}35` }}
      data-testid="section-operator-takeaways"
    >
      {/* Header bar */}
      <div
        className="px-5 py-3 flex items-center gap-2"
        style={{ background: `linear-gradient(90deg, ${TEAL}22, ${TEAL}10)` }}
      >
        <CheckCircle2 className="h-4 w-4 flex-shrink-0" style={{ color: TEAL }} />
        <span className="text-white font-semibold text-sm tracking-tight">Operator Takeaways</span>
      </div>

      {/* Bullet list */}
      <div className="px-5 py-4" style={{ background: `${TEAL}08` }}>
        <ul className="space-y-3 mb-5">
          {bullets.map((point, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span
                className="mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: TEAL }}
              />
              <span className="text-white/75 text-sm leading-relaxed">{point}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <Link href="/cleanbi-explorer" onClick={onCtaClick}>
          <Button
            size="sm"
            className="font-semibold text-white"
            style={{ backgroundColor: TEAL }}
            data-testid="button-operator-takeaways-cta"
          >
            Try CLEANBI free
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
