import { randomUUID } from "node:crypto";
import { auth, expect, login, mailLink, openLink, test } from "./fixtures";

test("purchase gate, deliberate confirmation, replay and eligible empty selector", async ({ page, local }) => {
  local.run("purchase");
  for (const email of [local.denied, local.email]) {
    await page.goto("/sign-up");
    await page.getByLabel("Nome completo").fill("Teste Local");
    await page.getByLabel("E-mail", { exact: true }).fill(email);
    await page.getByLabel(/Senha \(/).fill(local.password);
    const response = page.waitForResponse(r => r.url().startsWith(auth + "/signup") && r.request().method() === "POST");
    await page.getByRole("button", { name: "Criar conta" }).click();
    expect((await response).status()).toBe(email === local.denied ? 403 : 200);
    await expect(page.getByRole("heading", { name: "Confira seu e-mail" })).toBeVisible();
  }
  local.run("denied");
  await login(page, local.email, local.password);
  await expect(page.getByText("Confirme seu e-mail antes de entrar.")).toBeVisible();
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login\?expired=1/);

  const link = await mailLink(local.email, "email");
  await openLink(page, link, "Confirmar e-mail");
  await expect(page).toHaveURL("/app/clinics");
  await expect(page.getByText("Você ainda não tem uma clínica.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Configurar nova clínica" })).toHaveAttribute("href", "/app/clinics/new");
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await openLink(page, link, "Confirmar e-mail");
  await expect(page.getByText("Link inválido ou expirado.")).toBeVisible();
});

test("generic recovery feedback and password replacement through Mailpit", async ({ page, local }) => {
  local.run("account");
  for (const email of [local.denied, local.email]) {
    await page.goto("/forgot-password");
    await page.getByLabel("E-mail", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Enviar link de recuperação" }).click();
    await expect(page.getByText("Se houver uma conta com este e-mail, você receberá um link para redefinir a senha.")).toBeVisible();
  }
  await openLink(page, await mailLink(local.email, "recovery"), "Continuar para redefinir senha");
  const password = randomUUID();
  await page.getByLabel(/^Nova senha/).fill(password);
  await page.getByLabel("Confirme a nova senha").fill(password);
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page).toHaveURL("/login");
  await login(page, local.email, local.password);
  await expect(page.getByText("Não foi possível entrar. Confira seus dados.")).toBeVisible();
  await login(page, local.email, password);
  await expect(page.getByText("Criação de clínica indisponível.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Configurar nova clínica" })).toHaveCount(0);
});
