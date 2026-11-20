// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta, volume ou valor reais; nenhum foi
// conferido contra a Receita. Ver `dominio/fixtures.ts`.
import { baseAnualDoItem } from "../projecao";
import {
  type CargaAtual,
  type Cenario,
  estadoDoItem,
  type Item,
  type ItemDoCenario,
  type LinhaDaProjecao,
} from "../tipos";
import { itensDaEmpresa } from "./itens";
import { versaoVigente } from "./versoes";

// ---- Volumes e valores informados --------------------------------------------------------------

// Cada Item do catálogo tem, ou não, um volume mensal e um valor unitário informados. Determinístico
// pelo número do Item: três em cada quatro têm volume.
const numeroDoItem = (i: Item) => Number(i.id.slice(-3));
export const temVolume = (i: Item) => numeroDoItem(i) % 4 !== 3;

export const itemDoCenario = (i: Item): ItemDoCenario => {
  const n = numeroDoItem(i);
  return {
    itemId: i.id,
    descricao: i.descricao,
    estado: estadoDoItem(i),
    cClassTrib: i.classificacao?.codigos.cClassTrib ?? "",
    valorUnitario: `${20 + ((n * 53) % 480)}.${String((n * 7) % 100).padStart(2, "0")}`,
    quantidadeMensal: 40 + ((n * 37) % 260),
  };
};

export const cargaAtualPadrao: CargaAtual = { federal: "9.25", subnacional: "17.00" };

// Itens do catálogo que podem entrar num Cenário: os que têm Classificação, sugerida ou confirmada.
export const itensParaCenario = (empresaId: string) =>
  itensDaEmpresa(empresaId)
    .filter((i) => i.classificacao)
    .map(itemDoCenario);

// ---- Cenários ----------------------------------------------------------------------------------

const doCatalogo = (empresaId: string, numeros: number[]) => {
  const todos = itensParaCenario(empresaId);
  return numeros
    .map((n) => todos.find((i) => i.itemId.endsWith(String(n).padStart(3, "0"))))
    .filter((i): i is ItemDoCenario => !!i);
};

const cenario = (
  id: string,
  empresaId: string,
  nome: string,
  ufDestino: string,
  itens: ItemDoCenario[],
  atualizadoEm: string,
  cargaAtual: CargaAtual | undefined = cargaAtualPadrao,
): Cenario => ({
  id,
  empresaId,
  nome,
  ufDestino,
  itens,
  cargaAtual,
  versao: { id: versaoVigente.id, data: versaoVigente.data },
  atualizadoEm,
});

const mix = [1, 2, 4, 5, 6, 8];
export const cenarios: Cenario[] = [
  cenario(
    "c_0004",
    "e_7k2m9q",
    "Mix atual com Itens ainda sugeridos",
    "SP",
    doCatalogo("e_7k2m9q", [...mix, 41, 45]),
    "2026-11-18",
  ),
  cenario(
    "c_0003",
    "e_7k2m9q",
    "Mix atual, vendas para MG",
    "MG",
    doCatalogo("e_7k2m9q", mix),
    "2026-11-16",
  ),
  cenario(
    "c_0002",
    "e_7k2m9q",
    "Mix atual, vendas em SP",
    "SP",
    doCatalogo("e_7k2m9q", mix),
    "2026-11-16",
  ),
  cenario(
    "c_0001",
    "e_7k2m9q",
    "Sem a linha de embalagens finas",
    "SP",
    doCatalogo("e_7k2m9q", [1, 4, 5, 8]),
    "2026-11-10",
  ),
  cenario("c_0005", "e_7k2m9q", "Cenário em branco", "SP", [], "2026-11-19"),
  cenario(
    "c_0001",
    "e_3x8d4w",
    "Mix atual, vendas em MG",
    "MG",
    doCatalogo("e_3x8d4w", [1, 2, 4, 5]),
    "2026-11-12",
  ),
];

export const cenarioNovo = (empresaId: string, ufDestino: string): Cenario => ({
  ...cenario("novo", empresaId, "", ufDestino, [], "2026-11-19"),
  cargaAtual: undefined,
});

// ---- Carga atual informada em cada Simulação salva ---------------------------------------------

// A Simulação 0001 da Empresa Exemplo 01 não tem carga atual informada: o "antes" não existe.
export const cargaAtualDaSimulacao: Record<string, CargaAtual | undefined> = {
  s_0005: { federal: "9.25", subnacional: "17.00" },
  s_0004: { federal: "9.25", subnacional: "17.00" },
  s_0003: { federal: "9.25", subnacional: "16.50" },
  s_0002: { federal: "9.25", subnacional: "16.50" },
};

// ---- Projeção da Empresa -----------------------------------------------------------------------

// Itens com Classificação e volume entram na projeção; sem Classificação ou sem volume ficam de fora e
// a tela os conta. Item apenas sugerido entra e a tela avisa.
export const linhasDaProjecao = (empresaId: string) => {
  const itens = itensDaEmpresa(empresaId);
  const linhas: LinhaDaProjecao[] = [];
  let semClassificacao = 0;
  let semVolume = 0;
  for (const i of itens) {
    if (!i.classificacao) semClassificacao++;
    else if (!temVolume(i)) semVolume++;
    else {
      const d = itemDoCenario(i);
      linhas.push({ ...d, base: baseAnualDoItem(d) });
    }
  }
  return { linhas, fora: { semClassificacao, semVolume } };
};
