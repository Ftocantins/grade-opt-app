import type { Locator, Page } from "@playwright/test";
import { clinics, expect, login, test } from "./fixtures";

async function drag(page: Page, start: Locator, end: Locator, mobile: boolean) {
  await start.evaluate(node => node.scrollIntoView({ block: "center", behavior: "instant" }));
  const center = async (cell: Locator) => {
    const box = (await cell.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const from = await center(start);
  const to = await center(end);
  if (mobile) {
    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await client.detach();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
  }
}

test("weekday hours, pointer strokes and keyboard produce the same normalized draft", async ({ page, local, isMobile }) => {
  local.run("purchase");
  const id = local.run("account");
  await login(page, local.email, local.password);
  await page.getByRole("link", { name: "Configurar nova clínica" }).click();
  await page.getByLabel("Nome da clínica").fill("Clínica Teste");
  await page.getByLabel("E-mail de contato").fill(local.email);
  const next = page.getByRole("button", { name: "Continuar para funcionamento" });
  await next.click();

  const table = page.getByRole("table", { name: "Horários de funcionamento" });
  const cell = (name: string) => table.getByRole("button", { name });
  const saved = () => page.evaluate(user => JSON.parse(sessionStorage.getItem(
    "gradeleve-onboarding-draft-v2:" + user)!).form.operating_hours, id);
  await expect(table.getByRole("button", { pressed: false })).toHaveCount(91);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const noon = cell("Segunda-feira 12:00");
  await noon.hover();
  expect(await saved()).toEqual([]);
  if (isMobile) await noon.tap();
  else await noon.click();
  await expect(noon).toHaveAttribute("aria-pressed", "true");
  await drag(page, cell("Terça-feira 09:00"), cell("Terça-feira 11:00"), !!isMobile);
  await expect(cell("Terça-feira 10:00")).toHaveAttribute("aria-pressed", "true");
  const lunch = { weekday: 1, start: "12:00", end: "13:00" };
  expect(await saved()).toEqual([lunch, { weekday: 2, start: "09:00", end: "12:00" }]);
  await drag(page, cell("Terça-feira 11:00"), cell("Terça-feira 10:00"), !!isMobile);
  expect(await saved()).toEqual([lunch, { weekday: 2, start: "09:00", end: "10:00" }]);
  await cell("Terça-feira 13:00").press("Space");
  await expect(cell("Terça-feira 13:00")).toHaveAttribute("aria-pressed", "true");
  await cell("Terça-feira 14:00").press("Enter");
  const split = [
    lunch,
    { weekday: 2, start: "09:00", end: "10:00" },
    { weekday: 2, start: "13:00", end: "15:00" },
  ];
  expect(await saved()).toEqual(split);
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await next.click();
  await page.reload();
  await expect(noon).toHaveAttribute("aria-pressed", "true");
  expect(await saved()).toEqual(split);
  const shortcut = (name: string) => page.getByRole("button", { name }).click();
  await shortcut("Limpar");
  await shortcut("Seg–Sex");
  await shortcut("Manhã");
  await shortcut("Tarde");
  expect(await saved()).toHaveLength(10);
  await shortcut("Limpar");
  await shortcut("Seg–Dom");
  await shortcut("Manhã");
  expect(await saved()).toHaveLength(7);
  await shortcut("Dia inteiro");
  await expect(table.getByRole("button", { pressed: true })).toHaveCount(91);
  const fullWeek = Array.from({ length: 7 }, (_, day) =>
    ({ weekday: day + 1, start: "07:00", end: "20:00" }));
  expect(await saved()).toEqual(fullWeek);
  const created = page.waitForResponse(r => r.url() === clinics && r.request().method() === "POST");
  await page.getByRole("button", { name: "Concluir e abrir dashboard" }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON().operating_hours).toEqual(fullWeek);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  expect(JSON.parse(local.run("created-hours"))).toEqual(fullWeek);
});
