import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceProvider } from "@/lib/workspace/store";

export const metadata: Metadata = {
  title: "Área da clínica",
  robots: { index: false, follow: false },
};

export default function WorkspaceGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <WorkspaceProvider>{children}</WorkspaceProvider>;
}
