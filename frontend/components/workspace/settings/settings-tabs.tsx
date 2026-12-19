"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, History, Shield, Trash2 } from "lucide-react";

const TABS = [
  { label: "Clínica e horários", segment: "", icon: Building2 },
  { label: "Usuários e permissões", segment: "/users", icon: Shield },
  { label: "Auditoria", segment: "/audit", icon: History },
  { label: "Lixeira (30 dias)", segment: "/trash", icon: Trash2 },
] as const;

export function SettingsTabs({ clinicId }: { clinicId: string }) {
  const pathname = usePathname();
  const base = `/app/${clinicId}/settings`;

  return (
    <nav
      aria-label="Seções de configurações"
      className="flex gap-1.5 overflow-x-auto border-b border-rule/80 pb-3"
    >
      {TABS.map((tab) => {
        const href = `${base}${tab.segment}`;
        const active = pathname === href;
        const Icon = tab.icon;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-colors ${
              active
                ? "bg-stage-base text-primary"
                : "text-secondary hover:bg-stone hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
