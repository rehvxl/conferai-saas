import type { EmpresaAtendida, PlanoDaConta, Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dadosPublicos, gerarCnpj } from "./harness/cnpj-fake.ts";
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
const formatado = (c: string) =>
  `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
const dados = (extra: Record<string, unknown> = {}) => ({
  razaoSocial: "Comércio de Embalagens Exemplo Ltda",
  nomeFantasia: "Embalagens Exemplo",
  cnae: "1721-4/00",
  municipio: "Campinas",
  uf: "SP",
  regime: "Lucro Presumido",
  ...extra,
});
const cadastrar = (conta: ContaDeTeste, cnpj: string, extra: Record<string, unknown> = {}) =>
  enviar(conta, "POST", "/empresas-atendidas", { cnpj, ...dados(extra) });
const criar = async (conta: ContaDeTeste, cnpj: string, extra: Record<string, unknown> = {}) => {
  const r = await cadastrar(conta, cnpj, extra);
  expect(r.status).toBe(201);
  return (await r.json()) as EmpresaAtendida;
};
const problema = async (r: Response) => (await r.json()) as Problema & Record<string, unknown>;
const listar = async (conta: ContaDeTeste, consulta = "") => {
  const r = await conta.requisitar(`/empresas-atendidas${consulta}`);
  expect(r.status).toBe(200);
  return (await r.json()) as {
    empresas: EmpresaAtendida[];
    paginacao: { totalItens: number; totalPaginas: number };
  };
};
const plano = async (conta: ContaDeTeste) =>
  (await (await conta.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;
const tornarPro = (alvo: ContaDeTeste) =>
  enviar(dono, "POST", `/admin/contas/${alvo.id}/plano`, { plano: "pro", motivo: "Teste" });

describe("consulta dos dados públicos do CNPJ", () => {
  it("devolve os dados da fonte, com o regime em aberto fora do Simples", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(1);
    h.cnpj.registrar(cnpj, dadosPublicos({ nomeFantasia: "Fantasia" }));

    const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", {
      cnpj: formatado(cnpj),
    });

    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(dadosPublicos({ nomeFantasia: "Fantasia" }));
  });

  it("avisa o CNPJ baixado sem recusar a consulta", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(2);
    h.cnpj.registrar(cnpj, dadosPublicos({ situacaoCadastral: "baixada" }));

    const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", { cnpj });

    expect(r.status).toBe(200);
    expect(((await r.json()) as { situacaoCadastral: string }).situacaoCadastral).toBe("baixada");
  });

  it("recusa CNPJ com dígito verificador errado, numérico ou alfanumérico", async () => {
    const conta = await h.criarConta();
    const valido = gerarCnpj(3);
    const errado = valido.slice(0, 13) + (valido.endsWith("0") ? "1" : "0");
    for (const cnpj of [errado, "12.ABC.345/01DE-36", "123"]) {
      const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", { cnpj });
      expect(r.status).toBe(400);
      expect((await problema(r)).codigo).toBe("requisicao_invalida");
    }
  });

  it("aceita o CNPJ alfanumérico válido", async () => {
    const conta = await h.criarConta();

    const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", {
      cnpj: "12.ABC.345/01DE-35",
    });

    expect(r.status).toBe(200);
  });

  it("responde 404 quando a fonte não conhece o CNPJ", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(4);
    h.cnpj.registrar(cnpj, null);

    const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", { cnpj });

    expect(r.status).toBe(404);
    expect((await problema(r)).codigo).toBe("cnpj_nao_encontrado");
  });

  it("responde 503 quando a fonte está indisponível", async () => {
    const conta = await h.criarConta();
    h.cnpj.indisponivel(true);
    try {
      const r = await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", {
        cnpj: gerarCnpj(5),
      });
      expect(r.status).toBe(503);
      expect((await problema(r)).codigo).toBe("fonte_de_cnpj_indisponivel");
    } finally {
      h.cnpj.indisponivel(false);
    }
  });

  it("exige sessão", async () => {
    const r = await h.requisitar("/empresas-atendidas/consulta-cnpj", {
      ...h.json({ cnpj: gerarCnpj(6) }),
    });
    expect(r.status).toBe(401);
  });
});

describe("cadastro da Empresa atendida", () => {
  it("cadastra com os dados conferidos, guarda o CNPJ sem máscara e dá um id opaco", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(10);

    const empresa = await criar(conta, formatado(cnpj), {
      nomeFantasia: "Nome corrigido",
      uf: "sp",
    });

    expect(empresa).toMatchObject({
      cnpj,
      razaoSocial: "Comércio de Embalagens Exemplo Ltda",
      nomeFantasia: "Nome corrigido",
      uf: "SP",
      regime: "Lucro Presumido",
      situacaoCadastral: "ativa",
      arquivada: false,
    });
    expect(empresa.id).not.toContain(cnpj);
    const lida = await conta.requisitar(`/empresas-atendidas/${empresa.id}`);
    expect(((await lida.json()) as EmpresaAtendida).id).toBe(empresa.id);
  });

  it("recusa CNPJ inválido", async () => {
    const conta = await h.criarConta();

    const r = await cadastrar(conta, "11.222.333/0001-80");

    expect(r.status).toBe(400);
    expect(await listar(conta)).toMatchObject({ empresas: [] });
  });

  it("recusa CNPJ baixado, mesmo que o corpo não diga nada sobre a situação", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(11);
    h.cnpj.registrar(cnpj, dadosPublicos({ situacaoCadastral: "baixada" }));

    const r = await cadastrar(conta, cnpj);

    expect(r.status).toBe(422);
    expect((await problema(r)).codigo).toBe("cnpj_baixado");
    expect((await listar(conta)).empresas).toEqual([]);
  });

  it("cadastra CNPJ inapto com a situação registrada", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(12);
    h.cnpj.registrar(cnpj, dadosPublicos({ situacaoCadastral: "inapta" }));

    const empresa = await criar(conta, cnpj);

    expect(empresa.situacaoCadastral).toBe("inapta");
  });

  it("não cadastra com a fonte indisponível e o limite continua livre", async () => {
    const conta = await h.criarConta();
    h.cnpj.indisponivel(true);
    try {
      const r = await cadastrar(conta, gerarCnpj(13));
      expect(r.status).toBe(503);
    } finally {
      h.cnpj.indisponivel(false);
    }

    expect((await plano(conta)).uso.empresas.usadas).toBe(0);
    await criar(conta, gerarCnpj(13));
  });

  it("recusa o mesmo CNPJ duas vezes na Conta, mas outra Conta pode cadastrá-lo", async () => {
    const [a, b] = await Promise.all([h.criarConta(), h.criarConta()]);
    const cnpj = gerarCnpj(14);
    await criar(a, cnpj);

    const repetida = await cadastrar(a, formatado(cnpj));

    expect(repetida.status).toBe(409);
    expect((await problema(repetida)).codigo).toBe("empresa_atendida_ja_cadastrada");
    await criar(b, cnpj);
  });

  it("respeita o limite do Plano Gratuito e mostra o uso", async () => {
    const conta = await h.criarConta();
    await criar(conta, gerarCnpj(20));

    const r = await cadastrar(conta, gerarCnpj(21));

    expect(r.status).toBe(402);
    expect(await problema(r)).toMatchObject({
      codigo: "limite_do_plano_atingido",
      recurso: "empresa_atendida",
      plano: "gratuito",
      limite: 1,
      usadas: 1,
    });
    expect((await plano(conta)).uso.empresas).toEqual({
      usadas: 1,
      limite: 1,
      situacao: "atingido",
    });
  });

  it("conta as arquivadas no limite do Gratuito (Q12)", async () => {
    const conta = await h.criarConta();
    const empresa = await criar(conta, gerarCnpj(22));
    await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}`, { arquivada: true });

    expect((await plano(conta)).uso.empresas.usadas).toBe(1);
    const r = await cadastrar(conta, gerarCnpj(23));

    expect(r.status).toBe(402);
  });

  it("dois cadastros ao mesmo tempo não passam do limite", async () => {
    const conta = await h.criarConta();

    const respostas = await Promise.all([
      cadastrar(conta, gerarCnpj(24)),
      cadastrar(conta, gerarCnpj(25)),
      cadastrar(conta, gerarCnpj(26)),
    ]);

    expect(respostas.map((r) => r.status).sort()).toEqual([201, 402, 402]);
  });

  it("não limita a Conta Pro", async () => {
    const conta = await h.criarConta();
    expect((await tornarPro(conta)).status).toBe(201);

    for (let i = 30; i < 33; i++) await criar(conta, gerarCnpj(i));

    expect((await plano(conta)).uso.empresas).toEqual({
      usadas: 3,
      limite: null,
      situacao: "normal",
    });
  });

  it("não registra o CNPJ nos logs", async () => {
    const conta = await h.criarConta();
    const cnpj = gerarCnpj(40);
    await criar(conta, formatado(cnpj));
    await enviar(conta, "POST", "/empresas-atendidas/consulta-cnpj", { cnpj });
    await listar(conta, `?q=${cnpj.slice(0, 8)}`);

    const texto = JSON.stringify(h.logs());

    expect(texto).not.toContain(cnpj);
    expect(texto).not.toContain(formatado(cnpj));
    expect(texto).not.toContain(cnpj.slice(0, 8));
  });
});

describe("listar, buscar e filtrar", () => {
  let conta: ContaDeTeste;
  const [c1, c2, c3, c4] = [50, 51, 52, 53].map(gerarCnpj) as [string, string, string, string];
  beforeAll(async () => {
    conta = await h.criarConta();
    await tornarPro(conta);
    await criar(conta, c1, { razaoSocial: "Zênite Serviços Técnicos", nomeFantasia: "" });
    await criar(conta, c2, {
      razaoSocial: "Alfa Distribuidora",
      nomeFantasia: "Alfa Atacado",
      regime: "Lucro Real",
    });
    await criar(conta, c3, { razaoSocial: "Beta Indústria", regime: "Simples Nacional" });
    const quarta = await criar(conta, c4, { razaoSocial: "Gama Comércio" });
    await enviar(conta, "PATCH", `/empresas-atendidas/${quarta.id}`, { arquivada: true });
  });

  const razoes = async (consulta: string) =>
    (await listar(conta, consulta)).empresas.map((e) => e.razaoSocial);

  it("mostra só as ativas, por razão social, e as arquivadas pelo filtro", async () => {
    expect(await razoes("")).toEqual([
      "Alfa Distribuidora",
      "Beta Indústria",
      "Zênite Serviços Técnicos",
    ]);
    expect(await razoes("?situacao=arquivadas")).toEqual(["Gama Comércio"]);
    expect(await razoes("?situacao=todas")).toHaveLength(4);
  });

  it("busca por razão social ou nome fantasia sem acento e sem diferenciar maiúsculas", async () => {
    expect(await razoes("?q=zenite")).toEqual(["Zênite Serviços Técnicos"]);
    expect(await razoes("?q=ATACADO")).toEqual(["Alfa Distribuidora"]);
    expect(await razoes("?q=industria")).toEqual(["Beta Indústria"]);
  });

  it("busca por parte do CNPJ, com ou sem pontuação", async () => {
    expect(await razoes(`?q=${encodeURIComponent(formatado(c2).slice(0, 10))}`)).toContain(
      "Alfa Distribuidora",
    );
    expect(await razoes(`?q=${c3}`)).toEqual(["Beta Indústria"]);
  });

  it("filtra por regime e ordena", async () => {
    expect(await razoes("?regime=Lucro Real")).toEqual(["Alfa Distribuidora"]);
    expect(await razoes("?ordem=regime")).toEqual([
      "Zênite Serviços Técnicos",
      "Alfa Distribuidora",
      "Beta Indústria",
    ]);
  });

  it("pagina e informa o total", async () => {
    const pagina = await listar(conta, "?tamanhoPagina=2&pagina=2");

    expect(pagina.empresas.map((e) => e.razaoSocial)).toEqual(["Zênite Serviços Técnicos"]);
    expect(pagina.paginacao).toMatchObject({ totalItens: 3, totalPaginas: 2 });
  });

  it("não mostra Empresa atendida de outra Conta", async () => {
    const outra = await h.criarConta();
    expect((await listar(outra)).empresas).toEqual([]);
    expect((await listar(outra, "?q=Alfa")).empresas).toEqual([]);
  });
});

describe("editar, arquivar e desarquivar", () => {
  it("edita os dados preenchidos, menos o CNPJ", async () => {
    const conta = await h.criarConta();
    const empresa = await criar(conta, gerarCnpj(60));

    const r = await enviar(conta, "PATCH", `/empresas-atendidas/${empresa.id}`, {
      razaoSocial: "Nova Razão Social Ltda",
      regime: "Lucro Real",
      cnpj: gerarCnpj(61),
    });

    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({
      cnpj: empresa.cnpj,
      razaoSocial: "Nova Razão Social Ltda",
      regime: "Lucro Real",
      nomeFantasia: empresa.nomeFantasia,
    });
    expect((await listar(conta, "?q=nova razao")).empresas).toHaveLength(1);
  });

  it("recusa edição vazia ou com dado inválido", async () => {
    const conta = await h.criarConta();
    const empresa = await criar(conta, gerarCnpj(62));
    const caminho = `/empresas-atendidas/${empresa.id}`;

    expect((await enviar(conta, "PATCH", caminho, {})).status).toBe(400);
    expect((await enviar(conta, "PATCH", caminho, { uf: "SÃO" })).status).toBe(400);
    expect((await enviar(conta, "PATCH", caminho, { razaoSocial: "" })).status).toBe(400);
  });

  it("arquiva sem perder o histórico, bloqueia a edição e desarquiva", async () => {
    const conta = await h.criarConta();
    const empresa = await criar(conta, gerarCnpj(63));
    const caminho = `/empresas-atendidas/${empresa.id}`;

    const arquivada = await enviar(conta, "PATCH", caminho, { arquivada: true });
    expect(((await arquivada.json()) as EmpresaAtendida).arquivada).toBe(true);
    expect((await listar(conta)).empresas).toEqual([]);
    expect((await listar(conta, "?situacao=arquivadas")).empresas).toHaveLength(1);
    expect((await conta.requisitar(caminho)).status).toBe(200);

    const edicao = await enviar(conta, "PATCH", caminho, { razaoSocial: "Outra" });
    expect(edicao.status).toBe(409);
    expect((await problema(edicao)).codigo).toBe("empresa_atendida_arquivada");

    const desarquivada = await enviar(conta, "PATCH", caminho, { arquivada: false });
    expect(((await desarquivada.json()) as EmpresaAtendida).arquivada).toBe(false);
    expect((await listar(conta)).empresas).toHaveLength(1);
    expect((await enviar(conta, "PATCH", caminho, { razaoSocial: "Outra" })).status).toBe(200);
  });

  it("desarquiva e edita no mesmo pedido", async () => {
    const conta = await h.criarConta();
    const empresa = await criar(conta, gerarCnpj(64));
    const caminho = `/empresas-atendidas/${empresa.id}`;
    await enviar(conta, "PATCH", caminho, { arquivada: true });

    const r = await enviar(conta, "PATCH", caminho, { arquivada: false, municipio: "Santos" });

    expect(await r.json()).toMatchObject({ arquivada: false, municipio: "Santos" });
  });
});

verificarIsolamentoEntreContas(() => h, {
  nome: "Empresa atendida",
  criar: async (dona) => {
    const empresa = await criar(dona, gerarCnpj(70));
    return `/empresas-atendidas/${empresa.id}`;
  },
  acessos: [
    { metodo: "GET" },
    { metodo: "PATCH", corpo: { razaoSocial: "Invasão" } },
    { metodo: "PATCH", corpo: { arquivada: true } },
  ],
});
