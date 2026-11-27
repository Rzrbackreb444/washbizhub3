import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FAQItem {
  question: string;
  answer: string;
}

interface InteractiveFAQProps {
  items: FAQItem[];
  title?: string;
  className?: string;
}

export function InteractiveFAQ({ items, title, className = "" }: InteractiveFAQProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (!items || items.length === 0) return null;

  return (
    <div className={className} data-testid="section-interactive-faq">
      {title && (
        <h2 className="text-xl font-bold text-white mb-4">{title}</h2>
      )}
      <div className="flex flex-col gap-2">
        {items.map((item, i) => {
          const isOpen = openIndex === i;
          return (
            <div
              key={i}
              className="border border-white/10 rounded-lg overflow-hidden bg-white/[0.02]"
              data-testid={`faq-item-${i}`}
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-3 p-4 text-left hover-elevate"
                data-testid={`button-faq-toggle-${i}`}
                aria-expanded={isOpen}
              >
                <span className="text-sm font-semibold text-white pr-2">{item.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#C8A661] flex-shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all duration-200 ${
                  isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                }`}
              >
                <div className="px-4 pb-4 text-sm text-white/60 leading-relaxed">
                  {item.answer}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
