import { EntradaRecusada } from "../erros.ts";
import { type Data, vigenteEm } from "../tabelas.ts";
import { classificacoesVigentes, tipoReceitaBruta, tpDocsDaAtividade } from "./consultas.ts";
import type { Atividade, TabelasSimples } from "./tabelas.ts";

export const ANEXOS_VALIDOS = ["I", "II", "III", "IV", "V"] as const;
export type ModoFatorR = "NAO_APLICAVEL" | "OPCIONAL" | "INDISPONIVEL" | "OBRIGATORIO";

/** Atividade do catálogo vigente na data, com a disponibilidade para a configuração, o documento e a classificação. */
export interface AtividadeConsultada {
  codigo: string;
  ordem: number;
  descricao: string;
  anexoSemFatorR: string | null;
  anexoComFatorR: string | null;
  sujeitaFatorR: boolean;
  rotuloAnexo: string;
  rotuloCurtoAnexo: string;
  disponivel: boolean;
  anexosFaltantes: string[];
  modoFatorR: ModoFatorR;
  tpDocsAdmissiveis: string[];
  /** Só com `tpDoc` na consulta. */
  admissivelNoDocumento?: boolean;
  /** Só com `cClassTrib` na consulta: falso quando o tpRBSN dele é vedado para atividade não tributável (VSN-023). */
  compativelComClassTrib?: boolean;
}

export interface FiltrosAtividades {
  /** Anexos que o contribuinte tem configurados (aceita itens com vírgula). Ausente: todos. */
  anexos?: string[] | null;
  tpDoc?: string | null;
  cClassTrib?: string | null;
}

const recusar = (code: string, message: string): never => {
  throw new EntradaRecusada(code, message, 400);
};

function anexosConfigurados(anexos: string[] | null | undefined): Set<string> | null {
  if (!anexos) return null;
  const configurados = new Set<string>();
  // Um só valor na consulta o Spring separa por vírgula e apara; vários valores ele entrega como vieram.
  const elementos =
    anexos.length === 1 ? (anexos[0] ?? "").split(",").map((a) => a.trim()) : anexos;
  for (const elemento of elementos) {
    for (const anexo of elemento.split(",")) {
      if (anexo === "") continue;
      if (!(ANEXOS_VALIDOS as readonly string[]).includes(anexo)) {
        recusar(
          "ANEXO_INVALIDO",
          `Anexo inválido: '${anexo}'. Valores aceitos: ${ANEXOS_VALIDOS.join(", ")}.`,
        );
      }
      configurados.add(anexo);
    }
  }
  return configurados;
}

function validarTpDoc(tpDoc: string | null | undefined, t: TabelasSimples): number | null {
  if (tpDoc === null || tpDoc === undefined || tpDoc.trim() === "") return null;
  const informado = tpDoc.trim();
  if (!/^[+-]?\d+$/.test(informado) || Math.abs(Number(informado)) > 2_147_483_647) {
    recusar(
      "TPDOC_INVALIDO",
      `Tipo de documento fiscal inválido: '${informado}'. Informe o valor numérico da coluna TPDF_TIPO da TIPO_DFE (ex.: 55, 65, 91).`,
    );
  }
  const tipo = Number(informado);
  if (tipo < 0 || !t.tiposDfe.some((d) => d.tipo === tipo)) {
    recusar(
      "TPDOC_DESCONHECIDO",
      `Tipo de documento fiscal desconhecido: '${informado}'. Não há linha na TIPO_DFE com TPDF_TIPO correspondente.`,
    );
  }
  return tipo;
}

/** O tpRBSN da classificação veda atividade não tributável? `null` sem `cClassTrib` na consulta. */
function vedadoNaoTributavel(
  cClassTrib: string | null | undefined,
  data: Data,
  t: TabelasSimples,
): boolean | null {
  if (cClassTrib === null || cClassTrib === undefined || cClassTrib.trim() === "") return null;
  const codigo = cClassTrib.trim();
  const classificacao = classificacoesVigentes(t, codigo, data)[0];
  if (!classificacao) {
    return recusar(
      "CCLASSTRIB_DESCONHECIDO",
      `Código de classificação tributária desconhecido ou fora de vigência: '${codigo}'. Informe um cClassTrib do grupo da CBS vigente na data de referência.`,
    );
  }
  const tipo =
    classificacao.tpRBSN === null
      ? undefined
      : tipoReceitaBruta(t, classificacao.tpRBSN, null, data);
  if (!tipo) {
    return recusar(
      "TIPO_RECEITA_INDISPONIVEL",
      `Não há parametrização de efeito vigente para o tipo de receita bruta tpRBSN=${classificacao.tpRBSN} do cClassTrib '${codigo}' na data de referência.`,
    );
  }
  return tipo.vedadoNaoTributavel;
}

function derivar(atividade: Atividade, configurados: Set<string> | null) {
  const { anexoSemFatorR, anexoComFatorR } = atividade;
  if (anexoComFatorR !== null && anexoSemFatorR === null) {
    throw new Error(
      `Atividade inconsistente: anexoComFatorR (${anexoComFatorR}) preenchido sem anexoSemFatorR. Não existe atividade "só com Fator R"; corrija o banco.`,
    );
  }
  const todos = new Set<string>(ANEXOS_VALIDOS);
  const tem = (anexo: string): boolean => (configurados ?? todos).has(anexo);
  const possiveis = ANEXOS_VALIDOS.filter((a) => a === anexoSemFatorR || a === anexoComFatorR);
  const anexosFaltantes: string[] = possiveis.filter((a) => !tem(a));
  const disponivel = possiveis.length === 0 || possiveis.some(tem);
  let modoFatorR: ModoFatorR;
  if (anexoComFatorR === null) modoFatorR = "NAO_APLICAVEL";
  else if (tem(anexoComFatorR))
    modoFatorR = anexoSemFatorR !== null && tem(anexoSemFatorR) ? "OPCIONAL" : "OBRIGATORIO";
  else modoFatorR = "INDISPONIVEL";
  return { disponivel, anexosFaltantes, modoFatorR };
}

/** Atividades do Simples Nacional vigentes na data (`GET /calculadora/simples-nacional/atividades`). */
export function listarAtividades(
  data: Data,
  filtros: FiltrosAtividades,
  t: TabelasSimples,
): AtividadeConsultada[] {
  const configurados = anexosConfigurados(filtros.anexos);
  const tpDoc = validarTpDoc(filtros.tpDoc, t);
  const vedado = vedadoNaoTributavel(filtros.cClassTrib, data, t);
  return t.atividades
    .filter((a) => vigenteEm(a, data))
    .sort((a, b) => a.ordem - b.ordem)
    .map((a) => {
      const derivacao = derivar(a, configurados);
      const admitidos = tpDocsDaAtividade(t, a.id, data).sort((x, y) => x - y);
      const admissivel = tpDoc === null ? null : admitidos.includes(tpDoc);
      const compativel = vedado === null ? null : !(vedado && a.naoTributavel);
      const saida: AtividadeConsultada = {
        codigo: a.cAtivSN,
        ordem: a.ordem,
        descricao: a.descricao,
        anexoSemFatorR: a.anexoSemFatorR,
        anexoComFatorR: a.anexoComFatorR,
        sujeitaFatorR: a.anexoComFatorR !== null,
        rotuloAnexo: a.rotulo,
        rotuloCurtoAnexo: a.rotuloCurto,
        disponivel: derivacao.disponivel && admissivel !== false && compativel !== false,
        anexosFaltantes: derivacao.anexosFaltantes,
        modoFatorR: derivacao.modoFatorR,
        tpDocsAdmissiveis: admitidos.map(String),
      };
      if (admissivel !== null) saida.admissivelNoDocumento = admissivel;
      if (compativel !== null) saida.compativelComClassTrib = compativel;
      return saida;
    });
}

/** Uma atividade pelo código (`GET .../atividades/{codigo}`); `undefined` é o 404 do JAR. */
export function buscarAtividade(
  codigo: string,
  data: Data,
  filtros: Omit<FiltrosAtividades, "anexos">,
  t: TabelasSimples,
): AtividadeConsultada | undefined {
  return listarAtividades(data, filtros, t).find((a) => a.codigo === codigo);
}
