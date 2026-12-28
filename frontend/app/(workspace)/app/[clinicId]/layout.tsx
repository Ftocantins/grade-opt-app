import type { ReactNode } from "react";
import { AppShell } from "@/components/workspace/app-shell";

export default function ClinicLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
