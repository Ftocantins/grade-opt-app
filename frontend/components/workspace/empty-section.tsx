import { CalendarDays, LayoutDashboard, LockKeyhole } from "lucide-react";

export function EmptySection({ title, message }: { title: string; message?: string }) {
  const Icon = title === "Agenda" ? CalendarDays : title === "Dashboard" ? LayoutDashboard : LockKeyhole;
  return (
    <section className="mt-8 rounded-[28px] border border-rule bg-surface px-6 py-14 text-center shadow-subtle">
      <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-stage-base text-primary">
        <Icon size={26} aria-hidden="true" />
      </div>
      <h1 className="type-heading-sm">{title}</h1>
      <p className="mt-3 text-secondary">{message ?? "Esta área ainda não está disponível."}</p>
    </section>
  );
}
