import type { ContagemDeItens, EmpresaAtendida, Item, Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gerarCnpj } from "./harness/cnpj-fake.ts";
import { type ContaDeTeste, criarHarness, EMAIL_DO_DONO, type Harness } from "./harness/harness.ts";
import { verificarIsolamentoEntreContas } from "./harness/isolamento.ts";

let h: Harness;
let dono: ContaDeTeste;
beforeAll(async () => {
  h = await criarHarness();
  dono = await h.criarConta(EMAIL_DO_DONO);
});
afterAll(() => h.encerrar());

const enviar = (conta: ContaDeTeste, metodo: string, caminho: string, corpo?: unknown) =>
  conta.requisitar(caminho, {
    method: metodo,
    ...(corpo !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  });
const problema = async (r: Response) => (await r.json()) as Problema;

let cnpjs = 100;
// Conta Pro (o Gratuito só cadastra uma Empresa atendida) com `n` Empresas atendidas.
const contaComEmpresas = async (n = 1) => {
  const conta = await h.criarConta();
  await enviar(dono, "POST", `/admin/contas/${conta.id}/plano`, { plano: "pro", motivo: "Teste" });
  const empresas: EmpresaAtendida[] = [];
  for (let i = 0; i < n; i++) {
    const r = await enviar(conta, "POST", "/empresas-atendidas", {
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: `Empresa ${i} Ltda`,
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    });
    expect(r.status).toBe(201);
    empresas.push((await r.json()) as EmpresaAtendida);
  }
  return { conta, empresas };
};
const dadosDoItem = (extra: Record<string, unknown> = {}) => ({
  descricao: "Caixa de papelão ondulado",
  tipo: "mercadoria",
  codigo: "48191000",
  unidade: "un",
  ...extra,
});
const criar = async (
  conta: ContaDeTeste,
  empresaId: string,
  extra: Record<string, unknown> = {},
) => {
  const r = await enviar(
    conta,
    "POST",
    `/empresas-atendidas/${empresaId}/itens`,
    dadosDoItem(extra),
  );
  expect(r.status).toBe(201);
  return (await r.json()) as Item;
};
const listar = async (conta: ContaDeTeste, empresaId: string, consulta = "") => {
  const r = await conta.requisitar(`/empresas-atendidas/${empresaId}/itens${consulta}`);
  expect(r.status).toBe(200);
  return (await r.json()) as {
    itens: Item[];
    paginacao: { totalItens: number; totalPaginas: number };
    contagens: ContagemDeItens;
  };
};

describe("cadastro de Item", () => {
  it("cadastra com id opaco, unidade em maiúsculas e o código sem máscara", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const [empresa] = empresas as [EmpresaAtendida];

    const item = await criar(conta, empresa.id, { codigo: "4819.10.00" });

    expect(item).toEqual({
      id: expect.any(String),
      empresaId: empresa.id,
      descricao: "Caixa de papelão ondulado",
      tipo: "mercadoria",
      codigo: "48191000",
      unidade: "UN",
      estado: "sem-classificacao",
      classificacao: null,
      criadoEm: expect.any(String),
    });
    const lido = await conta.requisitar(`/empresas-atendidas/${empresa.id}/itens/${item.id}`);
    expect(await lido.json()).toEqual(item);
  });

  it("aceita Item sem NCM ou NBS", async () => {
    const { conta, empresas } = await contaComEmpresas();

    const semCodigo = await criar(conta, (empresas[0] as EmpresaAtendida).id, {
      codigo: undefined,
    });
    const vazio = await criar(conta, (empresas[0] as EmpresaAtendida).id, { codigo: "" });

    expect(semCodigo.codigo).toBeNull();
    expect(vazio.codigo).toBeNull();
  });

  it("confere o tamanho do código contra o tipo: NCM com 8 dígitos e NBS com 9", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;

    for (const extra of [
      { codigo: "123" },
      { codigo: "1.1101.10.000" },
      { tipo: "servico", codigo: "48191000" },
      { codigo: "4819100a" },
    ]) {
      const r = await enviar(conta, "POST", `/empresas-atendidas/${id}/itens`, dadosDoItem(extra));
      expect(r.status).toBe(400);
      expect((await problema(r)).campos?.[0]?.caminho).toBe("codigo");
    }
    await criar(conta, id, { tipo: "servico", codigo: "1.1101.10.00" });
    expect((await listar(conta, id)).paginacao.totalItens).toBe(1);
  });

  it("recusa descrição vazia", async () => {
    const { conta, empresas } = await contaComEmpresas();

    const r = await enviar(
      conta,
      "POST",
      `/empresas-atendidas/${(empresas[0] as EmpresaAtendida).id}/itens`,
      dadosDoItem({ descricao: "   " }),
    );

    expect(r.status).toBe(400);
  });

  it("não cadastra em Empresa atendida arquivada, mas ainda a lê", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    const item = await criar(conta, id);
    await enviar(conta, "PATCH", `/empresas-atendidas/${id}`, { arquivada: true });

    const novo = await enviar(conta, "POST", `/empresas-atendidas/${id}/itens`, dadosDoItem());
    const edicao = await enviar(conta, "PATCH", `/empresas-atendidas/${id}/itens/${item.id}`, {
      descricao: "Outra",
    });
    const exclusao = await enviar(conta, "DELETE", `/empresas-atendidas/${id}/itens/${item.id}`);

    for (const r of [novo, edicao, exclusao]) {
      expect(r.status).toBe(409);
      expect((await problema(r)).codigo).toBe("empresa_atendida_arquivada");
    }
    expect((await listar(conta, id)).itens).toEqual([item]);
  });
});

describe("edição e exclusão", () => {
  it("edita só o que foi enviado", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    const item = await criar(conta, id);

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${id}/itens/${item.id}`, {
      descricao: "Caixa de papelão 40x30",
      codigo: null,
    });

    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      ...item,
      descricao: "Caixa de papelão 40x30",
      codigo: null,
    });
  });

  it("mudar só o tipo confere o código que já estava gravado", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    const item = await criar(conta, id);

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${id}/itens/${item.id}`, {
      tipo: "servico",
    });

    expect(r.status).toBe(400);
    expect((await listar(conta, id)).itens[0]?.tipo).toBe("mercadoria");
  });

  it("recusa edição vazia", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    const item = await criar(conta, id);

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${id}/itens/${item.id}`, {});

    expect(r.status).toBe(400);
  });

  it("exclui o Item e depois responde 404", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    const item = await criar(conta, id);

    const r = await enviar(conta, "DELETE", `/empresas-atendidas/${id}/itens/${item.id}`);

    expect(r.status).toBe(204);
    expect((await listar(conta, id)).itens).toEqual([]);
    const outra = await enviar(conta, "DELETE", `/empresas-atendidas/${id}/itens/${item.id}`);
    expect(outra.status).toBe(404);
    expect((await problema(outra)).codigo).toBe("item_nao_encontrado");
  });
});

describe("lista, busca e filtros", () => {
  const popular = async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    await criar(conta, id, { descricao: "Filme de polietileno", codigo: "39201000" });
    await criar(conta, id, { descricao: "Fita adesiva transparente", codigo: "39199090" });
    await criar(conta, id, { descricao: "Serviço de consultoria", tipo: "servico", codigo: "" });
    return { conta, id };
  };

  it("lista em ordem de descrição, com a contagem por estado de todos os Itens", async () => {
    const { conta, id } = await popular();

    const lista = await listar(conta, id);

    expect(lista.itens.map((i) => i.descricao)).toEqual([
      "Filme de polietileno",
      "Fita adesiva transparente",
      "Serviço de consultoria",
    ]);
    expect(lista.contagens).toEqual({
      todos: 3,
      semClassificacao: 3,
      sugeridas: 0,
      aRevisar: 0,
      confirmadas: 0,
    });
  });

  it("busca por descrição sem acento nem caixa e por início do código, e a contagem ignora a busca", async () => {
    const { conta, id } = await popular();

    const porDescricao = await listar(conta, id, "?q=SERVICO");
    const porCodigo = await listar(conta, id, "?q=3919");

    expect(porDescricao.itens.map((i) => i.descricao)).toEqual(["Serviço de consultoria"]);
    expect(porCodigo.itens.map((i) => i.descricao)).toEqual(["Fita adesiva transparente"]);
    expect(porDescricao.contagens.todos).toBe(3);
    expect((await listar(conta, id, "?q=%25")).itens).toEqual([]);
  });

  it("filtra pelo estado da Classificação: todos estão sem Classificação por enquanto", async () => {
    const { conta, id } = await popular();

    expect((await listar(conta, id, "?estado=sem-classificacao")).paginacao.totalItens).toBe(3);
    for (const estado of ["sugerida", "a-revisar", "confirmada"]) {
      expect((await listar(conta, id, `?estado=${estado}`)).itens).toEqual([]);
    }
    expect((await conta.requisitar(`/empresas-atendidas/${id}/itens?estado=outro`)).status).toBe(
      400,
    );
  });

  it("ordena por código e pagina", async () => {
    const { conta, id } = await popular();

    const porCodigo = await listar(conta, id, "?ordem=-codigo&tamanhoPagina=2");
    const segunda = await listar(conta, id, "?ordem=-codigo&tamanhoPagina=2&pagina=2");

    expect(porCodigo.itens.map((i) => i.codigo)).toEqual(["39201000", "39199090"]);
    expect(segunda.itens.map((i) => i.codigo)).toEqual([null]);
    expect(porCodigo.paginacao).toMatchObject({ totalItens: 3, totalPaginas: 2 });
  });

  it("separa os Itens por Empresa atendida e conta cada uma", async () => {
    const { conta, empresas } = await contaComEmpresas(3);
    const [a, b, vazia] = empresas as [EmpresaAtendida, EmpresaAtendida, EmpresaAtendida];
    await criar(conta, a.id);
    await criar(conta, a.id);
    await criar(conta, b.id);

    expect((await listar(conta, a.id)).itens).toHaveLength(2);
    expect((await listar(conta, b.id)).itens).toHaveLength(1);
    expect((await listar(conta, vazia.id)).itens).toEqual([]);
    const r = await conta.requisitar("/itens/contagens");
    const { empresas: contagens } = (await r.json()) as {
      empresas: { empresaId: string; contagens: ContagemDeItens }[];
    };
    expect(Object.fromEntries(contagens.map((c) => [c.empresaId, c.contagens.todos]))).toEqual({
      [a.id]: 2,
      [b.id]: 1,
    });
  });
});

describe("isolamento por Conta e por Empresa atendida", () => {
  it("o Item de uma Empresa atendida não é acessível pela outra Empresa da mesma Conta", async () => {
    const { conta, empresas } = await contaComEmpresas(2);
    const [a, b] = empresas as [EmpresaAtendida, EmpresaAtendida];
    const item = await criar(conta, a.id);
    const caminho = `/empresas-atendidas/${b.id}/itens/${item.id}`;

    for (const [metodo, corpo] of [
      ["GET", undefined],
      ["PATCH", { descricao: "Invasão" }],
      ["DELETE", undefined],
    ] as const) {
      expect((await enviar(conta, metodo, caminho, corpo)).status).toBe(404);
    }
    expect((await listar(conta, a.id)).itens).toEqual([item]);
  });

  it("outra Conta não lista, cadastra nem conta Itens da Empresa atendida alheia", async () => {
    const { conta, empresas } = await contaComEmpresas();
    const id = (empresas[0] as EmpresaAtendida).id;
    await criar(conta, id);
    const intrusa = await h.criarConta();

    const lista = await intrusa.requisitar(`/empresas-atendidas/${id}/itens`);
    const novo = await enviar(intrusa, "POST", `/empresas-atendidas/${id}/itens`, dadosDoItem());
    const contagens = await intrusa.requisitar("/itens/contagens");

    expect(lista.status).toBe(404);
    expect(novo.status).toBe(404);
    expect(await contagens.json()).toEqual({ empresas: [] });
    expect((await listar(conta, id)).paginacao.totalItens).toBe(1);
  });

  it("exige sessão", async () => {
    expect((await h.requisitar("/itens/contagens")).status).toBe(401);
    expect((await h.requisitar("/empresas-atendidas/x/itens")).status).toBe(401);
  });
});

verificarIsolamentoEntreContas(() => h, {
  nome: "Item",
  criar: async (dona) => {
    await enviar(dono, "POST", `/admin/contas/${dona.id}/plano`, { plano: "pro", motivo: "Teste" });
    const r = await enviar(dona, "POST", "/empresas-atendidas", {
      cnpj: gerarCnpj(cnpjs++),
      razaoSocial: "Empresa Ltda",
      nomeFantasia: "",
      cnae: "4691-5/00",
      municipio: "Campinas",
      uf: "SP",
      regime: "Lucro Presumido",
    });
    const empresa = (await r.json()) as EmpresaAtendida;
    const item = await criar(dona, empresa.id);
    return `/empresas-atendidas/${empresa.id}/itens/${item.id}`;
  },
  acessos: [
    { metodo: "GET" },
    { metodo: "PATCH", corpo: { descricao: "Invasão" } },
    { metodo: "DELETE" },
  ],
});
