import type {
  MemoriaCalculoItemSchema,
  MemoriaTributoItemSchema,
  ResultadoItemSimulacaoSchema,
  TributoResultadoSchema,
} from "@conferai/contratos";
import {
  formatarAliquota,
  formatarMoeda,
  type MemoriaCalculo,
  type MemoriaTributo,
  type ResultadoImpostoSeletivo,
  type ResultadoTributo,
  type ResultadoTributos,
} from "@conferai/motor";
import type { z } from "zod";

type TributoApi = z.infer<typeof TributoResultadoSchema>;
type MemoriaTributoApi = z.infer<typeof MemoriaTributoItemSchema>;
type MemoriaApi = z.infer<typeof MemoriaCalculoItemSchema>;
type ItemApi = z.infer<typeof ResultadoItemSimulacaoSchema>;

const tributo = (t: ResultadoTributo): TributoApi => ({
  aliquota: formatarAliquota(t.aliquota),
  percentualReducao: t.reducao ? formatarAliquota(t.reducao.percentualReducao) : null,
  aliquotaEfetiva: t.reducao ? formatarAliquota(t.reducao.aliquotaEfetiva) : null,
  diferimento: t.diferimento
    ? {
        percentual: formatarAliquota(t.diferimento.percentual),
        valor: formatarMoeda(t.diferimento.valor),
      }
    : null,
  tributoDevido: formatarMoeda(t.tributoDevido),
});

const memoriaTributo = (m: MemoriaTributo): MemoriaTributoApi => ({
  baseCalculo: formatarMoeda(m.baseCalculo),
  aliquota: formatarAliquota(m.aliquota),
  percentualReducao: m.percentualReducao ? formatarAliquota(m.percentualReducao) : null,
  aliquotaEfetiva: m.passos.find((p) => p.passo === "aliquotaEfetiva")?.resultado ?? null,
  percentualDiferimento: m.percentualDiferimento ? formatarAliquota(m.percentualDiferimento) : null,
  valorDiferimento: m.valorDiferimento ? formatarMoeda(m.valorDiferimento) : null,
  tributoCalculado: formatarMoeda(m.tributoCalculado),
  tributoDevido: formatarMoeda(m.tributoDevido),
  passos: m.passos.map((p) => ({ passo: p.passo, expressao: p.expressao, resultado: p.resultado })),
});

const memoria = (m: MemoriaCalculo, is: ResultadoImpostoSeletivo | null): MemoriaApi => ({
  versaoTabelas: m.versaoTabelas,
  classificacaoId: m.classificacaoId,
  quantidade: m.quantidade,
  unidade: m.unidade,
  cbs: memoriaTributo(m.cbs),
  ibsEstadual: memoriaTributo(m.ibsEstadual),
  ibsMunicipal: memoriaTributo(m.ibsMunicipal),
  impostoSeletivo:
    is && m.impostoSeletivo
      ? {
          cst: is.cst,
          cClassTrib: is.cClassTrib,
          baseCalculo: formatarMoeda(m.impostoSeletivo.baseCalculo),
          aliquotaAdValorem: m.impostoSeletivo.aliquotaAdValorem
            ? formatarAliquota(m.impostoSeletivo.aliquotaAdValorem)
            : null,
          aliquotaAdRem: m.impostoSeletivo.aliquotaAdRem
            ? formatarAliquota(m.impostoSeletivo.aliquotaAdRem)
            : null,
          quantidade: m.impostoSeletivo.quantidade || null,
          unidade: m.impostoSeletivo.unidade,
          valor: m.impostoSeletivo.valor ? formatarMoeda(m.impostoSeletivo.valor) : null,
          passos: m.impostoSeletivo.passos.map((p) => ({
            passo: p.passo,
            expressao: p.expressao,
            resultado: p.resultado,
          })),
        }
      : null,
});

type MetaItem = Pick<
  ItemApi,
  | "itemId"
  | "descricao"
  | "ncm"
  | "nbs"
  | "cst"
  | "cClassTrib"
  | "quantidade"
  | "valor"
  | "baseCalculo"
  | "estadoClassificacao"
  | "classificacaoNaoConfirmada"
  | "baseLegal"
>;

export const paraItemResultado = (
  indice: number,
  motor: ResultadoTributos,
  meta: MetaItem,
): ItemApi => ({
  indice,
  itemId: meta.itemId,
  descricao: meta.descricao,
  ncm: meta.ncm,
  nbs: meta.nbs,
  cst: meta.cst,
  cClassTrib: meta.cClassTrib,
  quantidade: meta.quantidade,
  valor: meta.valor,
  baseCalculo: meta.baseCalculo,
  estadoClassificacao: meta.estadoClassificacao,
  classificacaoNaoConfirmada: meta.classificacaoNaoConfirmada,
  baseLegal: meta.baseLegal,
  cbs: tributo(motor.cbs),
  ibsEstadual: tributo(motor.ibsEstadual),
  ibsMunicipal: tributo(motor.ibsMunicipal),
  ibs: formatarMoeda(motor.ibs),
  impostoSeletivo: motor.impostoSeletivo?.valor ? formatarMoeda(motor.impostoSeletivo.valor) : null,
  memoriaCalculo: memoria(motor.memoriaCalculo, motor.impostoSeletivo),
});
