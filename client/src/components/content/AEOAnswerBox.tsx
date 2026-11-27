import { Zap, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export interface AEOAnswerBoxProps {
  primaryQuestion: string;
  directAnswer: string;
  additionalContext?: string;
  className?: string;
  collapsible?: boolean;
}

/**
 * AEO Answer Box — optimized for AI search engines (ChatGPT, Perplexity, Gemini)
 * and Google featured snippets / "People Also Ask" boxes.
 *
 * Place at the TOP of every content page, immediately after the H1.
 * The direct answer should be 40–60 words — concise enough for a featured snippet.
 */
export function AEOAnswerBox({
  primaryQuestion,
  directAnswer,
  additionalContext,
  className = "",
  collapsible = false,
}: AEOAnswerBoxProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div
      className={`relative border border-[#C8A661]/20 bg-gradient-to-br from-[#C8A661]/5 to-transparent rounded-2xl overflow-hidden ${className}`}
      itemScope
      itemType="https://schema.org/Question"
      data-testid="box-aeo-answer"
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#C8A661] to-[#C8A661]/30 rounded-l-2xl" />

      <div className="pl-5 pr-4 py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-3.5 h-3.5 text-[#C8A661] flex-shrink-0" />
            <span className="text-[#C8A661] text-xs font-black uppercase tracking-[0.15em]">
              Quick Answer
            </span>
          </div>

          {collapsible && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-white/30 hover:text-white/60 transition-colors flex-shrink-0"
              data-testid="button-toggle-answer-box"
              aria-expanded={expanded}
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        <h2
          className="text-white/60 text-xs font-semibold mb-2 leading-relaxed"
          itemProp="name"
          data-testid="text-aeo-question"
        >
          {primaryQuestion}
        </h2>

        {expanded && (
          <div
            itemProp="acceptedAnswer"
            itemScope
            itemType="https://schema.org/Answer"
            data-testid="text-aeo-answer"
          >
            <p
              className="text-white font-medium text-base leading-relaxed"
              itemProp="text"
            >
              {directAnswer}
            </p>

            {additionalContext && (
              <p className="text-white/50 text-sm mt-2 leading-relaxed">
                {additionalContext}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AEOAnswerBox;
