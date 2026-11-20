import type { TabelasSimples } from "../../src/index.ts";

const aberta = { inicioVigencia: "2027-01-01", fimVigencia: null } as const;

/**
 * Tabelas sintéticas e pequenas, no formato do banco oficial, para o que a bateria contra o JAR não discrimina:
 * a tabela oficial só tem vigências abertas desde 2027, um tpRBSN por vocabulário e nenhum empate.
 * Cada teste altera só o que quer provar.
 */
export function tabelasMinimas(alteracoes: Partial<TabelasSimples> = {}): TabelasSimples {
  const base: TabelasSimples = {
    versaoTabelas: "V-teste",
    atividades: [
      ativ(1, "01", { anexoSemFatorR: "I", rotulo: "I" }),
      ativ(2, "07", { anexoSemFatorR: "III", issNoSimples: true }),
      ativ(3, "09", { anexoSemFatorR: "V", anexoComFatorR: "III", issNoSimples: true }),
      ativ(4, "90", { anexoSemFatorR: null, naoTributavel: true }),
    ],
    tiposDfe: [
      {
        id: 1,
        tipo: 55,
        sigla: "NF-e",
        permiteNcmZero: true,
        possuiTratamentoCalculadora: true,
        ...aberta,
      },
      {
        id: 2,
        tipo: 91,
        sigla: "NFS-e",
        permiteNcmZero: false,
        possuiTratamentoCalculadora: true,
        ...aberta,
      },
    ],
    tiposDfeAtividade: [
      { atividadeId: 1, tipoDfeId: 1, ...aberta },
      { atividadeId: 2, tipoDfeId: 2, ...aberta },
      { atividadeId: 3, tipoDfeId: 2, ...aberta },
      { atividadeId: 4, tipoDfeId: 1, ...aberta },
    ],
    tiposDfeCalculo: [
      {
        tipoDfeId: 1,
        vocabulario: "CRT",
        casasAliquota: null,
        maximoItens: null,
        admiteImpostoSeletivo: true,
        ...aberta,
      },
      {
        tipoDfeId: 2,
        vocabulario: "NFSE",
        casasAliquota: 2,
        maximoItens: 1,
        admiteImpostoSeletivo: false,
        ...aberta,
      },
    ],
    tiposDfeClassificacao: [
      { classificacaoId: 1, tipoDfeId: 1, ...aberta },
      { classificacaoId: 1, tipoDfeId: 2, ...aberta },
      { classificacaoId: 2, tipoDfeId: 1, ...aberta },
    ],
    regimes: [
      {
        id: 1,
        codigo: "SN_PLENO",
        calculaTributos: true,
        geraIbs: true,
        destinoDevido: "DEVIDO",
        destinoPendenteSuspenso: "PENDENTE_SUSPENSO",
        ...aberta,
      },
      {
        id: 5,
        codigo: "SOMENTE_RECEITA",
        calculaTributos: false,
        geraIbs: false,
        destinoDevido: null,
        destinoPendenteSuspenso: null,
        ...aberta,
      },
    ],
    enquadramentos: [
      {
        vocabulario: "CRT",
        crt: 1,
        tpRegimeIbsCbs: null,
        opSimpNac: null,
        regApIbsCbsSn: null,
        regimeId: 1,
        ...aberta,
      },
      {
        vocabulario: "CRT",
        crt: 1,
        tpRegimeIbsCbs: 1,
        opSimpNac: null,
        regApIbsCbsSn: null,
        regimeId: 5,
        ...aberta,
      },
      {
        vocabulario: "NFSE",
        crt: null,
        tpRegimeIbsCbs: null,
        opSimpNac: 3,
        regApIbsCbsSn: 1,
        regimeId: 1,
        ...aberta,
      },
    ],
    tiposReceitaBruta: [
      receita(1, "Receita bruta - interna", {
        fatorReceita: "1.0",
        exigeAliquota: true,
        vedadoNaoTributavel: true,
      }),
      receita(5, "Receita bruta - mercado interno e exportação", {
        fatorReceita: "0.5",
        exigeAliquota: true,
        vedadoNaoTributavel: true,
      }),
      receita(5, "Receita bruta - mercado interno e exportação (NFS-e)", {
        fatorReceita: "0.0",
        exigeAliquota: false,
        vedadoNaoTributavel: true,
        vocabulario: "NFSE",
      }),
    ],
    transicoesCompraGov: [{ fator: "0.1", ...aberta }],
    situacoesIssParAliquota: [],
    classificacoes: [
      { id: 1, codigo: "000001", situacaoId: 1, tpRBSN: 1, ...aberta },
      { id: 2, codigo: "000002", situacaoId: 1, tpRBSN: 5, ...aberta },
    ],
    tributos: [{ id: 2, ...aberta }],
    situacoes: [{ id: 1, ...aberta }],
    tributosSituacoes: [{ situacaoId: 1, tributoId: 2, ...aberta }],
    tratamentosClassificacoes: [],
    tratamentos: [],
    ncmVigencias: [],
    nbsVigencias: [],
    ncmAplicavel: [],
    excecoesNcmAplicavel: [],
    nbsAplicavel: [],
    excecoesNbsAplicavel: [],
  };
  return { ...base, ...alteracoes };
}

function ativ(
  id: number,
  cAtivSN: string,
  c: Partial<TabelasSimples["atividades"][number]>,
): TabelasSimples["atividades"][number] {
  return {
    id,
    ordem: id,
    cAtivSN,
    descricao: `Atividade ${cAtivSN}`,
    anexoSemFatorR: null,
    anexoComFatorR: null,
    rotulo: "r",
    rotuloCurto: "r",
    naoTributavel: false,
    issNoSimples: false,
    admiteBeneficioMunicipal: false,
    ...aberta,
    ...c,
  };
}

function receita(
  codigo: number,
  descricao: string,
  c: Partial<TabelasSimples["tiposReceitaBruta"][number]>,
): TabelasSimples["tiposReceitaBruta"][number] {
  return {
    codigo,
    descricao,
    compoeReceita: true,
    impostoSeletivoCompoeReceita: false,
    fatorReceita: "1.0",
    pendenteSuspenso: false,
    exigeAliquota: true,
    vedadoNaoTributavel: false,
    vocabulario: null,
    ...aberta,
    ...c,
  };
}

export const LINHA = {
  fatorR: false,
  anexoI: { pCBSSN: "1.1612", pIBSSN: "0.0129" },
  anexoIII: { pCBSSN: "2.3874", pIBSSN: "0.0263" },
  anexoV: { pCBSSN: "4.4412", pIBSSN: "0.049" },
};
