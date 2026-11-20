import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { type CasoComEsperado, paraSaida, RECUSA_NAO_IMPLEMENTADO } from "../oraculo/comparar.ts";
import { CalculoForaDoEscopo, calcularTributos, type TabelasCbsIbs } from "../src/index.ts";

const DIR = resolve(import.meta.dirname, "../.oraculo");

// Teste diferencial (ADR 0001): cada caso gerado das tabelas oficiais passa pelo motor em TypeScript e
// pelo JAR oficial; qualquer diferença falha o build mostrando entrada, esperado (JAR) e obtido (motor).
it("o motor dá o mesmo resultado que o JAR oficial em toda a bateria", () => {
  if (!existsSync(resolve(DIR, "casos.json"))) {
    throw new Error("Bateria ausente. Rode antes: pnpm --filter @conferai/motor oraculo");
  }
  const tabelas = JSON.parse(readFileSync(resolve(DIR, "tabelas.json"), "utf8")) as TabelasCbsIbs;
  const casos = JSON.parse(readFileSync(resolve(DIR, "casos.json"), "utf8")) as CasoComEsperado[];
  expect(casos.length).toBeGreaterThan(1000);
  // A bateria precisa conter os regimes; sem isso, "100% igual" não diz nada sobre eles.
  const esperados = casos.map((c) => c.esperado);
  const com = (f: (e: Exclude<(typeof esperados)[number], null | string>) => unknown) =>
    esperados.filter((e) => e !== null && typeof e === "object" && f(e)).length;
  expect(com((e) => e.cbs.dif)).toBeGreaterThan(0);
  expect(com((e) => e.tribRegular)).toBeGreaterThan(0);
  expect(com((e) => e.tribRegular && e.compraGov)).toBeGreaterThan(0);
  expect(com((e) => e.impostoSeletivo)).toBeGreaterThan(0);
  expect(com((e) => e.impostoSeletivo?.pIS && e.impostoSeletivo.adRem)).toBeGreaterThan(0);
  expect(esperados).toContain(RECUSA_NAO_IMPLEMENTADO);

  const divergencias: string[] = [];
  for (const caso of casos) {
    let obtido: unknown;
    try {
      const r = calcularTributos(caso.entrada, tabelas);
      obtido = r && paraSaida(r);
    } catch (e) {
      // Ajuste e monofasia: o JAR recusa como não implementados e o motor recusa igual.
      if (e instanceof CalculoForaDoEscopo) obtido = RECUSA_NAO_IMPLEMENTADO;
      else obtido = `erro: ${e instanceof Error ? e.message : e}`;
    }
    if (JSON.stringify(obtido) !== JSON.stringify(caso.esperado)) {
      divergencias.push(
        `caso ${caso.id}\n  entrada:  ${JSON.stringify(caso.entrada)}\n  esperado: ${JSON.stringify(caso.esperado)}\n  obtido:   ${JSON.stringify(obtido)}`,
      );
    }
  }
  expect(
    divergencias,
    `${divergencias.length} de ${casos.length} casos divergem do JAR:\n${divergencias.slice(0, 10).join("\n")}`,
  ).toEqual([]);
});
