// Transições da Classificação (spec, "Estados da Classificação"): nada é sobrescrito, cada ato
// acrescenta um evento ao histórico. É a regra que a API vai ter; aqui roda no navegador do protótipo
// e na integração vira o caso de uso do módulo `classificacao`.
import { CONTA_ATIVA, HOJE, versaoVigente } from "./fixtures";
import type { ClassificacaoDoItem, Item } from "./tipos";

const com = (
  item: Item,
  classificacao: ClassificacaoDoItem | undefined,
  acao: string,
  versaoId: string,
  conta = CONTA_ATIVA,
): Item => ({
  ...item,
  classificacao,
  historico: [...item.historico, { em: HOJE, conta, acao, versaoId }],
});

export const confirmar = (item: Item): Item => {
  const c = item.classificacao;
  if (c?.estado !== "sugerida") return item;
  // Confirmar é ato do contador: tira a marca "a revisar" e registra quem e quando.
  const { aRevisar: _, ...resto } = c;
  return com(
    item,
    { ...resto, estado: "confirmada", confirmadaPor: CONTA_ATIVA, confirmadaEm: HOJE },
    "confirmada",
    c.versao.id,
  );
};

export const reabrir = (item: Item): Item => {
  const c = item.classificacao;
  if (c?.estado !== "confirmada") return item;
  const { confirmadaPor: _a, confirmadaEm: _b, ...resto } = c;
  return {
    ...com(item, { ...resto, estado: "sugerida" }, "reaberta, volta a sugerida", c.versao.id),
    afetadoPorVersaoId: undefined,
  };
};

export const corrigir = (item: Item, codigos: Partial<ClassificacaoDoItem["codigos"]>): Item => {
  const c = item.classificacao;
  if (c?.estado !== "sugerida") return item;
  return com(
    item,
    { ...c, codigos: { ...c.codigos, ...codigos }, origem: c.origem, aRevisar: undefined },
    "corrigida pelo contador",
    c.versao.id,
  );
};

// "Manter confirmada, revisada na Versão X" (Q5): registra Conta, data e Versão e tira o Item da lista
// de afetados por aquela Versão; a Classificação continua confirmada, sem novo estado.
export const manterConfirmada = (item: Item): Item => {
  if (item.classificacao?.estado !== "confirmada" || !item.afetadoPorVersaoId) return item;
  return {
    ...com(
      item,
      item.classificacao,
      `revisão registrada, Classificação mantida confirmada`,
      item.afetadoPorVersaoId,
    ),
    afetadoPorVersaoId: undefined,
  };
};

// Pedir a Classificação: a regra da tabela responde quando há resposta única (44); senão a IA, com
// base legal, justificativa e confiança (45, 46). Aqui só a forma; o conteúdo é de preenchimento.
export const sugerir = (item: Item, origem: "regra" | "ia"): Item => {
  const n = Number(item.id.slice(-3)) % 40;
  const codigo = item.codigoInformado ?? "9901.00.00";
  return com(
    item,
    {
      estado: "sugerida",
      origem,
      codigos: { ncmNbs: codigo, cst: "000", cClassTrib: String(900000 + n).padStart(6, "0") },
      versao: { id: versaoVigente.id, data: versaoVigente.data },
      baseLegal: {
        norma: "LC 214/2025",
        dispositivo: `art. ${String(n).padStart(3, "0")} (exemplo)`,
        href: `/tabelas/cclasstrib/${String(900000 + n).padStart(6, "0")}`,
        trecho:
          "Texto ilustrativo do dispositivo, no lugar do trecho que o motor cita da norma, da tabela ou do regulamento.",
      },
      justificativa:
        origem === "ia"
          ? "A descrição e o código informado apontam para este enquadramento. A tabela da Versão citada não lista exceção para o NCM."
          : undefined,
      confianca: origem === "ia" ? "média" : undefined,
    },
    origem === "regra" ? "sugerida por regra" : "sugerida por IA",
    versaoVigente.id,
    origem === "regra" ? "Regra da tabela" : "IA",
  );
};
