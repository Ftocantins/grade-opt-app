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
    await page.getByLabel("E-mail de contato").fill(local.email);
    await page.getByRole("button", { name: "Continuar para funcionamento" }).click();
    await page.getByRole("button", { name: /Manhã/ }).click();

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
    await page.getByRole("button", { name: "Concluir e abrir dashboard" }).click();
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
    expect(posts).toBe(scenario === "replay" ? 2 : 1);
    await expect.poll(() => page.evaluate(k => sessionStorage.getItem(k), preference)).toBe(clinicId);
    await expect.poll(() => page.evaluate(k => sessionStorage.getItem(k), draft)).toBeNull();
  });
}
