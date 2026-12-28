import type { Metadata } from "next";
import { WorkspaceAccess } from "@/lib/auth/workspace-access";
import { VerifiedEntry } from "@/lib/auth/verified-entry";

export const metadata: Metadata = {
  title: "Área da clínica",
  robots: { index: false, follow: false },
};

// Current route children depend on the synthetic store. Keep them unmounted
// until 01-F3b replaces them with membership-aware pages.
export default function WorkspaceGroupLayout() {
  return <WorkspaceAccess><VerifiedEntry /></WorkspaceAccess>;
}
