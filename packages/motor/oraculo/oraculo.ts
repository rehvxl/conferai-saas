import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gerarCasos } from "./casos.ts";
import type { CasoComEsperado } from "./comparar.ts";
import { consultarJar, iniciarJar } from "./jar.ts";
import { extrairModelos } from "./memoria.ts";
import { extrairNomenclaturas, extrairTabelas } from "./tabelas.ts";

const SAIDA = resolve(import.meta.dirname, "../.oraculo");
const DB = resolve(SAIDA, "rtc/calculadora/db/calculadora-pro.db");
const CONCORRENCIA = 16;

const tabelas = extrairTabelas(DB);
const casos = gerarCasos(tabelas, extrairNomenclaturas(DB));
console.log(
  `Banco oficial ${tabelas.versaoBanco}: ${casos.length} casos gerados. Subindo o JAR...`,
);

const parar = await iniciarJar();
try {
  const resultado: CasoComEsperado[] = new Array(casos.length);
  let proximo = 0;
  await Promise.all(
    Array.from({ length: CONCORRENCIA }, async () => {
      while (proximo < casos.length) {
        const i = proximo++;
        const caso = casos[i];
        if (caso) {
          const resposta = await consultarJar(caso, i + 1);
          resultado[i] = {
            ...caso,
            esperado: resposta.esperado,
            memoria: resposta.memoria ?? undefined,
          };
        }
      }
    }),
  );
  mkdirSync(SAIDA, { recursive: true });
  writeFileSync(resolve(SAIDA, "tabelas.json"), JSON.stringify(tabelas));
  writeFileSync(resolve(SAIDA, "memoria-modelos.json"), JSON.stringify(extrairModelos(DB)));
  writeFileSync(resolve(SAIDA, "casos.json"), JSON.stringify(resultado));
  console.log(`Oráculo respondeu ${resultado.length} casos: ${SAIDA}/casos.json`);
} finally {
  parar();
}
