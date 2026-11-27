import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { Helmet } from "react-helmet-async";

export interface FAQItem {
  question: string;
  answer: string;
}

interface Props {
  faqs: FAQItem[];
  title?: string;
  subtitle?: string;
  className?: string;
  defaultOpen?: number;
  showSchema?: boolean;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * PremiumFAQSection — Premium FAQ accordion with full FAQPage schema.
 *
 * Replaces the FAQSection in SuperSEOWrapper for content pages.
 * Optimized for Google PAA (People Also Ask), featured snippets, and AI answer engines.
 */
export function PremiumFAQSection({
  faqs,
  title = "Frequently Asked Questions",
  subtitle,
  className = "",
  defaultOpen = 0,
  showSchema = true,
}: Props) {
  const [openIndex, setOpenIndex] = useState<number>(defaultOpen);

  const validFaqs = faqs.filter(
    (f) => f.question?.trim().length >= 10 && stripHtml(f.answer).length >= 25
  );

  if (validFaqs.length === 0) return null;

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: stripHtml(faq.answer),
      },
    })),
  };

  return (
    <>
      {showSchema && (
        <Helmet>
          <script type="application/ld+json">
            {JSON.stringify(faqSchema)}
          </script>
        </Helmet>
      )}

      <section
        className={`${className}`}
        itemScope
        itemType="https://schema.org/FAQPage"
        data-testid="section-premium-faq"
        aria-label={title}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
            <HelpCircle className="w-4 h-4 text-[#C8A661]" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">{title}</h2>
            {subtitle && (
              <p className="text-white/40 text-sm mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="space-y-2" role="list">
          {validFaqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div
                key={i}
                className={`border rounded-xl overflow-hidden transition-all duration-200 ${
                  isOpen
                    ? "border-[#C8A661]/30 bg-[#C8A661]/5"
                    : "border-white/5 bg-white/[0.025]"
                }`}
                itemScope
                itemType="https://schema.org/Question"
                data-testid={`faq-item-${i}`}
                role="listitem"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? -1 : i)}
                  className="w-full flex items-start justify-between gap-4 px-5 py-4 text-left group"
                  aria-expanded={isOpen}
                  data-testid={`button-faq-${i}`}
                >
                  <h3
                    className={`font-semibold text-sm sm:text-base leading-snug transition-colors ${
                      isOpen ? "text-[#C8A661]" : "text-white group-hover:text-white/80"
                    }`}
                    itemProp="name"
                    data-testid={`text-faq-q-${i}`}
                  >
                    {faq.question}
                  </h3>
                  <ChevronDown
                    className={`w-4 h-4 flex-shrink-0 mt-0.5 transition-all duration-200 ${
                      isOpen
                        ? "rotate-180 text-[#C8A661]"
                        : "text-white/30 group-hover:text-white/50"
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    className="px-5 pb-5"
                    itemProp="acceptedAnswer"
                    itemScope
                    itemType="https://schema.org/Answer"
                  >
                    <div
                      className="text-white/60 text-sm leading-relaxed border-t border-white/5 pt-3"
                      itemProp="text"
                      data-testid={`text-faq-a-${i}`}
                      dangerouslySetInnerHTML={{ __html: faq.answer }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

export default PremiumFAQSection;
