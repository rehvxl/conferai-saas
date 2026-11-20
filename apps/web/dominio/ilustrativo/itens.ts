// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.

import type { ImportacaoDeItens, Item } from "../tipos";
import { CONTA_ATIVA, pad } from "./base";
import { sementes } from "./empresas";
import { T42, versaoVigente } from "./versoes";

// ---- Itens e Classificação ---------------------------------------------------------------------

const mercadorias = [
  "Caixa de papelão ondulado 40x30",
  "Filme de polietileno 50 cm",
  "Fita adesiva transparente 48 mm",
  "Saco plástico para embalagem",
  "Etiqueta térmica adesiva",
  "Pallet de madeira padrão",
  "Papel kraft em bobina",
  "Pote de plástico com tampa 500 ml",
  "Bandeja de isopor 20x30",
  "Cinta de arqueação em PP",
  "Embalagem a vácuo 20x30",
  "Tubo de papelão para bobina",
];
const servicos = [
  "Serviço de manutenção predial",
  "Serviço de transporte municipal de cargas",
  "Serviço de consultoria em logística",
];

export const baseLegalDe = (n: number) => ({
  norma: "LC 214/2025",
  dispositivo: `art. ${pad(n % 40, 3)} (exemplo)`,
  href: `/tabelas/cclasstrib/${pad(900000 + (n % 40), 6)}`,
  trecho:
    "Texto ilustrativo do dispositivo, no lugar do trecho que o motor cita da norma, da tabela ou do regulamento.",
});

export type Contagens = [sem: number, sug: number, rev: number, conf: number, afetados: number];

export const gerarItens = (
  empresaId: string,
  [sem, sug, rev, conf, afetados]: Contagens,
): Item[] => {
  const itens: Item[] = [];
  const total = sem + sug + conf;
  for (let n = 1; n <= total; n++) {
    const servico = n % 9 === 0;
    const descricao = servico
      ? (servicos[n % servicos.length] as string)
      : (mercadorias[n % mercadorias.length] as string);
    const codigo = servico ? `9.9901.00.${pad(n % 100, 2)}` : `9901.00.${pad(n % 100, 2)}`;
    const base: Item = {
      id: `i_${empresaId.slice(2, 5)}${pad(n, 3)}`,
      empresaId,
      descricao: `${descricao}, ${pad(n, 4)}`,
      tipo: servico ? "servico" : "mercadoria",
      codigoInformado: n % 7 === 0 ? undefined : codigo,
      unidade: servico ? "HR" : (["UN", "CX", "KG", "RL"][n % 4] ?? "UN"),
      historico: [],
    };
    // Ordem: confirmadas, depois sugeridas (com a marca "a revisar" nas primeiras), depois as sem Classificação.
    const posicao = n - 1;
    const classificar = (estado: "sugerida" | "confirmada") => {
      const origem = n % 3 === 0 ? ("regra" as const) : ("ia" as const);
      const codigos = { ncmNbs: codigo, cst: "000", cClassTrib: pad(900000 + (n % 40), 6) };
      base.classificacao = {
        estado,
        origem,
        codigos,
        versao: T42,
        baseLegal: baseLegalDe(n),
        justificativa:
          origem === "ia"
            ? "A descrição e o código informado apontam para este enquadramento. A tabela da Versão citada não lista exceção para o NCM."
            : undefined,
        confianca: origem === "ia" ? (["alta", "média", "média"] as const)[n % 3] : undefined,
        ...(estado === "confirmada"
          ? { confirmadaPor: CONTA_ATIVA, confirmadaEm: `2026-10-${pad(1 + (n % 27), 2)}` }
          : {}),
      };
      base.historico.push({
        em: `2026-10-${pad(1 + (n % 27), 2)}`,
        conta: origem === "regra" ? "Regra da tabela" : "IA",
        acao: origem === "regra" ? "sugerida por regra" : "sugerida por IA",
        versaoId: T42.id,
      });
      if (estado === "confirmada") {
        base.historico.push({
          em: `2026-10-${pad(2 + (n % 27), 2)}`,
          conta: CONTA_ATIVA,
          acao: "confirmada",
          versaoId: T42.id,
        });
      }
    };
    if (posicao < conf) {
      classificar("confirmada");
      if (posicao < afetados) base.afetadoPorVersaoId = versaoVigente.id;
      if (posicao === afetados) {
        base.historico.push({
          em: "2026-10-20",
          conta: CONTA_ATIVA,
          acao: "revisão registrada, Classificação mantida confirmada",
          versaoId: T42.id,
        });
      }
    } else if (posicao < conf + sug) {
      classificar("sugerida");
      if (posicao - conf < rev && base.classificacao) {
        base.classificacao.aRevisar = {
          motivo:
            (posicao - conf) % 2 === 0
              ? "A validação não achou este cClassTrib para o NCM informado na Versão das tabelas."
              : "A confiança da sugestão é baixa.",
        };
        base.classificacao.confianca = "baixa";
      }
    }
    itens.push(base);
  }
  return itens;
};

const itensPorEmpresa = new Map<string, Item[]>(
  sementes.map(([id, , , , , , , contagens]) => [id, gerarItens(id, contagens)]),
);
export const itensDaEmpresa = (empresaId: string) => itensPorEmpresa.get(empresaId) ?? [];

export const importacoes: ImportacaoDeItens[] = [
  {
    id: "imp_4k7m2",
    empresaId: "e_7k2m9q",
    arquivo: "itens-exemplo.xlsx",
    lidas: 120,
    aceitas: 112,
    aceitasSemClassificacao: 112,
    rejeitadas: [
      { linha: 7, motivo: "A descrição está vazia.", conteudo: ";9901.00.07;UN" },
      {
        linha: 19,
        motivo: "O NCM tem 7 dígitos; informe 8.",
        conteudo: "Fita adesiva 50 mm;9901.00.1;RL",
      },
      {
        linha: 23,
        motivo: "A unidade não foi informada.",
        conteudo: "Saco plástico 30x40;9901.00.23;",
      },
      {
        linha: 41,
        motivo: "Item repetido: mesma descrição e NCM da linha 12.",
        conteudo: "Pallet de madeira padrão;9901.00.12;UN",
      },
      {
        linha: 58,
        motivo: "A descrição passa de 250 caracteres.",
        conteudo: "Descrição longa demais (trecho)…;9901.00.58;UN",
      },
      { linha: 77, motivo: "O NCM tem letras.", conteudo: "Etiqueta térmica;99A1.00.77;UN" },
      { linha: 96, motivo: "A descrição está vazia.", conteudo: ";9901.00.96;CX" },
      {
        linha: 110,
        motivo: "A unidade não foi informada.",
        conteudo: "Cinta de arqueação;9901.00.10;",
      },
    ],
  },
];

export const colunasDaPlanilha = [
  "Descrição do produto",
  "NCM",
  "Unidade",
  "Código interno",
  "Preço de venda",
];
export const previaDaPlanilha = [
  ["Caixa de papelão ondulado 40x30", "9901.00.01", "UN", "CX-0001", "12,50"],
  ["Filme de polietileno 50 cm", "9901.00.02", "RL", "FP-0200", "88,00"],
  ["Fita adesiva transparente 48 mm", "9901.00.03", "UN", "FA-0048", "4,20"],
  ["Saco plástico para embalagem", "9901.00.04", "KG", "SP-0010", "21,90"],
  ["Etiqueta térmica adesiva", "9901.00.05", "RL", "ET-0100", "35,00"],
];
