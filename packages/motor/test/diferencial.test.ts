import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { type CasoComEsperado, paraSaida } from "../oraculo/comparar.ts";
import { calcularCbsIbs, type TabelasCbsIbs } from "../src/index.ts";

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

  const divergencias: string[] = [];
  for (const caso of casos) {
    let obtido: unknown;
    try {
      const r = calcularCbsIbs(caso.entrada, tabelas);
      obtido = r && paraSaida(r);
    } catch (e) {
      obtido = `erro: ${e instanceof Error ? e.message : e}`;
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
