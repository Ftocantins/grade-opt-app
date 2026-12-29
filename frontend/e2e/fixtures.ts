import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };
export const api = "http://127.0.0.1:8000/me";
export const clinics = "http://127.0.0.1:8000/clinics";
export const auth = "http://127.0.0.1:55321/auth/v1";
const site = "http://127.0.0.1:3000";
type Action = "escala" | "purchase" | "account" | "denied" | "gerente" | "gestor" | "revoke" | "created-hours" | "demote-created" | "revoke-created" | "cleanup";

function scenario() {
  const id = randomUUID().replaceAll("-", "");
  const password = randomUUID();
  return {
    email: `pw-${id}@example.org`,
    denied: `denied-${id}@example.org`,
    password,
    run(action: Action) {
      return execFileSync(".venv/bin/python", ["-m", "frontend.e2e.local", action, id], {
        cwd: resolve(__dirname, "../.."), encoding: "utf8", timeout: 30_000,
        input: action === "account" ? password : "", stdio: ["pipe", "pipe", "pipe"],
      }).trim();
    },
  };
}

export const test = base.extend<{ local: ReturnType<typeof scenario> }>({
  local: async ({ context }, runTest) => {
    const local = scenario();
    await context.route("**/*", route => {
      const url = route.request().url();
      return [site, auth, api, clinics].some(prefix => url === prefix || url.startsWith(prefix + "/"))
        ? route.continue() : route.abort();
    });
    try {
      await runTest(local);
    } finally {
      local.run("cleanup");
    }
  },
});

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

export async function mailLink(email: string, type: "email" | "recovery") {
  const mail = "http://127.0.0.1:55324/api/v1";
  const read = async (path: string) => (await fetch(mail + path, { redirect: "error" })).json();
  const message = async () => {
    const inbox = await read("/messages");
    return inbox.messages.find((m: { To: { Address: string }[] }) => m.To[0]?.Address === email)?.ID;
  };
  await expect.poll(message).toBeTruthy();
  const { HTML } = await read("/message/" + await message());
  const link = new URL(HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
  expect(link.origin + link.pathname).toBe(site + "/auth/confirm");
  expect(link.searchParams.get("type")).toBe(type);
  expect(link.searchParams.has("token_hash")).toBe(true);
  return link.href;
}

export async function openLink(page: Page, link: string, button: string) {
  // Avoid printing the token URL in a navigation step. Wait for query removal.
  await page.evaluate(href => location.assign(href), link);
  await expect(page.getByRole("button", { name: button })).toBeVisible();
  expect(new URL(page.url()).search.length).toBe(0);
  await page.getByRole("button", { name: button }).click();
}
