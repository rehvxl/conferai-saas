import { afterAll, beforeAll } from "vitest";
import { criarHarness, type Harness } from "./harness/harness.ts";
import { verificarIsolamentoEntreContas } from "./harness/isolamento.ts";
import { registrarNotasDeExemplo } from "./harness/recurso-de-exemplo.ts";

let harness: Harness;

beforeAll(async () => {
  harness = await criarHarness();
  await registrarNotasDeExemplo(harness);
});
afterAll(() => harness.encerrar());

verificarIsolamentoEntreContas(() => harness, {
  nome: "nota de exemplo",
  criar: async (dona) => {
    const resposta = await dona.requisitar("/_teste/notas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texto: "segredo da Conta" }),
    });
    return `/_teste/notas/${((await resposta.json()) as { id: string }).id}`;
  },
  acessos: [
    { metodo: "GET" },
    { metodo: "PUT", corpo: { texto: "invasão" } },
    { metodo: "DELETE" },
  ],
});
