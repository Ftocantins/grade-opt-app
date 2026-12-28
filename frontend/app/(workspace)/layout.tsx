import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceAccess } from "@/lib/auth/workspace-access";

export const metadata: Metadata = {
  title: "Área da clínica",
  robots: { index: false, follow: false },
};

export default function WorkspaceGroupLayout({ children }: { children: ReactNode }) {
  return <WorkspaceAccess>{children}</WorkspaceAccess>;
}
