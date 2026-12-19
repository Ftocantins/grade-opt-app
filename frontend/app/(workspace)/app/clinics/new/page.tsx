import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { OnboardingWizard } from "@/components/workspace/onboarding-wizard";

export default function NewClinicOnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="border-b border-rule/75 bg-surface px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1000px] items-center justify-between gap-4">
          <Link href="/app/clinics" aria-label="GradeLeve — Voltar às clínicas">
            <GradeLeveLogo variant="light" />
          </Link>
          <Link
            href="/app/clinics"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-secondary hover:bg-stone hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar às clínicas
          </Link>
        </div>
      </header>

      <main
        id="conteudo-principal"
        className="mx-auto flex w-full max-w-[1000px] flex-1 items-center px-4 py-10 sm:px-8"
      >
        <OnboardingWizard />
      </main>
    </div>
  );
}
