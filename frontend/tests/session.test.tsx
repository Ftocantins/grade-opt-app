import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LogoutButton, SessionBoundary } from "@/lib/auth/session-boundary";
import { sessionRead, watchSession } from "@/lib/auth/session";
import { enter } from "@/lib/auth/entry";
import { ConfirmEmail } from "@/app/auth/confirm/confirm-email";
import ResetPasswordPage from "@/app/(auth)/reset-password/page";
import { canReset, forgetRecovery, resetPassword } from "@/lib/auth/recovery";

const { auth, replace, recovery } = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(), refreshSession: vi.fn(), signOut: vi.fn(), onAuthStateChange: vi.fn(),
    resetPasswordForEmail: vi.fn(),
  },
  recovery: { verifyOtp: vi.fn(), updateUser: vi.fn() },
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/auth/browser", () => ({ browserClient: () => ({ auth }), retryDelay: () => 60, authFetch: vi.fn() }));
vi.mock("@/lib/auth/config", () => ({ authConfig: () => ({ url: "https://example.org", key: "test" }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: recovery }) }));

const session = (token: string, id = "A") => ({ data: { session: { access_token: token, user: { id } } } });
const response = (status: number) => new Response(null, { status });
const draft = "gradeleve-onboarding-draft-v2:A";
const preference = "gradeleve:active:A";

afterEach(() => {
  cleanup();
  forgetRecovery();
  vi.resetAllMocks();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});

it("requires a new link after recovery state is lost, even with an ordinary session", async () => {
  auth.getSession.mockResolvedValue(session("ordinary"));
  render(<ResetPasswordPage />);
  expect(await screen.findByRole("link")).toHaveAttribute("href", "/forgot-password");
  expect(screen.queryByLabelText(/Nova senha/)).toBeNull();
  expect(await resetPassword("unrelated")).toMatchObject({ code: "invalid_link" });
  expect(recovery.updateUser).not.toHaveBeenCalled();
});

it("rejects expired recovery links only after the explicit click", async () => {
  history.replaceState(null, "", "/auth/confirm?type=recovery&token_hash=expired");
  recovery.verifyOtp.mockResolvedValue({ error: { status: 403 } });
  render(<ConfirmEmail />);
  expect(location.search).toBe("");
  expect(recovery.verifyOtp).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Link inválido ou expirado.");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/forgot-password");
  expect(recovery.verifyOtp).toHaveBeenCalledWith({ token_hash: "expired", type: "recovery" });
  expect(canReset()).toBe(false);
});

it("requires matching passwords and retains the verified flow for a manual retry on outage", async () => {
  recovery.verifyOtp.mockResolvedValue({
    data: { user: { email_confirmed_at: "confirmed" }, session: { expires_at: Date.now() / 1000 + 60 } },
  });
  expect(await enter({ kind: "verifyRecovery", hash: "example" })).toEqual({ state: "recovery_verified" });
  recovery.updateUser.mockResolvedValue({ error: { status: 503 } });
  render(<ResetPasswordPage />);
  const password = " new password ";
  fireEvent.change(screen.getByLabelText(/Nova senha/), { target: { value: password } });
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByLabelText(/Confirme/)).toHaveFocus();
  expect(recovery.updateUser).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/Confirme/), { target: { value: password } });
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Tente novamente"));
  expect(recovery.updateUser).toHaveBeenCalledWith({ password });
  expect(canReset()).toBe(true);
});

it("refreshes once and retries the read with the new token", async () => {
  auth.getSession.mockResolvedValue(session("first"));
  auth.refreshSession.mockResolvedValue(session("second"));
  const read = vi.fn().mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200));
  expect((await sessionRead(read)).status).toBe(200);
  expect(read.mock.calls).toEqual([["first", "A"], ["second", "A"]]);
  expect(auth.refreshSession).toHaveBeenCalledTimes(1);
});

it.each(["invalid", "persistent", "outage", "offline", "switch"])("bounds refresh on %s", async kind => {
  const expired = vi.fn();
  window.addEventListener("gradeleve:expired", expired);
  sessionStorage.setItem(draft, "example");
  auth.getSession.mockResolvedValue(session("first"));
  if (kind === "offline") auth.refreshSession.mockRejectedValue(new Error("network"));
  else if (kind === "persistent") auth.refreshSession.mockResolvedValue(session("second"));
  else if (kind === "switch") auth.refreshSession.mockResolvedValue(session("other", "B"));
  else auth.refreshSession.mockResolvedValue({ error: { status: kind === "invalid" ? 400 : 503 } });
  const read = vi.fn().mockResolvedValue(response(401));
  const result = await sessionRead(read);
  const unavailable = kind === "outage" || kind === "offline";
  expect(result.status).toBe(unavailable ? 503 : 401);
  expect(auth.refreshSession).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenCalledTimes(kind === "persistent" ? 2 : 1);
  expect(expired).toHaveBeenCalledTimes(unavailable || kind === "switch" ? 0 : 1);
  if (unavailable) expect(sessionStorage.getItem(draft)).toBe("example");
  else if (kind !== "switch") expect(sessionStorage.getItem(draft)).toBeNull();
  expect(auth.signOut).not.toHaveBeenCalled();
  window.removeEventListener("gradeleve:expired", expired);
});

it("passes a service outage through without refreshing or logging out", async () => {
  auth.getSession.mockResolvedValue(session("first"));
  expect((await sessionRead(async () => response(503))).status).toBe(503);
  expect(auth.refreshSession).not.toHaveBeenCalled();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("clears only GradeLeve data when a suspended tab misses signout", async () => {
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  const end = vi.fn();
  const stop = watchSession(end);
  auth.onAuthStateChange.mock.calls[0]![0]("INITIAL_SESSION", session("first").data.session);
  sessionStorage.setItem(preference, "clinic");
  sessionStorage.setItem(draft, "example");
  sessionStorage.setItem("other", "keep");
  auth.getSession.mockResolvedValue({ data: { session: null } });
  window.dispatchEvent(new Event("pageshow"));
  await waitFor(() => expect(end).toHaveBeenCalledOnce());
  expect(Object.keys(sessionStorage)).toEqual(["other"]);
  stop();
});

it("unmounts protected content and allows retry on failed local logout", async () => {
  auth.signOut.mockResolvedValue({ error: { status: 503 } });
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  sessionStorage.setItem(preference, "clinic");
  render(<SessionBoundary><div>private</div><LogoutButton /></SessionBoundary>);
  fireEvent.click(screen.getByText("Sair"));
  expect(screen.queryByText("private")).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a saída");
  expect(sessionStorage.getItem(preference)).toBeNull();
  fireEvent.click(screen.getByText("Tentar novamente"));
  await waitFor(() => expect(auth.signOut).toHaveBeenCalledTimes(2));
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});
