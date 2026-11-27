/**
 * LearnMore — SEO-safe progressive-disclosure section.
 *
 * Collapses deep SEO/educational prose below the tool so users aren't
 * overwhelmed, WITHOUT losing rankings: the children are ALWAYS mounted in the
 * DOM (we only show/hide with CSS via the grid 0fr/1fr trick). Googlebot renders
 * the full content; users see a calm, tool-first page.
 *
 * Do NOT swap this for a Radix Collapsible/Accordion that conditionally renders
 * its content — that unmounts the prose when closed and removes it from the
 * rendered DOM, which costs ranking. Same always-mounted approach as FAQDisplay.
 *
 * Color: the toggle inherits `text-foreground` by default; the subtitle and
 * chevron derive from the button's `currentColor` (opacity), so on hardcoded
 * dark/industrial pages pass `headerClassName="text-white"` (and a matching
 * `className` border, e.g. "border-white/15") and the whole header adapts.
 */

import { memo, useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LearnMoreProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  icon?: ReactNode;
  className?: string;
  headerClassName?: string;
  testId?: string;
  children: ReactNode;
}

export const LearnMore = memo(function LearnMore({
  title,
  subtitle,
  defaultOpen = false,
  icon,
  className = '',
  headerClassName,
  testId,
  children,
}: LearnMoreProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section
      className={cn('border rounded-md overflow-hidden', className)}
      data-testid={testId ?? 'learn-more-section'}
    >
      <button
        type="button"
        className={cn(
          'w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover-elevate text-foreground',
          headerClassName
        )}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        data-testid={testId ? `${testId}-toggle` : 'learn-more-toggle'}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="min-w-0">
            <span className="block font-semibold">{title}</span>
            {subtitle && (
              <span className="block text-sm opacity-70">{subtitle}</span>
            )}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'w-5 h-5 opacity-70 transition-transform flex-shrink-0',
            open && 'rotate-180'
          )}
        />
      </button>

      {/* Grid 0fr/1fr keeps children mounted (SEO-safe) while animating height. */}
      <div
        id={panelId}
        role="region"
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-1">{children}</div>
        </div>
      </div>
    </section>
  );
});

export default LearnMore;
