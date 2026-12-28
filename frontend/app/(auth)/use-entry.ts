"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { resetPassword } from "@/lib/auth/recovery";
import { useLogout } from "@/lib/auth/session-boundary";
import { enter, type EntryResult } from "@/lib/auth/entry";
import { loginDestination } from "@/lib/workspace/routing";

const messages = {
  invalid_credentials: "Não foi possível entrar. Confira seus dados.",
  confirmation_required: "Confirme seu e-mail antes de entrar.",
  invalid_link: "Link inválido ou expirado.",
  invalid_input: "Confira o e-mail e use uma senha mais forte.",
  unavailable: "Não foi possível verificar seu acesso. Tente novamente.",
};

export function useEntry() {
  const logout = useLogout();
  const router = useRouter();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<EntryResult>();

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(action: Parameters<typeof enter>[0] | { kind: "reset"; password: string }) {
    if (lock.current || seconds) return;
    lock.current = true;
    setPending(true);
    setResult(undefined);
    const outcome = action.kind === "reset" ? await resetPassword(action.password) : await enter(action);
    if (outcome.state === "password_updated") return logout();
    if (outcome.state === "recovery_verified") return router.replace("/reset-password");
    if (outcome.state === "authenticated") {
      return router.replace(action.kind === "login" ? loginDestination(location.hash.slice(1)) : "/app");
    }
    if (outcome.state === "email_sent" && action.kind === "signup") {
      return router.replace("/check-email");
    }
    if (outcome.state === "error" && outcome.code === "rate_limited") {
      setSeconds(outcome.retry_after_seconds);
    }
    setResult(outcome);
    setPending(false);
    lock.current = false;
  }

  const code = result?.state === "error" ? result.code : null;
  const error = code && code !== "rate_limited" ? messages[code] : null;
  const status = pending ? "Aguarde…" : seconds ? `Tente novamente em ${seconds} s.` : null;
  return { submit, error, code, status, pending, disabled: pending || seconds > 0, sent: result?.state === "email_sent" };
}
