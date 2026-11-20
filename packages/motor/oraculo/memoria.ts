import { DatabaseSync } from "node:sqlite";
import { ZERO } from "../src/decimal.ts";
import {
  formatarAliquota,
  formatarMoeda,
  type MemoriaImpostoSeletivo,
  type MemoriaTributo,
  type Valor,
} from "../src/index.ts";
import type { Vigencia } from "../src/tabelas.ts";

/** Modelos do texto da memória. Ficam no oráculo: base legal não entra no motor. */
export interface ModelosMemoria {
  templates: (Vigencia & { id: number; template: string | null })[];
  tratamentos: { id: number; descricao: string }[];
  fundamentacoes: (Vigencia & { classificacaoId: number; textoCurto: string })[];
}

type Linha = Record<string, string | number | null>;

export function extrairModelos(caminhoDb: string): ModelosMemoria {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });
  const q = (sql: string) => db.prepare(sql).all() as Linha[];
  const vig = (l: Linha, p: string): Vigencia => ({
    inicioVigencia: String(l[`${p}_INICIO_VIGENCIA`]),
    fimVigencia: l[`${p}_FIM_VIGENCIA`] ? String(l[`${p}_FIM_VIGENCIA`]) : null,
  });
  const modelos: ModelosMemoria = {
    templates: q(
      "select CLTR_ID, CLTR_MEMORIA_CALCULO, CLTR_INICIO_VIGENCIA, CLTR_FIM_VIGENCIA from CLASSIFICACAO_TRIBUTARIA",
    ).map((l) => ({
      id: Number(l.CLTR_ID),
      template: l.CLTR_MEMORIA_CALCULO ? String(l.CLTR_MEMORIA_CALCULO) : null,
      ...vig(l, "CLTR"),
    })),
    tratamentos: q("select TRTR_ID, TRTR_DESCRICAO from TRATAMENTO_TRIBUTARIO").map((l) => ({
      id: Number(l.TRTR_ID),
      descricao: l.TRTR_DESCRICAO ? String(l.TRTR_DESCRICAO) : "",
    })),
    fundamentacoes: q(
      `select c.FDCL_CLTR_ID, c.FDCL_INICIO_VIGENCIA, c.FDCL_FIM_VIGENCIA, f.FDLG_TEXTO_CURTO
       from FUNDAMENTACAO_CLASSIFICACAO c
       join FUNDAMENTACAO_LEGAL f on f.FDLG_ID = c.FDCL_FDLG_ID`,
    ).map((l) => ({
      classificacaoId: Number(l.FDCL_CLTR_ID),
      textoCurto: l.FDLG_TEXTO_CURTO ? String(l.FDLG_TEXTO_CURTO) : "",
      ...vig(l, "FDCL"),
    })),
  };
  db.close();
  return modelos;
}

const vigente = (v: Vigencia, data: string) =>
  v.inicioVigencia <= data && (v.fimVigencia === null || v.fimVigencia >= data);

/** `DecimalFormat` pt-BR do JAR: milhar com ponto, decimal com vírgula. */
function ptBr(numero: string): string {
  const negativo = numero.startsWith("-");
  const [inteiro, frac] = numero.replace("-", "").split(".");
  const grupo = (inteiro ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negativo ? "-" : ""}${grupo},${frac}`;
}

const moeda = (v: Valor | null): string => ptBr(formatarMoeda(v ?? ZERO));
const percentual = (v: Valor | null): string => ptBr(formatarAliquota(v ?? ZERO));

function substituir(template: string, valores: Record<string, string>): string {
  if (!template.includes("[")) return template;
  let saida = "";
  let i = 0;
  while (i < template.length) {
    const abre = template.indexOf("[", i);
    if (abre < 0) {
      saida += template.slice(i);
      break;
    }
    const fecha = template.indexOf("]", abre + 1);
    if (fecha < 0) {
      saida += template.slice(i);
      break;
    }
    saida += template.slice(i, abre);
    const chave = template.slice(abre + 1, fecha);
    saida += valores[chave] ?? "";
    i = fecha + 1;
  }
  return saida;
}

function modeloDe(
  modelos: ModelosMemoria,
  classificacaoId: number,
  tratamentoId: number | undefined,
  data: string,
): { template: string | null; norma: string; tratamento: string } {
  const template = modelos.templates.find((t) => t.id === classificacaoId)?.template ?? null;
  const norma =
    modelos.fundamentacoes.find((f) => f.classificacaoId === classificacaoId && vigente(f, data))
      ?.textoCurto ?? "";
  const tratamento = modelos.tratamentos.find((t) => t.id === tratamentoId)?.descricao ?? "";
  return { template, norma, tratamento };
}

/** Texto de CBS/IBS como `MemoriaCalculoService.gerarMemoriaCalculoCbsIbs`. */
export function textoCbsIbs(
  modelos: ModelosMemoria,
  classificacaoId: number,
  tratamentoId: number | undefined,
  data: string,
  memoria: MemoriaTributo,
  quantidade: string,
  unidade: string,
): string {
  const modelo = modeloDe(modelos, classificacaoId, tratamentoId, data);
  if (!modelo.template?.trim()) return "Texto de memória de cálculo não encontrado";
  return substituir(modelo.template, {
    norma: modelo.norma,
    tratamento: modelo.tratamento,
    base_calculo: moeda(memoria.baseCalculo),
    aliquota_ad_valorem: percentual(memoria.aliquota),
    aliquota_ad_rem: percentual(null),
    quantidade,
    unidade,
    percentual_reducao: percentual(memoria.percentualReducao),
    percentual_diferimento: percentual(memoria.percentualDiferimento),
    valor_diferimento: moeda(memoria.valorDiferimento),
    aliquota_desoneracao: percentual(null),
    montante_desoneracao: moeda(null),
  });
}

/** Texto do Imposto Seletivo como `gerarMemoriaCalculoImpostoSeletivo`. */
export function textoIs(
  modelos: ModelosMemoria,
  tratamentoId: number | undefined,
  data: string,
  memoria: MemoriaImpostoSeletivo,
): string {
  const modelo = modeloDe(modelos, memoria.classificacaoId, tratamentoId, data);
  if (!modelo.template?.trim()) return "Texto de memória de cálculo não encontrado";
  return substituir(modelo.template, {
    norma: modelo.norma,
    tratamento: modelo.tratamento,
    base_calculo: moeda(memoria.baseCalculo),
    aliquota_ad_valorem: percentual(memoria.aliquotaAdValorem),
    aliquota_ad_rem: percentual(memoria.aliquotaAdRem),
    quantidade: memoria.quantidade,
    unidade: memoria.unidade,
  });
}
