import { describe, expect, it } from "vitest";
import type { ContaDeTeste, Harness } from "./harness.ts";

export type AcessoAoRecurso = { metodo: string; corpo?: unknown };

// TESTE PADRÃO DE ISOLAMENTO ENTRE CONTAS (CODING_STANDARDS.md, "Isolamento entre Contas").
// Todo endpoint que lê ou muda recurso de uma Conta registra aqui um caso: a Conta B tenta cada acesso ao
// recurso da Conta A e recebe 404 (nunca 403: não revelamos que o recurso existe). Os controles garantem
// que o 404 não é só uma rota quebrada: a dona acessa normalmente e quem não tem sessão recebe 401.
//
//   verificarIsolamentoEntreContas(() => harness, {
//     nome: "notas",
//     criar: async (dona) => (await (await dona.requisitar("/notas", {...})).json()).id → "/notas/<id>",
//     acessos: [{ metodo: "GET" }, { metodo: "PUT", corpo: {...} }, { metodo: "DELETE" }],
//   });
export const verificarIsolamentoEntreContas = (
  obterHarness: () => Harness,
  recurso: {
    nome: string;
    // Cria o recurso na Conta `dona` e devolve o caminho dele.
    criar: (dona: ContaDeTeste) => Promise<string>;
    acessos: AcessoAoRecurso[];
  },
) => {
  describe(`isolamento entre Contas: ${recurso.nome}`, () => {
    const preparar = async () => {
      const harness = obterHarness();
      const [dona, intrusa] = await Promise.all([harness.criarConta(), harness.criarConta()]);
      return { harness, dona, intrusa, caminho: await recurso.criar(dona) };
    };
    const acessar = (conta: ContaDeTeste | null, caminho: string, a: AcessoAoRecurso) => {
      const init: RequestInit = {
        method: a.metodo,
        ...(a.corpo !== undefined && {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(a.corpo),
        }),
      };
      return conta ? conta.requisitar(caminho, init) : obterHarness().requisitar(caminho, init);
    };

    it.each(recurso.acessos)("devolve 404 à outra Conta em $metodo", async (acesso) => {
      const { dona, intrusa, caminho } = await preparar();

      const resposta = await acessar(intrusa, caminho, acesso);

      expect(resposta.status).toBe(404);
      // A dona continua vendo o recurso: o acesso da intrusa não o alterou nem apagou.
      expect((await acessar(dona, caminho, { metodo: "GET" })).status).toBe(200);
    });

    it.each(recurso.acessos)("a dona acessa o próprio recurso em $metodo", async (acesso) => {
      const { dona, caminho } = await preparar();

      const resposta = await acessar(dona, caminho, acesso);

      expect(resposta.status).toBeLessThan(300);
    });

    it.each(recurso.acessos)("exige sessão em $metodo", async (acesso) => {
      const { caminho } = await preparar();

      expect((await acessar(null, caminho, acesso)).status).toBe(401);
    });
  });
};
