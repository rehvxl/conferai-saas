import type { RecursoMedido } from "@conferai/contratos";
import { exigirConta } from "../../src/contas/index.ts";
import type { Harness } from "./harness.ts";

// Rotas só de teste que fazem o que os módulos de Empresas atendidas, Classificação e Simulação farão:
// pedir ao módulo `planos` a vaga ou o consumo antes de criar o recurso.
export const registrarConsumoDeExemplo = ({ app }: Harness) => {
  app.use("/_teste/*", exigirConta);
  app.post("/_teste/empresa", async (c) => {
    await c.get("planos").exigirVagaParaEmpresa(c.get("contaId"));
    return c.body(null, 204);
  });
  app.post("/_teste/consumir/:recurso", async (c) => {
    const quantidade = Number(c.req.query("quantidade") ?? 1);
    const uso = await c
      .get("planos")
      .registrarConsumo(c.get("contaId"), c.req.param("recurso") as RecursoMedido, quantidade);
    return c.json(uso);
  });
  app.post("/_teste/verificar/:recurso", async (c) => {
    await c.get("planos").verificar(c.get("contaId"), c.req.param("recurso") as RecursoMedido);
    return c.body(null, 204);
  });
};
