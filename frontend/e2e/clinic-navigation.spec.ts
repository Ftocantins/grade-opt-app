import type { Page } from "@playwright/test";
import type { Interval } from "../lib/workspace/operating-hours";
import { api, clinics, expect, login, test } from "./fixtures";

for (const scenario of ["outage", "revoked", "replay"] as const) {
  test("opens committed clinic using current access after " + scenario, async ({ page, local }) => {
    local.run("purchase");
    const id = local.run("account");
    const draft = "gradeleve-onboarding-draft-v2:" + id;
    const preference = "gradeleve:active:" + id;
    await login(page, local.email, local.password);
    await page.getByRole("link", { name: "Configurar nova clínica" }).click();
    await page.getByLabel("Nome da clínica").fill("Clínica Primavera");
    const email = "contato@example.org";
    await page.getByLabel("E-mail de contato").fill(email);
    await page.getByLabel("E-mail institucional").fill(email);
    await page.getByLabel(/Número de profissionais/).fill("200");
    await page.getByRole("button", { name: "Continuar para funcionamento" }).click();
    const submit = page.getByRole("button", { name: "Concluir e abrir dashboard" });
    await expect(submit).toBeDisabled();

    // Compare each browser to the same expected wire body and committed SQL rows.
    const expectedHours: Interval[] = [];
    if (scenario === "replay") {
      for (const cell of ["Segunda-feira 12:00", "Terça-feira 09:00", "Terça-feira 13:00", "Terça-feira 14:00"]) {
        await page.getByRole("button", { name: cell }).click();
      }
      expectedHours.push(
        { weekday: 1, start: "12:00", end: "13:00" },
        { weekday: 2, start: "09:00", end: "10:00" },
        { weekday: 2, start: "13:00", end: "15:00" },
      );
    } else {
      const split = scenario === "outage";
      await page.getByRole("button", { name: split ? "Seg–Sex" : "Seg–Dom" }).click();
      await page.getByRole("button", { name: /Manhã/ }).click();
      if (split) await page.getByRole("button", { name: /Tarde/ }).click();
      for (let weekday = 1; weekday <= (split ? 5 : 7); weekday++) {
        expectedHours.push({ weekday, start: "08:00", end: "12:00" });
        if (split) expectedHours.push({ weekday, start: "13:00", end: "18:00" });
      }
    }
    const expected = {
      name: "Clínica Primavera", address: null, contact_email: email, institutional_email: email,
      professional_count_estimate: 200, timezone: "America/Sao_Paulo", operating_hours: expectedHours,
    };
    let originalKey = "";

    let posts = 0;
    let reads = 0;
    let clinicId = "";
    await page.route(api, async route => {
      reads++;
      if (scenario === "outage" && reads === 1) return route.fulfill({ status: 503 });
      await route.continue();
    });
    await page.route(clinics, async route => {
      posts++;
      const key = route.request().headers()["idempotency-key"];
      if (posts === 1) originalKey = key ?? "";
      expect(originalKey).toBeTruthy();
      expect(key).toBe(originalKey);
      expect(route.request().postDataJSON()).toEqual(expected);
      const response = await route.fetch();
      expect(response.status()).toBe(posts === 1 ? 201 : 200);
      const body = await response.json();
      if (posts === 1) clinicId = body.clinic_id;
      else expect(body.clinic_id).toBe(clinicId);
      if (scenario === "revoked") local.run("revoke-created");
      if (scenario === "replay" && posts === 1) {
        local.run("demote-created");
        return route.abort("failed");
      }
      await route.fulfill({ response });
    });
    await submit.click();
    if (scenario === "outage") {
      const retry = page.getByRole("button", { name: "Tentar abrir novamente" });
      await expect(retry).toBeVisible();
      expect(await page.evaluate(k => JSON.parse(sessionStorage.getItem(k)!), draft)).toEqual({ committedClinicId: clinicId });
      expect(await page.evaluate(k => sessionStorage.getItem(k), preference)).toBeNull();
      await retry.click();
      await expect(page.getByText("Sua clínica foi criada. Ainda não há atendimentos.")).toBeVisible();
      await expect(page).toHaveURL("/app/" + clinicId + "/dashboard");
      await expect(page.getByText("Clínica Primavera", { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Agenda" })).toHaveAttribute("href", "/app/" + clinicId + "/schedule");
      expect(reads).toBeGreaterThanOrEqual(2);
    } else if (scenario === "revoked") {
      await expect(page.getByRole("main").getByRole("alert")).toHaveText("Clínica indisponível para esta conta.");
      await expect(page.getByText(/Primavera|Dashboard/)).toHaveCount(0);
      expect(await page.evaluate(k => sessionStorage.getItem(k), preference)).toBeNull();
      expect(JSON.parse(local.run("created-hours"))).toEqual(expectedHours);
      expect(posts).toBe(1);
      return;
    } else {
      await expect(page.getByText("Não foi possível confirmar a criação.")).toBeVisible();
      await page.reload();
      await page.getByRole("button", { name: "Tentar novamente" }).click();
      await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
      await expect(page).toHaveURL("/app/" + clinicId + "/schedule");
      await expect(page.getByText("Dashboard")).toHaveCount(0);
    }
    expect(JSON.parse(local.run("created-hours"))).toEqual(expectedHours);
    expect(posts).toBe(scenario === "replay" ? 2 : 1);
    await expect.poll(() => page.evaluate(k => sessionStorage.getItem(k), preference)).toBe(clinicId);
    await expect.poll(() => page.evaluate(k => sessionStorage.getItem(k), draft)).toBeNull();
  });
}

async function blockTabWrites(page: Page) {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage && key.startsWith("gradeleve") && !sessionStorage.getItem("quota-restored")) {
        throw new DOMException("Storage full", "QuotaExceededError");
      }
      write.call(this, key, value);
    };
  });
}

async function directSetupWithoutReview(page: Page, clinic: string, restore: boolean) {
  if (restore) await page.evaluate(() => sessionStorage.setItem("quota-restored", "1"));
  await page.goto("/app/clinics/new");
  const name = page.getByLabel("Nome da clínica");
  const card = page.getByRole("heading", { name: clinic });
  await expect(card.or(name)).toBeVisible();
  await expect(name).toHaveCount(0, { timeout: 1000 });
  await expect(card).toBeVisible();
  await expect(page).toHaveURL(/\/app\/clinics$/);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await page.getByRole("link", { name: "Configurar nova clínica" }).click();
  await expect(name).toHaveValue("");
}

for (const storage of ["writable", "blocked", "restored"] as const) {
  test(`reviews an uncertain Escala creation after reauthentication with ${storage} storage`, async ({ page, local }) => {
    if (storage !== "writable") await blockTabWrites(page);
    local.run("escala");
    const user = local.run("account");
    await login(page, local.email, local.password);
    await page.getByRole("link", { name: "Configurar nova clínica" }).click();
    await page.getByLabel("Nome da clínica").fill("Clínica Primavera");
    await page.getByLabel("E-mail de contato").fill("contato@example.org");
    await page.getByRole("button", { name: "Continuar para funcionamento" }).click();
    await page.getByRole("button", { name: /Manhã/ }).click();

    const keys: string[] = [];
    let clinicId = "";
    await page.route(clinics, async route => {
      keys.push(route.request().headers()["idempotency-key"]!);
      if (keys.length > 1) return route.fulfill({ status: 401 });
      const response = await route.fetch();
      expect(response.status()).toBe(201);
      clinicId = (await response.json()).clinic_id;
      await route.abort("failed");
    });
    await page.getByRole("button", { name: "Concluir e abrir dashboard" }).click();
    await page.getByRole("button", { name: "Tentar novamente" }).click();
    await expect(page.getByText("Sua sessão expirou.")).toBeVisible();
    expect(keys[0]).toBeTruthy();
    expect(keys).toEqual([keys[0], keys[0], keys[0]]);
    expect(await page.evaluate(id => sessionStorage.getItem("gradeleve-onboarding-draft-v2:" + id), user)).toBeNull();

    // The expiry notice is server rendered before the login form becomes interactive.
    await page.waitForLoadState("networkidle");
    const refreshed = page.waitForResponse(r => r.url() === api && r.status() === 200, { timeout: 30000 });
    await page.getByLabel("E-mail", { exact: true }).fill(local.email);
    await page.getByLabel("Senha", { exact: true }).fill(local.password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    expect(await (await refreshed).json()).toMatchObject({
      memberships: [{ clinic_id: clinicId }], clinic_creation: { allowed: true, remaining_clinics: 2 },
    });
    const review = page.getByRole("button", { name: "Já conferi minhas clínicas" });
    await expect(review).toBeVisible();
    await expect(page.getByRole("heading", { name: "Clínica Primavera" })).toBeVisible();
    await expect(page.getByText("Configurar nova clínica")).toHaveCount(0);
    await page.getByRole("link", { name: "Clínica Primavera Gestor" }).click();
    await page.getByText("Opções da clínica").click();
    await page.getByRole("link", { name: "Configurar nova clínica" }).click();
    await expect(review.or(page.getByLabel("Nome da clínica"))).toBeVisible();
    await expect(page.getByLabel("Nome da clínica")).toHaveCount(0, { timeout: 1000 });
    await expect(review).toBeVisible();
    if (storage === "writable") {
      await page.goto("/app/clinics/new");
      await expect(review).toBeVisible();
      await review.click();
      await page.getByRole("link", { name: "Configurar nova clínica" }).click();
      await expect(page.getByLabel("Nome da clínica")).toHaveValue("");
    } else {
      await directSetupWithoutReview(page, "Clínica Primavera", storage === "restored");
    }
    expect(keys).toHaveLength(3);
    local.run("created-hours"); // Fixture lookup requires exactly one receipt.
  });
}

async function submitConflict(page: Page) {
  const create = page.getByRole("link", { name: "Configurar nova clínica" });
  await create.click();
  await page.getByLabel("Nome da clínica").fill("Clínica Alterada");
  await page.getByLabel("E-mail de contato").fill("contato@example.org");
  await page.getByRole("button", { name: "Continuar para funcionamento" }).click();
  await page.getByRole("button", { name: /Manhã/ }).click();

  // Commit a different valid name under this key before forwarding the browser's request.
  let posts = 0;
  await page.route(clinics, async route => {
    posts++;
    if (posts === 1) {
      const original = await route.fetch({ postData: { ...route.request().postDataJSON(), name: "Clínica Original" } });
      expect(original.status()).toBe(201);
    }
    await route.continue();
  });
  const result = page.waitForResponse(r => r.url() === clinics && r.request().method() === "POST");
  await page.getByRole("button", { name: "Concluir e abrir dashboard" }).click();
  expect((await result).status()).toBe(409);
  const review = page.getByRole("button", { name: "Já conferi minhas clínicas" });
  const notice = page.getByText("Esta solicitação já foi usada com outros dados.");
  await expect(review).toBeVisible();
  await expect(notice).toBeVisible();
  return { review, notice, create, countPosts: () => posts };
}

for (const storage of ["blocked", "restored"] as const) {
  test(`requires conflict review after reload with ${storage} storage`, async ({ page, local }) => {
    await blockTabWrites(page);
    local.run("escala");
    local.run("account");
    await login(page, local.email, local.password);
    const { review, notice, create, countPosts } = await submitConflict(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Clínica Original" })).toBeVisible();
    await expect(create).toHaveCount(0, { timeout: 1000 });
    await expect(review).toBeVisible();
    await expect(notice).toBeVisible();
    await page.getByRole("link", { name: "Clínica Original Gestor" }).click();
    await page.getByText("Opções da clínica").click();
    await create.click();
    await expect(review).toBeVisible();
    await expect(notice).toBeVisible();
    if (storage === "restored") {
      await directSetupWithoutReview(page, "Clínica Original", true);
    } else {
      await review.click();
      await expect(create).toBeVisible();
      await expect(review).toHaveCount(0);
      await expect(notice).toHaveCount(0);
      await create.click();
      await expect(page.getByLabel("Nome da clínica")).toHaveValue("");
    }
    expect(countPosts()).toBe(1);
    local.run("created-hours");
  });
}

test("requires conflict review through the clinic menu and direct setup links", async ({ page, local }) => {
  local.run("escala");
  local.run("account");
  await login(page, local.email, local.password);
  const { review, notice, create, countPosts } = await submitConflict(page);
  await page.getByRole("link", { name: "Clínica Original Gestor" }).click();
  await page.getByText("Opções da clínica").click();
  await create.click();
  await expect(review).toBeVisible();
  await expect(notice).toBeVisible();
  await page.goto("/app/clinics/new");
  await expect(review).toBeVisible();
  await expect(page.getByLabel("Nome da clínica")).toHaveCount(0);
  await page.goto("/app/clinics");
  await expect(review).toBeVisible();
  await expect(create).toHaveCount(0);
  await review.click();
  await create.click();
  await expect(page.getByLabel("Nome da clínica")).toHaveValue("");
  expect(countPosts()).toBe(1);
  local.run("created-hours"); // Exactly one creation receipt.
});

test("starts additional setup only from the selector and restores edits after another deliberate start", async ({ page, local }) => {
  local.run("escala");
  local.run("account");
  local.run("gerente");
  await login(page, local.email, local.password);
  await page.getByText("Opções da clínica").click();
  const create = page.getByRole("link", { name: "Configurar nova clínica" });
  await expect(create).toHaveAttribute("href", "/app/clinics");
  await create.click();
  const card = page.getByRole("heading", { name: "Beta" });
  const name = page.getByLabel("Nome da clínica");
  await expect(card).toBeVisible();
  await create.click();
  await name.fill("Clínica Verão");
  const verified = page.waitForResponse(api);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  expect((await verified).status()).toBe(200);
  await expect(name).toHaveValue("Clínica Verão");

  await page.reload();
  await expect(card).toBeVisible();
  await expect(name).toHaveCount(0);
  await create.click();
  await expect(name).toHaveValue("Clínica Verão");
  await page.getByRole("link", { name: "Voltar para minhas clínicas" }).click();
  await expect(card).toBeVisible();
  await page.goBack();
  await expect(card).toBeVisible();
  await expect(page).toHaveURL(/\/app\/clinics$/);
  await expect(name).toHaveCount(0);

  await create.click();
  await expect(name).toHaveValue("Clínica Verão");
  await page.getByLabel("E-mail de contato").fill("contato@example.org");
  await page.getByRole("button", { name: "Continuar para funcionamento" }).click();
  await page.getByRole("button", { name: /Manhã/ }).click();
  await page.getByRole("button", { name: "Concluir e abrir dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  local.run("created-hours");
});
