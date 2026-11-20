import { randomUUID } from "node:crypto";
import type {
  ContaDoAdmin,
  EventoDeConcessao,
  PlanoDaConta,
  Problema,
  UsoDoRecurso,
} from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registrarConsumoDeExemplo } from "./harness/consumo-de-exemplo.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";

let agora = new Date("2026-11-20T15:00:00Z");
const empresasPorConta = new Map<string, number>();

let h: Harness;
let dono: ContaDeTeste;
beforeAll(async () => {
  h = await criarHarness(
    {},
    { agora: () => agora, contarEmpresas: async (id) => empresasPorConta.get(id) ?? 0 },
  );
  registrarConsumoDeExemplo(h);
  dono = await h.criarConta(EMAIL_DO_DONO);
});
afterAll(() => h.encerrar());

const post = (conta: ContaDeTeste, caminho: string, corpo?: unknown) =>
  conta.requisitar(caminho, {
    method: "POST",
    ...(corpo !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  });
const plano = async (conta: ContaDeTeste) =>
  (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;
const consumir = (conta: ContaDeTeste, recurso: "classificacao" | "simulacao", quantidade = 1) =>
  post(conta, `/_teste/consumir/${recurso}?quantidade=${quantidade}`);
const consumirVarias = async (
  conta: ContaDeTeste,
  recurso: "classificacao" | "simulacao",
  n: number,
) => {
  for (let i = 0; i < n; i++) expect((await consumir(conta, recurso)).status).toBe(200);
};
const problema = async (r: Response) => (await r.json()) as Problema & Record<string, unknown>;
const conceder = (alvo: ContaDeTeste, corpo: Record<string, unknown> = {}) =>
  post(dono, `/admin/contas/${alvo.id}/plano`, {
    plano: "pro",
    motivo: "Contador convidado",
    ...corpo,
  });
const revogar = (alvo: ContaDeTeste, motivo = "Fim do teste") =>
  post(dono, `/admin/contas/${alvo.id}/plano/revogar`, { motivo });

describe("Plano Gratuito e limites", () => {
  it("toda Conta começa no Gratuito, sem cartão, com os limites e o uso zerado", async () => {
    const conta = await h.criarConta();

    const p = await plano(conta);

    expect(p).toEqual({
      plano: "gratuito",
      origem: "nenhuma",
      concessao: null,
      assinatura: {
        disponivel: true,
        estado: "nenhuma",
        proximaCobranca: null,
        vigenteAte: null,
        prazoDoPagamento: null,
      },
      uso: {
        empresas: { usadas: 0, limite: 1, situacao: "normal" },
        classificacoes: { usadas: 0, limite: 20, situacao: "normal" },
        simulacoes: { usadas: 0, limite: 20, situacao: "normal" },
        renovaEm: "2026-12-01",
      },
    });
  });

  it("exige sessão para ver o Plano", async () => {
    expect((await h.requisitar("/contas/eu/plano")).status).toBe(401);
  });

  it("bloqueia a 21ª Classificação com erro RFC 9457 e mantém a Simulação à parte", async () => {
    const conta = await h.criarConta();
    await consumirVarias(conta, "classificacao", 20);

    const resposta = await consumir(conta, "classificacao");

    expect(resposta.status).toBe(402);
    expect(resposta.headers.get("content-type")).toContain("application/problem+json");
    expect(await problema(resposta)).toMatchObject({
      type: "urn:conferai:problema:limite_do_plano_atingido",
      codigo: "limite_do_plano_atingido",
      status: 402,
      recurso: "classificacao",
      plano: "gratuito",
      limite: 20,
      usadas: 20,
    });
    const p = await plano(conta);
    expect(p.uso.classificacoes).toEqual({ usadas: 20, limite: 20, situacao: "atingido" });
    expect(p.uso.simulacoes.usadas).toBe(0);
    expect((await consumir(conta, "simulacao")).status).toBe(200);
  });

  it("nunca passa do limite com requisições ao mesmo tempo", async () => {
    const conta = await h.criarConta();

    const respostas = await Promise.all(
      Array.from({ length: 30 }, () => consumir(conta, "simulacao")),
    );

    expect(respostas.filter((r) => r.status === 200)).toHaveLength(20);
    expect(respostas.filter((r) => r.status === 402)).toHaveLength(10);
    expect((await plano(conta)).uso.simulacoes.usadas).toBe(20);
  });

  it("avisa ao passar de 80% do limite e de novo ao atingi-lo", async () => {
    const conta = await h.criarConta();
    const situacao = async (n: number) => {
      const r = await consumir(conta, "classificacao", n);
      return ((await r.json()) as UsoDoRecurso).situacao;
    };

    expect(await situacao(15)).toBe("normal");
    expect(await situacao(1)).toBe("proximo");
    expect((await plano(conta)).uso.classificacoes.situacao).toBe("proximo");
    expect(await situacao(4)).toBe("atingido");
  });

  it("recusa de uma vez o consumo que passa do limite, sem registrar nada", async () => {
    const conta = await h.criarConta();
    await consumirVarias(conta, "classificacao", 5);

    expect((await consumir(conta, "classificacao", 16)).status).toBe(402);

    expect((await plano(conta)).uso.classificacoes.usadas).toBe(5);
  });

  it("só confere sem consumir quando o módulo pede apenas para verificar", async () => {
    const conta = await h.criarConta();
    await consumirVarias(conta, "classificacao", 20);

    expect((await post(conta, "/_teste/verificar/classificacao")).status).toBe(402);
    expect((await post(conta, "/_teste/verificar/simulacao")).status).toBe(204);
    expect((await plano(conta)).uso.simulacoes.usadas).toBe(0);
  });

  it("zera o consumo na virada do mês de Brasília, não na do UTC", async () => {
    const conta = await h.criarConta();
    await consumirVarias(conta, "classificacao", 20);

    try {
      // 22h de 30/11 em Brasília: já é dezembro em UTC, mas ainda é novembro para o contador.
      agora = new Date("2026-12-01T01:00:00Z");
      expect((await consumir(conta, "classificacao")).status).toBe(402);
      expect((await plano(conta)).uso.renovaEm).toBe("2026-12-01");

      agora = new Date("2026-12-01T03:00:00Z");
      expect((await plano(conta)).uso.classificacoes.usadas).toBe(0);
      expect((await consumir(conta, "classificacao")).status).toBe(200);
      expect((await plano(conta)).uso.renovaEm).toBe("2027-01-01");
    } finally {
      agora = new Date("2026-11-20T15:00:00Z");
    }
  });

  describe("Empresas atendidas", () => {
    it("o Gratuito comporta 1 Empresa atendida, arquivadas inclusive", async () => {
      const conta = await h.criarConta();
      expect((await post(conta, "/_teste/empresa")).status).toBe(204);

      empresasPorConta.set(conta.id, 1);

      const resposta = await post(conta, "/_teste/empresa");
      expect(resposta.status).toBe(402);
      expect(await problema(resposta)).toMatchObject({
        codigo: "limite_do_plano_atingido",
        recurso: "empresa_atendida",
        limite: 1,
        usadas: 1,
      });
      expect((await plano(conta)).uso.empresas).toEqual({
        usadas: 1,
        limite: 1,
        situacao: "atingido",
      });
    });

    it("quem voltou ao Gratuito com dados acima do limite continua vendo o uso, só criar bloqueia", async () => {
      const conta = await h.criarConta();
      empresasPorConta.set(conta.id, 3);

      const p = await plano(conta);

      expect(p.uso.empresas).toEqual({ usadas: 3, limite: 1, situacao: "atingido" });
      expect((await post(conta, "/_teste/empresa")).status).toBe(402);
    });

    it("o Pro não limita Empresas atendidas", async () => {
      const conta = await h.criarConta();
      empresasPorConta.set(conta.id, 12);
      await conceder(conta);

      expect((await post(conta, "/_teste/empresa")).status).toBe(204);
      expect((await plano(conta)).uso.empresas).toEqual({
        usadas: 12,
        limite: null,
        situacao: "normal",
      });
    });
  });
});

describe("Conta de teste", () => {
  it("o dono concede o Pro com motivo e data de fim, sem Assinatura, e os limites do Pro valem", async () => {
    const conta = await h.criarConta();
    await consumirVarias(conta, "classificacao", 20);
    expect((await consumir(conta, "classificacao")).status).toBe(402);

    const resposta = await conceder(conta, { fimEm: "2026-12-31" });

    expect(resposta.status).toBe(201);
    expect(await resposta.json()).toMatchObject({ id: conta.id, plano: "pro", origem: "teste" });
    const p = await plano(conta);
    expect(p.plano).toBe("pro");
    expect(p.origem).toBe("teste");
    expect(p.concessao).toEqual({
      concedidaEm: "2026-11-20T15:00:00.000Z",
      fimEm: "2026-12-31",
      motivo: "Contador convidado",
    });
    expect(p.uso.classificacoes).toMatchObject({ usadas: 20, limite: 1000, situacao: "normal" });
    expect(p.uso.simulacoes.limite).toBeNull();
    expect((await consumir(conta, "classificacao", 980)).status).toBe(200);
    expect((await consumir(conta, "classificacao")).status).toBe(402);
    expect((await consumir(conta, "simulacao", 500)).status).toBe(200);
  });

  it("o dono revoga e a Conta volta ao Gratuito, com os dados e o consumo preservados", async () => {
    const conta = await h.criarConta();
    await conceder(conta);
    await consumirVarias(conta, "simulacao", 25);

    const resposta = await revogar(conta);

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toMatchObject({
      id: conta.id,
      plano: "gratuito",
      origem: "nenhuma",
    });
    const p = await plano(conta);
    expect(p).toMatchObject({ plano: "gratuito", origem: "nenhuma", concessao: null });
    expect(p.uso.simulacoes).toEqual({ usadas: 25, limite: 20, situacao: "atingido" });
    expect((await consumir(conta, "simulacao")).status).toBe(402);
  });

  it("registra no histórico quem concedeu e revogou, quando e por quê", async () => {
    const conta = await h.criarConta();
    await conceder(conta, { motivo: "Teste com contador convidado", fimEm: "2026-12-10" });
    await revogar(conta, "Encerrado a pedido");

    const { eventos } = (await (await dono.requisitar("/admin/concessoes")).json()) as {
      eventos: EventoDeConcessao[];
    };

    const [revogada, concedida] = eventos.filter((e) => e.contaId === conta.id);
    expect(concedida).toMatchObject({
      acao: "concedida",
      contaEmail: conta.email,
      plano: "pro",
      motivo: "Teste com contador convidado",
      fimEm: "2026-12-10",
      por: EMAIL_DO_DONO,
      em: "2026-11-20T15:00:00.000Z",
    });
    expect(revogada).toMatchObject({
      acao: "revogada",
      motivo: "Encerrado a pedido",
      por: EMAIL_DO_DONO,
    });
  });

  it("a concessão acaba sozinha depois do último dia", async () => {
    const conta = await h.criarConta();
    await conceder(conta, { fimEm: "2026-11-25" });

    try {
      agora = new Date("2026-11-25T23:00:00Z");
      expect((await plano(conta)).plano).toBe("pro");

      agora = new Date("2026-11-26T12:00:00Z");
      expect(await plano(conta)).toMatchObject({ plano: "gratuito", origem: "nenhuma" });
      // Vencida, a Conta pode receber uma nova concessão.
      expect((await conceder(conta)).status).toBe(201);
    } finally {
      agora = new Date("2026-11-20T15:00:00Z");
    }
  });

  it.each([
    { nome: "sem motivo", corpo: { motivo: "  " }, status: 400, codigo: "requisicao_invalida" },
    {
      nome: "com Plano inexistente",
      corpo: { plano: "premium" },
      status: 400,
      codigo: "requisicao_invalida",
    },
    {
      nome: "com fim no passado",
      corpo: { fimEm: "2026-11-19" },
      status: 400,
      codigo: "fim_da_concessao_no_passado",
    },
  ])("recusa a concessão $nome e não muda o Plano", async ({ corpo, status, codigo }) => {
    const conta = await h.criarConta();

    const resposta = await conceder(conta, corpo);

    expect(resposta.status).toBe(status);
    expect((await problema(resposta)).codigo).toBe(codigo);
    expect((await plano(conta)).plano).toBe("gratuito");
  });

  it("recusa conceder duas vezes, revogar quem não é de teste e Conta inexistente", async () => {
    const conta = await h.criarConta();

    expect((await revogar(conta)).status).toBe(409);
    expect((await conceder(conta)).status).toBe(201);
    const repetida = await conceder(conta);
    expect(repetida.status).toBe(409);
    expect((await problema(repetida)).codigo).toBe("conta_ja_tem_plano_concedido");
    const inexistente = await post(dono, "/admin/contas/nao-existe/plano", {
      plano: "pro",
      motivo: "x",
    });
    expect(inexistente.status).toBe(404);
    expect((await problema(inexistente)).codigo).toBe("conta_nao_encontrada");
  });

  it("duas concessões ao mesmo tempo resultam em uma só", async () => {
    const conta = await h.criarConta();

    const respostas = await Promise.all([conceder(conta), conceder(conta), conceder(conta)]);

    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409, 409]);
  });
});

describe("administração", () => {
  it("o dono é reconhecido pela configuração; as outras Contas não", async () => {
    const outra = await h.criarConta();

    const eu = async (c: ContaDeTeste) =>
      ((await (await c.requisitar("/contas/eu")).json()) as { administrador: boolean })
        .administrador;

    expect(await eu(dono)).toBe(true);
    expect(await eu(outra)).toBe(false);
  });

  const rotas = [
    { nome: "listar Contas", metodo: "GET", caminho: "/admin/contas" },
    { nome: "ver o histórico", metodo: "GET", caminho: "/admin/concessoes" },
    {
      nome: "conceder",
      metodo: "POST",
      caminho: "/admin/contas/qualquer/plano",
      corpo: { plano: "pro", motivo: "x" },
    },
    {
      nome: "revogar",
      metodo: "POST",
      caminho: "/admin/contas/qualquer/plano/revogar",
      corpo: { motivo: "x" },
    },
  ];

  it.each(rotas)("quem não é o dono recebe 404 ao $nome", async ({ metodo, caminho, corpo }) => {
    const contador = await h.criarConta();

    const resposta = await contador.requisitar(caminho, {
      method: metodo,
      ...(corpo && {
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      }),
    });

    expect(resposta.status).toBe(404);
    expect((await problema(resposta)).codigo).toBe("rota_nao_encontrada");
  });

  it.each(rotas)("sem sessão recebe 401 ao $nome", async ({ metodo, caminho, corpo }) => {
    const resposta = await h.requisitar(caminho, {
      method: metodo,
      ...(corpo && {
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      }),
    });

    expect(resposta.status).toBe(401);
  });

  it("a Conta comum não consegue conceder Plano a si mesma", async () => {
    const contador = await h.criarConta();

    const resposta = await post(contador, `/admin/contas/${contador.id}/plano`, {
      plano: "pro",
      motivo: "eu",
    });

    expect(resposta.status).toBe(404);
    expect((await plano(contador)).plano).toBe("gratuito");
  });

  describe("lista de Contas", () => {
    const listar = async (query: string) =>
      (await (await dono.requisitar(`/admin/contas?${query}`)).json()) as {
        linhas: ContaDoAdmin[];
        totalItens: number;
        totalPaginas: number;
        pagina: number;
      };
    const marca = randomUUID().slice(0, 8);
    let testadora: ContaDeTeste;
    let comum: ContaDeTeste;
    beforeAll(async () => {
      [testadora, comum] = await Promise.all([
        h.criarConta(`pro-${marca}@exemplo.teste`),
        h.criarConta(`gratis-${marca}@exemplo.teste`),
      ]);
      await conceder(testadora);
    });

    it("busca por e-mail e mostra Plano e origem, sem dado do contador", async () => {
      const { linhas } = await listar(`q=${marca}`);

      expect(linhas.map((l) => l.email).sort()).toEqual([comum.email, testadora.email].sort());
      expect(linhas.find((l) => l.id === testadora.id)).toEqual({
        id: testadora.id,
        email: testadora.email,
        plano: "pro",
        origem: "teste",
        criadaEm: expect.any(String),
      });
      expect(linhas.find((l) => l.id === comum.id)).toMatchObject({
        plano: "gratuito",
        origem: "nenhuma",
      });
    });

    it.each([
      { filtro: "plano=pro", esperado: "testadora" },
      { filtro: "origem=teste", esperado: "testadora" },
      { filtro: "plano=gratuito", esperado: "comum" },
    ])("filtra por $filtro", async ({ filtro, esperado }) => {
      const { linhas } = await listar(`q=${marca}&${filtro}`);

      expect(linhas.map((l) => l.email)).toEqual([
        (esperado === "testadora" ? testadora : comum).email,
      ]);
    });

    it.each(["origem=assinatura", "plano=gratuito&origem=teste"])(
      "não há Conta em %s",
      async (filtro) => {
        expect((await listar(`q=${marca}&${filtro}`)).linhas).toEqual([]);
      },
    );

    it("pagina", async () => {
      const pagina = await listar(`q=${marca}&tamanhoPagina=1&pagina=2`);

      expect(pagina).toMatchObject({ pagina: 2, totalItens: 2, totalPaginas: 2 });
      expect(pagina.linhas).toHaveLength(1);
    });

    it("trata % e _ da busca como texto", async () => {
      expect((await listar("q=%25")).linhas).toEqual([]);
    });
  });
});

describe("isolamento entre Contas", () => {
  it("consumo, Plano e concessão de uma Conta não alteram os de outra", async () => {
    const [a, b] = await Promise.all([h.criarConta(), h.criarConta()]);
    await consumirVarias(a, "classificacao", 20);
    empresasPorConta.set(a.id, 1);
    await conceder(a);

    const [pa, pb] = await Promise.all([plano(a), plano(b)]);

    expect(pa.plano).toBe("pro");
    expect(pb).toMatchObject({ plano: "gratuito", origem: "nenhuma", concessao: null });
    expect(pb.uso.classificacoes.usadas).toBe(0);
    expect(pb.uso.empresas.usadas).toBe(0);
    expect((await post(b, "/_teste/empresa")).status).toBe(204);
  });

  it("revogar a Conta de teste de A não atinge a de B", async () => {
    const [a, b] = await Promise.all([h.criarConta(), h.criarConta()]);
    await conceder(a);
    await conceder(b);

    await revogar(a);

    expect((await plano(a)).plano).toBe("gratuito");
    expect((await plano(b)).plano).toBe("pro");
  });
});
