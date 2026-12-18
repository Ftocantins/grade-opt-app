import type { ReactNode } from "react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <MarketingHeader />
      <main id="conteudo-principal" className="flex-1">
        {children}
      </main>
      <MarketingFooter />
    </div>
  );
}
