import { randomUUID } from "node:crypto";
import { api, auth, expect, login, test } from "./fixtures";

test("role homes, explicit selector, forged links, tab choices and revocation", async ({ page, context, local }) => {
  const key = "gradeleve:active:" + local.run("account");
  const manager = "/app/" + local.run("gerente");
  await login(page, local.email, local.password);
  await expect(page).toHaveURL(manager + "/schedule");
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await page.goto("/app/clinics");
  await expect(page.getByRole("link", { name: "Beta Gerente" })).toBeVisible();

  await page.evaluate(() => localStorage.setItem("gradeleve-workspace-v1", JSON.stringify({ activeRole: "gestor" })));
  await page.goto(manager + "/dashboard?role=gestor");
  await expect(page.getByText("Acesso indisponível.")).toBeVisible();
  await expect(page.getByText("Dashboard")).toHaveCount(0);
  await page.goto("/app/" + randomUUID() + "/patients/forged");
  await expect(page.getByText("Clínica indisponível para esta conta.")).toBeVisible();
  await expect(page.getByText(/Beta|Horizonte|Pacientes|Modo protótipo/)).toHaveCount(0);

  const ownerId = local.run("gestor");
  const owner = "/app/" + ownerId;
  const fresh = await context.newPage();
  await fresh.goto("/app");
  await expect(fresh.getByRole("heading", { name: "Escolha uma clínica" })).toBeVisible();
  await fresh.getByRole("link", { name: "Alfa Gestor" }).click();
  await expect(fresh).toHaveURL(owner + "/dashboard");
  await expect(fresh.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.bringToFront();
  await page.goto("/app");
  await expect(page).toHaveURL(manager + "/schedule");
  await page.goto(owner + "/patients/old?tab=1#old");
  await expect(page.getByRole("heading", { name: "Pacientes" })).toBeVisible();
  await page.getByText("Trocar de clínica").click();
  await page.getByRole("link", { name: "Beta · Gerente" }).click();
  await expect(page).toHaveURL(manager + "/schedule");
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await expect(page.getByText("Alfa", { exact: true })).toHaveCount(0);
  await page.getByText("Trocar de clínica").click();
  await page.getByRole("link", { name: "Alfa · Gestor" }).click();
  await expect(page).toHaveURL(owner + "/schedule");
  await expect(page.getByText("Alfa", { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(k => sessionStorage.getItem(k), key)).toBe(ownerId);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator(".skip-link").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  // Headless Chrome normally reports both tabs focused.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await fresh.bringToFront();
  local.run("revoke");
  const recheck = page.waitForResponse(api);
  await page.bringToFront();
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  expect((await recheck).status()).toBe(200);
  await expect(page.getByText("Clínica indisponível para esta conta.")).toBeVisible();
  expect(await page.evaluate(k => sessionStorage.getItem(k), key)).toBeNull();
});

test("logout clears both tabs and Back cannot reopen the protected selector", async ({ page, context, local }) => {
  const user = local.run("account");
  const clinic = local.run("gerente");
  await login(page, local.email, local.password);
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/app/clinics");
  await expect(other.getByRole("link", { name: "Beta Gerente" })).toBeVisible();
  await other.goto("/app/" + clinic + "/schedule");
  await expect(other.getByRole("heading", { name: "Agenda" })).toBeVisible();
  const draft = "gradeleve-onboarding-draft-v2:" + user;
  for (const tab of [page, other]) {
    await tab.evaluate(key => sessionStorage.setItem(key, "local"), draft);
    await expect.poll(() => tab.evaluate(id => sessionStorage.getItem("gradeleve:active:" + id), user)).toBe(clinic);
  }
  await page.bringToFront();
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await other.bringToFront();
  for (const tab of [page, other]) {
    await expect(tab.getByRole("heading", { name: "Entrar na sua conta" })).toBeVisible();
    await expect(tab.getByText(/Beta|Agenda/)).toHaveCount(0);
    expect(await tab.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith("gradeleve")))).toEqual([]);
  }
  await other.goBack();
  await expect(other).toHaveURL(/\/login\?expired=1#\/app\/clinics$/);
  await expect(other.getByText("Sua sessão expirou.")).toBeVisible();
  await expect(other.getByText(/Beta|Agenda|Escolha uma clínica/)).toHaveCount(0);
});

test("retryable /me outage and one failed refresh on expiry", async ({ page, local }) => {
  local.run("account");
  local.run("gestor");
  await login(page, local.email, local.password);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  // Only the failure responses are simulated. Login and the successful retry use the real services.
  await page.route(api, route => route.fulfill({ status: 503 }));
  await page.goto("/app/clinics");
  await expect(page.getByText("Não foi possível verificar seu acesso.")).toBeVisible();
  await expect(page.getByText(/Alfa|Você ainda não tem uma clínica/)).toHaveCount(0);
  await page.unroute(api);
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("link", { name: "Alfa Gestor" })).toBeVisible();
  let refreshes = 0;
  await page.route(auth + "/token?grant_type=refresh_token", route => {
    refreshes++;
    return route.fulfill({ status: 400, json: { code: "refresh_token_not_found", message: "Expired" } });
  });
  await page.route(api, route => route.fulfill({ status: 401 }));
  await page.getByRole("link", { name: "Alfa Gestor" }).click();
  await expect(page.getByRole("heading", { name: "Entrar na sua conta" })).toBeVisible();
  expect(refreshes).toBe(1);
  await expect(page.getByText("Alfa")).toHaveCount(0);
});
