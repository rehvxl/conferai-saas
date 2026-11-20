// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta, chave ou valor reais; nenhum foi
// conferido contra a Receita, e nenhuma chave existe. Ver `dominio/fixtures.ts`. Chaves, limites do Plano
// de API e do lote são números de protótipo: o Plano de API não tem valor nem limites definidos
// (PRODUCT.md, "Indefinido").
import type {
  AtividadeDoSimples,
  CasoDeReferencia,
  ChaveDeApi,
  ConsumoDaApi,
  LoteDeClassificacao,
  ResultadoDaValidacao,
} from "../tipos-onda4";
import { pad } from "./base";
import { baseLegalDe } from "./itens";
import { versaoVigente } from "./versoes";

const V = { id: versaoVigente.id, data: versaoVigente.data };

// ---- C6 Chaves de API --------------------------------------------------------------------------

export const chavesDeApi: ChaveDeApi[] = [
  {
    id: "k_4r8t2",
    nome: "ERP Faturamento, produção",
    ambiente: "producao",
    prefixo: "cf_live_7Hq2",
    criadaEm: "2026-10-20",
    ultimoUso: "2026-11-19",
  },
  {
    id: "k_9m1w6",
    nome: "ERP Faturamento, homologação",
    ambiente: "sandbox",
    prefixo: "cf_test_Qm4x",
    criadaEm: "2026-10-20",
    ultimoUso: "2026-11-18",
  },
  {
    id: "k_2c7y5",
    nome: "Script de conferência",
    ambiente: "sandbox",
    prefixo: "cf_test_Zp8c",
    criadaEm: "2026-09-30",
  },
  {
    id: "k_6f3b9",
    nome: "Integração antiga",
    ambiente: "producao",
    prefixo: "cf_live_Bd3n",
    criadaEm: "2026-08-14",
    ultimoUso: "2026-10-01",
    revogadaEm: "2026-10-02",
  },
];

export const consumoDaApi: ConsumoDaApi = {
  temPlanoDeApi: true,
  requisicoesNoMes: { usadas: 18240, limite: 50000 },
  requisicoesPorMinuto: 60,
  renovaEm: "2026-12-01",
};

// Chave criada na tela: aparece inteira uma única vez (81). Valor inventado, sem validade nenhuma.
export const chaveNovaDeExemplo = "cf_test_EXEMPLO-nao-e-uma-chave-real-0000000000";

// ---- P8 Sandbox --------------------------------------------------------------------------------

export const casosDeReferencia: CasoDeReferencia[] = [
  {
    id: "R-01",
    titulo: "Venda de mercadoria com tributação integral",
    operacao: "Valor R$ 1.000,00, um Item, destino SP, sem Imposto Seletivo",
    esperado: { cClassTrib: "900001", cbs: "90.00", ibs: "180.00", is: "0.00" },
    baseLegal: baseLegalDe(1),
    versao: V,
  },
  {
    id: "R-02",
    titulo: "Venda com redução de 60% da alíquota",
    operacao: "Valor R$ 1.000,00, um Item, destino SP, redução de 60%",
    esperado: { cClassTrib: "900003", cbs: "36.00", ibs: "72.00", is: "0.00" },
    baseLegal: baseLegalDe(3),
    versao: V,
  },
  {
    id: "R-03",
    titulo: "Mercadoria sujeita ao Imposto Seletivo (ad valorem)",
    operacao: "Valor R$ 1.000,00, um Item, destino SP, IS de 10% sobre a base",
    esperado: { cClassTrib: "900007", cbs: "99.00", ibs: "198.00", is: "100.00" },
    baseLegal: baseLegalDe(7),
    versao: V,
  },
  {
    id: "R-04",
    titulo: "Dois Itens na mesma nota, um com redução",
    operacao: "Dois Itens de R$ 500,00, destino MG, o segundo com redução de 60%",
    esperado: { cClassTrib: "900001, 900003", cbs: "63.00", ibs: "126.00", is: "0.00" },
    baseLegal: baseLegalDe(1),
    versao: V,
  },
];

export const xmlDeExemplo = `<IBSCBS>
  <CST>000</CST>
  <cClassTrib>900001</cClassTrib>
  <gIBSCBS>
    <vBC>1000.00</vBC>
    <gIBSUF><pIBSUF>18.0000</pIBSUF><vIBSUF>180.00</vIBSUF></gIBSUF>
    <gCBS><pCBS>9.0000</pCBS><vCBS>90.00</vCBS></gCBS>
  </gIBSCBS>
</IBSCBS>`;

export const validacoes: Record<string, ResultadoDaValidacao> = {
  conforme: {
    estrutura: { ok: true, erros: [] },
    valores: [
      { campo: "vIBSUF", esperado: "180.00", encontrado: "180.00" },
      { campo: "vCBS", esperado: "90.00", encontrado: "90.00" },
    ],
    versao: V,
  },
  divergente: {
    estrutura: { ok: true, erros: [] },
    valores: [
      { campo: "vIBSUF", esperado: "180.00", encontrado: "179.99" },
      { campo: "vCBS", esperado: "90.00", encontrado: "90.00" },
    ],
    versao: V,
  },
  invalido: {
    estrutura: {
      ok: false,
      erros: [
        { linha: 4, mensagem: "O elemento vBC não pode ficar vazio." },
        { linha: 9, mensagem: "O elemento gCBS não foi fechado." },
      ],
    },
    valores: [],
    versao: V,
  },
};

// ---- L1 Lote de Classificação ------------------------------------------------------------------

const lote = (
  id: string,
  situacao: LoteDeClassificacao["situacao"],
  feitos: number,
  c: [sug: number, rev: number, regra: number, ia: number],
  falhas: LoteDeClassificacao["falhas"] = [],
): LoteDeClassificacao => ({
  id,
  empresaId: "e_7k2m9q",
  arquivo: "catalogo-2026.xlsx",
  situacao,
  iniciadoEm: "2026-11-19",
  versao: V,
  total: 1240,
  feitos,
  sugeridos: c[0],
  aRevisar: c[1],
  porRegra: c[2],
  porIa: c[3],
  falhas,
  consumo: feitos,
});

const motivosDeFalha = [
  "Descrição vazia na planilha",
  "A IA não respondeu a tempo",
  "Descrição curta demais para classificar",
  "A IA não respondeu a tempo",
];

export const lotes: LoteDeClassificacao[] = [
  lote("l_5m2q8", "concluido", 1240, [1240, 187, 402, 838]),
  lote(
    "l_2h7r3",
    "com-falhas",
    1226,
    [1226, 183, 398, 828],
    motivosDeFalha.flatMap((motivo, i) =>
      Array.from({ length: i === 0 ? 4 : i === 1 ? 6 : i === 2 ? 3 : 1 }, (_, j) => ({
        linha: 40 + i * 211 + j * 17,
        descricao: `Item de exemplo ${pad(i * 10 + j + 1, 3)}`,
        motivo,
      })),
    ),
  ),
  lote("l_8c4n6", "em-andamento", 612, [612, 91, 197, 415]),
  lote("l_9d1k5", "interrompido-pelo-limite", 188, [188, 27, 61, 127]),
];

// ---- T7 Simples Nacional -----------------------------------------------------------------------

const atividade = (
  n: number,
  texto: string,
  anexo: string,
  desde: string,
  exemplo: [string, string],
): AtividadeDoSimples => {
  const b = baseLegalDe(n + 10);
  return {
    cnae: `9901-0/${pad(n, 2)}`,
    atividade: texto,
    anexo,
    cClassTrib: pad(900000 + n + 10, 6),
    baseLegal: {
      norma: b.norma,
      dispositivo: b.dispositivo,
      href: b.href,
    },
    vigenteDesde: desde,
    exemplo: { cbs: exemplo[0], ibs: exemplo[1] },
  };
};

export const atividadesDoSimples: AtividadeDoSimples[] = [
  atividade(1, "Comércio varejista de mercadoria de exemplo", "Anexo I", "2026-08-04", [
    "90.00",
    "180.00",
  ]),
  atividade(2, "Indústria de mercadoria de exemplo", "Anexo II", "2026-08-04", ["90.00", "180.00"]),
  atividade(3, "Serviço de manutenção de exemplo", "Anexo III", "2026-08-04", ["90.00", "180.00"]),
  atividade(4, "Serviço de consultoria de exemplo", "Anexo IV", "2026-09-02", ["36.00", "72.00"]),
  atividade(5, "Serviço profissional regulamentado de exemplo", "Anexo V", "2026-09-02", [
    "36.00",
    "72.00",
  ]),
  atividade(6, "Comércio atacadista de mercadoria de exemplo", "Anexo I", "2026-08-04", [
    "90.00",
    "180.00",
  ]),
  atividade(7, "Transporte municipal de exemplo", "Anexo III", "2026-11-03", ["90.00", "180.00"]),
  atividade(8, "Serviço de limpeza de exemplo", "Anexo IV", "2026-08-04", ["90.00", "180.00"]),
];
