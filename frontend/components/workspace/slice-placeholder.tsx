import { ArrowRight, Calendar, LayoutDashboard } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

interface SlicePlaceholderProps {
  clinicId: string;
  sliceLabel: string;
  title: string;
  description: string;
  plannedItems: string[];
}

export function SlicePlaceholder({
  clinicId,
  sliceLabel,
  title,
  description,
  plannedItems,
}: SlicePlaceholderProps) {
  return (
    <div className="mx-auto max-w-[820px] py-6">
      <div className="rounded-[32px] border border-rule/80 bg-surface p-7 shadow-subtle sm:p-10">
        <span className="inline-flex rounded-full bg-stage-base px-3 py-1 text-xs font-semibold tracking-[0.04em] text-primary uppercase">
          {sliceLabel}
        </span>
        <h1 className="type-heading-sm mt-4 text-ink">{title}</h1>
        <p className="mt-3 text-[0.96875rem] leading-relaxed text-secondary">
          {description}
        </p>

        <ul className="mt-6 space-y-2.5 rounded-2xl border border-rule/75 bg-canvas p-5 text-sm text-ink">
          {plannedItems.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink
            href={`/app/${clinicId}/schedule`}
            variant="primary"
            size="compact"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            Ir para a agenda semanal
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
          <ButtonLink
            href={`/app/${clinicId}/dashboard`}
            variant="outline"
            size="compact"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            Voltar ao dashboard
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
