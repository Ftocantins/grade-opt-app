import type { Membership, WorkspaceEntry } from "@/lib/api/me";

export const sections = {
  dashboard: "Dashboard",
  schedule: "Agenda",
  patients: "Pacientes",
  professionals: "Profissionais",
  optimization: "Otimização",
  import: "Importação",
  settings: "Configurações",
};

export type Section = keyof typeof sections;

export function permitted(member: Membership, section: string): section is Section {
  return section === "schedule" || (member.role === "gestor" && Object.hasOwn(sections, section));
}

export function destination(member: Membership, section = "") {
  const home = member.role === "gestor" ? "dashboard" : "schedule";
  return `/app/${member.clinic_id}/${permitted(member, section) ? section : home}`;
}

export function entryDestination(entry: WorkspaceEntry) {
  const { memberships, user } = entry;
  if (memberships.length === 1) return destination(memberships[0]!);
  try {
    const preferred = sessionStorage.getItem("gradeleve:active:" + user.id);
    const member = memberships.find(m => m.clinic_id === preferred);
    if (member) return destination(member);
  } catch {
    // Without tab storage the selector is always available.
  }
  return "/app/clinics";
}

export function rememberClinic(userId: string, member: Membership) {
  try {
    sessionStorage.setItem("gradeleve:active:" + userId, member.clinic_id);
  } catch {
    // A verified link works even if the browser blocks storage.
  }
}

// Carry only known internal paths across login. GET /me still checks membership.
export function loginDestination(path: string) {
  if (path === "/app/clinics" || path === "/app/clinics/new") return path;
  const match = /^\/app\/([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})(?:\/([a-z]+)(?:\/([a-z0-9-]+))?)?$/.exec(path);
  if (!match || (match[2] && !Object.hasOwn(sections, match[2]))) return "/app";
  if (match[3] && !["patients", "professionals", "settings"].includes(match[2]!)) return "/app";
  return path;
}
