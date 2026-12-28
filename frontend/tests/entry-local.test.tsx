import { it, vi, expect } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EntryForm } from "@/app/(auth)/entry-form";
import { randomUUID } from "node:crypto";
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

  async function mail() {
    const base = "http://127.0.0.1:55324/api/v1";
    const inbox = await (await fetch(base + "/messages")).json();
    const message = inbox.messages.find((item: { To: { Address: string }[] }) => item.To[0]?.Address === email);
    if (!message) throw new Error("Missing local confirmation");
    const { HTML } = await (await fetch(base + "/message/" + message.ID)).json();
    const link = new URL(HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
    const hash = link.searchParams.get("token_hash");
    if (link.origin !== site || link.pathname !== "/auth/confirm" || link.searchParams.get("type") !== "email"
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
}, 30000);
