// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta ou valor reais; nenhum foi conferido
// contra a Receita. Ver `dominio/fixtures.ts`.

import type { ItemSimulado, Simulacao } from "../tipos";
import { HOJE } from "./base";
import { T42, versaoVigente } from "./versoes";

// ---- Simulação ---------------------------------------------------------------------------------

// Aritmética de fixture com BigInt em centavos; o motor real usa decimal.js (ADR 0007).
const cent = (t: string) => BigInt(t.replace(".", ""));
const txt = (c: bigint) => {
  const s = c.toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};
const pct = (base: bigint, bp: bigint) => (base * bp) / 10000n;

const simularItem = (
  descricao: string,
  valor: string,
  quantidade: string,
  estado: ItemSimulado["estado"],
  cClassTrib: string,
  itemId?: string,
  ibsEmPontosBase = 1800n,
): ItemSimulado => {
  const base = cent(valor) * BigInt(quantidade);
  const cbs = pct(base, 900n);
  const ibs = pct(base, ibsEmPontosBase);
  const fm = txt;
  return {
    itemId,
    descricao,
    quantidade,
    valor,
    estado,
    origem: "ia",
    cClassTrib,
    baseLegal: {
      norma: "LC 214/2025",
      dispositivo: "art. 000 (exemplo)",
      href: `/tabelas/cclasstrib/${cClassTrib}`,
    },
    cbs: fm(cbs),
    ibs: fm(ibs),
    is: "0.00",
    memoria: [
      { etapa: "Valor da operação", base: fm(base), aliquota: "", valor: fm(base) },
      { etapa: "CBS, alíquota de referência", base: fm(base), aliquota: "9,0000%", valor: fm(cbs) },
      {
        etapa: "IBS, alíquota de referência",
        base: fm(base),
        aliquota: ibsEmPontosBase === 1800n ? "18,0000%" : "17,7000%",
        valor: fm(ibs),
      },
      { etapa: "Imposto Seletivo, não incide", base: "0,00", aliquota: "0,0000%", valor: "0,00" },
    ],
  };
};

const totalDe = (itens: ItemSimulado[]) => {
  const soma = (k: "cbs" | "ibs" | "is") => itens.reduce((s, i) => s + cent(i[k]), 0n);
  return {
    cbs: txt(soma("cbs")),
    ibs: txt(soma("ibs")),
    is: txt(soma("is")),
    devido: txt(soma("cbs") + soma("ibs") + soma("is")),
  };
};

const itensA = [
  simularItem(
    "Caixa de papelão ondulado 40x30, 0001",
    "1250.00",
    "4",
    "confirmada",
    "900001",
    "i_7k2001",
  ),
  simularItem(
    "Filme de polietileno 50 cm, 0002",
    "880.00",
    "2",
    "confirmada",
    "900002",
    "i_7k2002",
  ),
];
const itensB = [
  ...itensA,
  simularItem(
    "Fita adesiva transparente 48 mm, 0045",
    "420.00",
    "10",
    "sugerida",
    "900005",
    "i_7k2045",
  ),
];

const simulacao = (
  numero: string,
  empresaId: string | undefined,
  dataOperacao: string,
  itens: ItemSimulado[],
  versaoDela: { id: string; data: string },
  salva = true,
): Simulacao => ({
  // Simulação da Versão vigente usa a alíquota vigente (ver `simulacaoDaVersaoVigente`).
  ...(versaoDela.id === versaoVigente.id
    ? (() => {
        const refeitos = itens.map((i) =>
          simularItem(i.descricao, i.valor, i.quantidade, i.estado, i.cClassTrib, i.itemId, 1770n),
        );
        return { itens: refeitos, totais: totalDe(refeitos) };
      })()
    : { itens, totais: totalDe(itens) }),
  id: `s_${numero}`,
  empresaId,
  numero,
  criadaEm: dataOperacao,
  dataOperacao,
  uf: "SP",
  municipio: "Campinas",
  versao: versaoDela,
  salva,
});

const T43 = { id: versaoVigente.id, data: versaoVigente.data };
export const simulacoes: Simulacao[] = [
  simulacao("0005", "e_7k2m9q", "2026-11-17", itensB, T43),
  simulacao("0004", "e_7k2m9q", "2026-11-10", itensA, T43),
  simulacao("0003", "e_7k2m9q", "2026-10-28", itensB, T42),
  simulacao("0002", "e_7k2m9q", "2026-10-15", itensA, T42),
  simulacao("0001", "e_7k2m9q", "2026-10-03", itensA.slice(0, 1), T42),
  simulacao("0001", "e_3x8d4w", "2026-11-12", itensA.slice(1), T43),
  { ...simulacao("0900", undefined, HOJE, itensB.slice(0, 1), T43, false), id: "s_avulsa" },
];

// A Versão vigente muda a alíquota de referência do IBS (valor ilustrativo): o diff precisa de diferença.
export const simulacaoDaVersaoVigente = (s: Simulacao): Simulacao => {
  const itens = s.itens.map((i) =>
    simularItem(i.descricao, i.valor, i.quantidade, i.estado, i.cClassTrib, i.itemId, 1770n),
  );
  return { ...s, id: `${s.id}_refeita`, versao: T43, itens, totais: totalDe(itens) };
};
