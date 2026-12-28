import { SessionBoundary } from "@/lib/auth/session-boundary";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource/libre-caslon-display/400.css";
import "./globals.css";

const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const metadata: Metadata = {
  title: {
    default: "GradeLeve — Otimização de agendas para clínicas de terapias",
    template: "%s · GradeLeve",
  },
  description:
    "Conheça o GradeLeve, uma proposta de organização e otimização de agendas para clínicas multidisciplinares, com foco em TEA, disponibilidade e continuidade do cuidado. Explore uma simulação de economia administrativa.",
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "GradeLeve",
    title: "GradeLeve — Otimização de agendas para clínicas de terapias",
    description:
      "Organize a grade de horários da sua clínica multidisciplinar conciliando disponibilidade, especialidades e continuidade terapêutica.",
  },
  robots: allowIndexing
    ? { index: true, follow: true }
    : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FCFBF8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a href="#conteudo-principal" className="skip-link">
          Pular para o conteúdo principal
        </a>
        <SessionBoundary>{children}</SessionBoundary>
      </body>
    </html>
  );
}
