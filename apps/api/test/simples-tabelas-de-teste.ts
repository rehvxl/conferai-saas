import type { TabelasSimples } from "@conferai/motor";

const aberta = { inicioVigencia: "2027-01-01", fimVigencia: null } as const;

// Tabelas do Simples Nacional pequenas, no formato do banco oficial (a oficial só tem vigências abertas desde
// 2027). Servem de `retrato_motor.simples` das Versões de teste; o banco oficial inteiro é coberto no e2e.
const ativ = (
  id: number,
  cAtivSN: string,
  c: Partial<TabelasSimples["atividades"][number]>,
): TabelasSimples["atividades"][number] => ({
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
});

const tipoDfe = (id: number, tipo: number, sigla: string) => ({
  id,
  tipo,
  sigla,
  permiteNcmZero: tipo === 55,
  possuiTratamentoCalculadora: true,
  ...aberta,
});

export const tabelasSimplesDeTeste = (): TabelasSimples => ({
  versaoTabelas: "V-teste",
  atividades: [
    ativ(1, "01", { anexoSemFatorR: "I", rotulo: "I" }),
    ativ(2, "07", { anexoSemFatorR: "III", issNoSimples: true }),
    ativ(3, "09", { anexoSemFatorR: "V", anexoComFatorR: "III", issNoSimples: true }),
    ativ(4, "90", { naoTributavel: true }),
  ],
  tiposDfe: [tipoDfe(1, 55, "NF-e"), tipoDfe(2, 91, "NFS-e")],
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
  ],
  tiposReceitaBruta: [
    {
      codigo: 1,
      descricao: "Receita bruta - interna",
      compoeReceita: true,
      impostoSeletivoCompoeReceita: false,
      fatorReceita: "1.0",
      pendenteSuspenso: false,
      exigeAliquota: true,
      vedadoNaoTributavel: true,
      vocabulario: null,
      ...aberta,
    },
  ],
  transicoesCompraGov: [{ fator: "0.1", ...aberta }],
  situacoesIssParAliquota: [],
  classificacoes: [{ id: 1, codigo: "000001", situacaoId: 1, tpRBSN: 1, ...aberta }],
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
});

export const LINHA_DE_ALIQUOTAS = {
  fatorR: false,
  anexoI: { pCBSSN: "1.1612", pIBSSN: "0.0129" },
};
