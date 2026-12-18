import { Plus, Minus } from "lucide-react";
import type { FaqItem } from "@/lib/content/landing";

interface FaqAccordionProps {
  items: FaqItem[];
  labelledBy?: string;
  ariaLabel?: string;
}

/**
 * Accessible non-exclusive accordion built with native <details>/<summary>.
 * Follows Modern Web Guidance: no headings inside <summary>, wide click target,
 * and allows users to compare multiple answers open simultaneously.
 */
export function FaqAccordion({
  items,
  labelledBy,
  ariaLabel,
}: FaqAccordionProps) {
  return (
    <div
      className="divide-y divide-rule border-y border-rule"
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
    >
      {items.map((item) => (
        <details key={item.id} className="faq-item group">
          <summary className="flex min-h-[64px] cursor-pointer items-center justify-between gap-6 py-5 text-left text-[1.125rem] font-medium leading-[1.35] text-ink transition-colors hover:text-primary md:text-[1.25rem]">
            <span>{item.question}</span>
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rule bg-surface text-ink transition-colors group-hover:border-primary/40 group-hover:text-primary"
              aria-hidden="true"
            >
              <Plus className="h-4 w-4 group-open:hidden" />
              <Minus className="hidden h-4 w-4 group-open:block" />
            </span>
          </summary>
          <div className="pb-6 pr-12 text-[1rem] leading-[1.6] text-secondary">
            <p>{item.answer}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
