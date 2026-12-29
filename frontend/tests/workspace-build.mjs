// Run after a production build with node --test tests/workspace-build.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const build = fileURLToPath(new URL("../.next/", import.meta.url));

test("production registration stays closed without a purchase verifier", () => {
  const html = readFileSync(join(build, "server/app/sign-up.html"), "utf8");
  assert.ok(html.includes("O cadastro de novas contas está temporariamente indisponível."));
  assert.doesNotMatch(html, /<form\b|<input\b/);
});

test("production bundles exclude the synthetic workspace and permission simulators", () => {
  assert.ok(readFileSync(join(build, "BUILD_ID"), "utf8").trim());
  const forbidden = [
    "synthetic-fixtures", "clinica-horizonte", "clinica-nova", "Unidade Exemplo",
    "Simular papel de acesso", "Alternar delegação específica", "Restaurar dados",
    "managerHasHighImpactDelegation", "SET_ROLE", "Modo protótipo",
  ];
  for (const directory of ["static/chunks", "server"]) {
    const root = join(build, directory);
    const files = readdirSync(root, { recursive: true }).filter(file => /\.(js|html|rsc)$/.test(file));
    assert.ok(files.length, directory);
    for (const file of files) {
      const text = readFileSync(join(root, file), "utf8");
      for (const marker of forbidden) assert.ok(!text.includes(marker), `${file} includes ${marker}`);
    }
  }
});

test("static workspace HTML starts at the access check with a working skip target", () => {
  for (const path of ["app", "app/clinics", "app/clinics/new"]) {
    const html = readFileSync(join(build, "server/app", path + ".html"), "utf8");
    assert.match(html, /href="#conteudo-principal"/);
    assert.match(html, /<main[^>]+id="conteudo-principal"[^>]+aria-busy="true"/);
    assert.ok(html.includes("Verificando acesso…"));
    assert.ok(!html.includes("Trocar de clínica"));
  }
});
