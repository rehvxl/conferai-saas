import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type CasoComResposta, gerarCasosSimples } from "./casos.ts";
import { consultarJarSimples, iniciarJarSimples } from "./jar.ts";
import { extrairTabelasSimples } from "./tabelas.ts";

// ORACULO_SIMPLES_SAIDA aponta outra pasta (com `fonte/` e o banco dela): experimentos com a tabela alterada.
const SAIDA =
  process.env.ORACULO_SIMPLES_SAIDA ?? resolve(import.meta.dirname, "../../.oraculo/simples");
// O banco é o do regime regular (o repositório do Simples não o traz): ver construir-jar.sh.
const DB = resolve(SAIDA, "fonte/calculadora/db/calculadora-pro.db");
const CONCORRENCIA = 16;

const tabelas = extrairTabelasSimples(DB);
const casos = gerarCasosSimples(tabelas);
console.log(
  `Banco oficial ${tabelas.versaoTabelas}: ${casos.length} casos do Simples gerados. Subindo o JAR...`,
);

const parar = await iniciarJarSimples();
try {
  const resultado: CasoComResposta[] = new Array(casos.length);
  let proximo = 0;
  await Promise.all(
    Array.from({ length: CONCORRENCIA }, async () => {
      while (proximo < casos.length) {
        const i = proximo++;
        const caso = casos[i];
        if (caso) resultado[i] = { ...caso, resposta: await consultarJarSimples(caso) };
      }
    }),
  );
  mkdirSync(SAIDA, { recursive: true });
  writeFileSync(resolve(SAIDA, "tabelas.json"), JSON.stringify(tabelas));
  writeFileSync(resolve(SAIDA, "casos.json"), JSON.stringify(resultado));
  console.log(`Oráculo do Simples respondeu ${resultado.length} casos: ${SAIDA}/casos.json`);
} finally {
  parar();
}
