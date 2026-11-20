import {
  buscarAtividade,
  calcularSimples,
  EntradaRecusada,
  listarAtividades,
  OperacaoSimplesRecusada,
  type TabelasSimples,
} from "../../src/index.ts";
import type { CasoComResposta } from "./casos.ts";

/** Tira o `type` dos erros (a URL da API que hospeda o catálogo) e os campos de que o JAR não tem equivalente. */
const semType = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(semType);
  if (v !== null && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([k]) => k !== "type")
        .map(([k, x]) => [k, semType(x)]),
    );
  }
  return v;
};

/** Normaliza para o que o JSON carregaria (undefined some, null fica). */
const json = (v: unknown): unknown => JSON.parse(JSON.stringify(v ?? null));

/** O que o JAR respondeu, no recorte que o motor reproduz. */
export function esperadoDoJar(caso: CasoComResposta): { status: number; corpo: unknown } {
  const { status, corpo } = caso.resposta;
  if (status === 200) return { status, corpo: semType(corpo) };
  if (status === 422) return { status, corpo: semType((corpo as { errors: unknown }).errors) };
  if (status === 400) return { status, corpo: (corpo as { detail: string }).detail };
  return { status, corpo: null };
}

/** O que o motor responde ao mesmo caso, na forma do JAR. */
export function obtidoDoMotor(
  caso: CasoComResposta,
  tabelas: TabelasSimples,
): { status: number; corpo: unknown } {
  try {
    if (caso.tipo === "calculo") {
      // O aviso do PGDAS-D e a versão das tabelas são do motor, sem equivalente no corpo do JAR.
      const {
        pgdasD: _p,
        versaoTabelas: _v,
        ...resultado
      } = calcularSimples(caso.operacao, tabelas);
      return { status: 200, corpo: json(resultado) };
    }
    const filtros = { anexos: caso.anexos, tpDoc: caso.tpDoc, cClassTrib: caso.cClassTrib };
    if (caso.codigo !== undefined) {
      const a = buscarAtividade(caso.codigo, caso.data, filtros, tabelas);
      return a ? { status: 200, corpo: json(a) } : { status: 404, corpo: null };
    }
    return { status: 200, corpo: json(listarAtividades(caso.data, filtros, tabelas)) };
  } catch (e) {
    if (e instanceof OperacaoSimplesRecusada) return { status: 422, corpo: json(e.erros) };
    if (e instanceof EntradaRecusada) return { status: e.status, corpo: e.message };
    throw e;
  }
}
