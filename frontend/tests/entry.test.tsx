import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EntryForm } from "@/app/(auth)/entry-form";
import { ConfirmEmail } from "@/app/auth/confirm/confirm-email";
import SignUpPage from "@/app/(auth)/sign-up/page";
import { enter } from "@/lib/auth/entry";

const { auth, replace } = vi.hoisted(() => ({
  auth: { signUp: vi.fn(), signInWithPassword: vi.fn(), verifyOtp: vi.fn(), resend: vi.fn() },
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/auth/browser", () => ({ browserClient: () => ({ auth }), retryDelay: () => 2 }));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://127.0.0.1:3000");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:55321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  history.replaceState(null, "", "/");
});

const email = "ana@example.org";
const password = " secret  ";
const confirmed = { data: { session: {}, user: { email_confirmed_at: "2026-01-01" } }, error: null };
const denied = (code: string, status = 400) => ({ error: { status, code, message: "private" } });
const fill = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const button = () => screen.getByRole("button");

it("focuses invalid fields, trims display text and blocks repeat signup", async () => {
  render(<SignUpPage />);
  fireEvent.click(button());
  expect(screen.getByLabelText(/Nome/)).toHaveFocus();
  fill(/Nome/, " Ana ");
  fill(/E-mail/, "bad");
  fireEvent.click(button());
  expect(screen.getByLabelText(/E-mail/)).toHaveFocus();
  fill(/E-mail/, email);
  fireEvent.click(button());
  expect(screen.getByLabelText(/Senha/)).toHaveFocus();
  expect(auth.signUp).not.toHaveBeenCalled();
  fill(/Senha/, password);
  auth.signUp.mockResolvedValue(denied("user_already_exists", 422));
  fireEvent.click(button());
  fireEvent.submit(button().closest("form")!);
  expect(button()).toBeDisabled();
  expect(auth.signUp).toHaveBeenCalledTimes(1);
  expect(auth.signUp).toHaveBeenCalledWith({ email, password, options: { data: { full_name: "Ana" } } });
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/check-email"));
});

it("blocks production signup before calling Auth", async () => {
  vi.stubEnv("NODE_ENV", "production");
  render(<SignUpPage />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(await enter({ kind: "signup", email, password, name: "Ana" })).toMatchObject({ state: "error" });
  expect(auth.signUp).not.toHaveBeenCalled();
});

it("normalizes login failures and opens entry only for confirmed sessions", async () => {
  auth.signInWithPassword.mockResolvedValueOnce(denied("invalid_credentials"))
    .mockResolvedValueOnce(denied("email_not_confirmed"))
    .mockRejectedValueOnce(new Error("private"))
    .mockResolvedValueOnce(confirmed);
  render(<EntryForm kind="login" />);
  fill(/E-mail/, email);
  fill(/Senha/, password);
  fireEvent.click(button());
  expect(await screen.findByRole("alert")).toHaveTextContent("Confira seus dados.");
  fireEvent.click(button());
  expect(await screen.findByText("Reenviar confirmação")).toHaveAttribute("href", "/check-email");
  fireEvent.click(button());
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível verificar seu acesso.");
  expect(replace).not.toHaveBeenCalled();
  fireEvent.click(button());
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/app"));
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email, password });
});

it("disables resend during cooldown and keeps feedback generic", async () => {
  vi.useFakeTimers();
  auth.resend.mockResolvedValueOnce(denied("over_email_send_rate_limit", 429))
    .mockResolvedValueOnce(denied("user_not_found"));
  render(<EntryForm kind="resend" />);
  fill(/E-mail/, email);
  await act(async () => { fireEvent.click(button()); });
  expect(button()).toBeDisabled();
  expect(screen.getByText(/2 s\./)).toBeInTheDocument();
  for (let i = 0; i < 2; i++) await act(async () => { vi.advanceTimersByTime(1000); });
  await act(async () => { fireEvent.click(button()); });
  expect(auth.resend).toHaveBeenCalledWith({ email, type: "signup" });
  expect(screen.getByText(/Se o cadastro/)).toBeInTheDocument();
});

it("strips the hash, waits for a click and submits only once", async () => {
  history.replaceState(null, "", "/auth/confirm?type=email&token_hash=example");
  auth.verifyOtp.mockResolvedValue(confirmed);
  render(<ConfirmEmail />);
  expect(location.search).toBe("");
  expect(auth.verifyOtp).not.toHaveBeenCalled();
  fireEvent.click(button());
  fireEvent.click(button());
  expect(auth.verifyOtp).toHaveBeenCalledTimes(1);
  expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "example", type: "email" });
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/app"));
});

it("offers a new email for expired or consumed links", async () => {
  history.replaceState(null, "", "/auth/confirm?type=email&token_hash=expired");
  auth.verifyOtp.mockResolvedValue(denied("otp_expired", 403));
  render(<ConfirmEmail />);
  fireEvent.click(button());
  expect(await screen.findByRole("alert")).toHaveTextContent("Link inválido ou expirado.");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/check-email");
  expect(replace).not.toHaveBeenCalled();
});

it("continues a deep link after login without accepting arbitrary return URLs", async () => {
  const route = "/app/22222222-2222-4222-8222-222222222222/schedule";
  history.replaceState(null, "", "/login?expired=1#" + route);
  auth.signInWithPassword.mockResolvedValue(confirmed);
  render(<EntryForm kind="login" />);
  fill(/E-mail/, email);
  fill(/Senha/, password);
  fireEvent.click(button());
  await waitFor(() => expect(replace).toHaveBeenCalledWith(route));
});
