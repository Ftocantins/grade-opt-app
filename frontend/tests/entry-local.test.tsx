import { it, vi, expect } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EntryForm } from "@/app/(auth)/entry-form";
import { randomUUID } from "node:crypto";
import { resetPassword, canReset } from "../lib/auth/recovery";
import { sessionRead, signOutLocal } from "../lib/auth/session";
import { enter } from "../lib/auth/entry";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

// Run through .venv/bin/python -m frontend.tests.local_entry
it.skipIf(!process.env.GRADELEVE_TEST_EMAIL)("confirms an eligible local purchase by email", async () => {
  const email = process.env.GRADELEVE_TEST_EMAIL;
  const denied = process.env.GRADELEVE_DENIED_EMAIL;
  const site = "http://127.0.0.1:3000";
  if (process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:55321" ||
      process.env.NEXT_PUBLIC_SITE_URL !== site || !email?.endsWith("@example.org") ||
      !denied?.endsWith("@example.org")) throw new Error("Expected local test settings");

  const password = randomUUID();

  const login = { kind: "login", email, password } as const;

  function check(ok: boolean, label: string) {
    if (!ok) throw new Error(label);
    console.log("Passed", label);
  }

  for (const address of [denied, email]) {
    render(<EntryForm kind="signup" />);
    fireEvent.change(screen.getByLabelText(/Nome/), { target: { value: "Ana Teste" } });
    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: address } });
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: password } });
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/check-email"), { timeout: 5000 });
    replace.mockClear();
    cleanup();
  }
  const blocked = await enter(login);
  check(blocked.state === "error" && blocked.code === "confirmation_required", "unconfirmed login blocked");

  async function mail(type = "email") {
    const base = "http://127.0.0.1:55324/api/v1";
    const inbox = await (await fetch(base + "/messages")).json();
    const message = inbox.messages.find((item: { To: { Address: string }[] }) => item.To[0]?.Address === email);
    if (!message) throw new Error("Missing local confirmation");
    const { HTML } = await (await fetch(base + "/message/" + message.ID)).json();
    const link = new URL(HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
    const hash = link.searchParams.get("token_hash");
    if (link.origin !== site || link.pathname !== "/auth/confirm" || link.searchParams.get("type") !== type
        || !hash) throw new Error("Incorrect local confirmation URL");
    return hash;
  }

  const initial = await mail();
  await new Promise(resolve => setTimeout(resolve, 2500));
  check((await enter({ kind: "resend", email })).state === "email_sent", "resend");
  const hash = await mail();
  check(hash !== initial, "fresh confirmation delivered");
  check((await enter({ kind: "verify", hash })).state === "authenticated", "confirmed session");
  const reused = await enter({ kind: "verify", hash });
  check(reused.state === "error" && reused.code === "invalid_link", "consumed link denied");
  check((await enter(login)).state === "authenticated", "confirmed login");

  check((await signOutLocal()).state === "signed_out", "local logout");
  for (const address of [denied, email]) {
    check((await enter({ kind: "recovery", email: address })).state === "email_sent", "generic recovery");
  }
  const recovery = await mail("recovery");
  const newPassword = randomUUID();
  check(!canReset(), "no reset before verification");
  check((await enter({ kind: "verifyRecovery", hash: recovery })).state === "recovery_verified", "verified recovery");
  check(canReset(), "reset enabled in verifying document");
  check((await resetPassword(newPassword)).state === "password_updated", "password updated");
  check(!canReset(), "reset state consumed");
  check((await signOutLocal()).state === "signed_out", "post-reset logout");
  const replay = await enter({ kind: "verifyRecovery", hash: recovery });
  check(replay.state === "error" && replay.code === "invalid_link", "consumed recovery denied");
  const old = await enter(login);
  check(old.state === "error" && old.code === "invalid_credentials", "old password denied");
  check((await enter({ ...login, password: newPassword })).state === "authenticated", "new password accepted");
  let attempts = 0;
  const refreshed = await sessionRead(async token => {
    if (++attempts === 1) return new Response(null, { status: 401 });
    return fetch("http://127.0.0.1:55321/auth/v1/user", {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, Authorization: "Bearer " + token },
    });
  });
  check(refreshed.ok && attempts === 2, "single refresh with provider-verified retry");
  check((await signOutLocal()).state === "signed_out", "new session signed out");
}, 45000);
