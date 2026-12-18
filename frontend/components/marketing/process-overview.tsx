import {
  Building2,
  FolderSync,
  SlidersHorizontal,
  CheckCircle2,
} from "lucide-react";
import { PROCESS_STEPS } from "@/lib/content/landing";

const STEP_ICONS = [
  Building2,
  FolderSync,
  SlidersHorizontal,
  CheckCircle2,
] as const;

/**
 * Four-step connected workflow overview ("Da rotina da clínica à grade organizada")
 * with subtle grid/node visual connectors bridging stages.
 */
export function ProcessOverview() {
  return (
    <div className="relative">
      {/* Subtle horizontal connecting line on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-11 right-12 left-12 hidden h-[2px] bg-gradient-to-r from-mint via-primary/35 to-mint lg:block"
      />

      <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PROCESS_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[index] ?? CheckCircle2;
          return (
            <li
              key={step.number}
              className="relative flex flex-col justify-between rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle md:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums text-xs font-semibold tracking-[0.06em] text-secondary uppercase">
                    Etapa {step.number}
                  </span>
                </div>

                <h3 className="mt-6 text-[1.25rem] font-medium leading-[1.3] text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-[0.96875rem] leading-[1.55] text-secondary">
                  {step.description}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-2 border-t border-rule/60 pt-4 text-xs font-medium text-primary">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-primary"
                />
                <span>{step.tag}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
