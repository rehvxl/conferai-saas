// Porta de dados da Auditoria (onda 3, issue #18), reexportada por `fonte.ts`: as telas importam tudo
// de lá. Cada função vira uma chamada à API na integração, com a mesma assinatura. Toda leitura recebe
// a Empresa atendida e responde "não encontrada" para Auditoria de outra Empresa (isolamento).
import {
  type Auditoria,
  type Divergencia,
  type DocumentoAuditado,
  type Gravidade,
  gravidades,
  itensDesconhecidos,
  maiorGravidade,
  resumir,
  type SituacaoDaAuditoria,
  type SituacaoDoDocumento,
  type TipoDeDivergencia,
} from "./auditoria";
import { auditorias, documentosDaAuditoria } from "./fixtures";

const POR_PAGINA = 20;
const paginar = <T>(xs: T[], pagina: number) => ({
  linhas: xs.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA),
  total: xs.length,
  pagina,
  paginas: Math.max(1, Math.ceil(xs.length / POR_PAGINA)),
});

const mes = (iso: string) => iso.slice(0, 7);
const doDaEmpresa = (empresaId: string) => auditorias.filter((a) => a.empresaId === empresaId);

export type AuditoriaComResumo = Auditoria & { resumo: ReturnType<typeof resumir> };

export type FiltroDeAuditorias = {
  periodo?: string;
  situacao?: SituacaoDaAuditoria;
  pagina?: number;
};

// U1: histórico por Empresa atendida e período. O período é um mês (AAAA-MM) e traz as Auditorias cujos
// documentos tocam esse mês.
export const listarAuditorias = async (empresaId: string, f: FiltroDeAuditorias) => {
  const todas = doDaEmpresa(empresaId);
  const lista = todas
    .filter((a) => !f.periodo || (mes(a.periodoDe) <= f.periodo && f.periodo <= mes(a.periodoAte)))
    .filter((a) => !f.situacao || a.situacao === f.situacao)
    .map((a): AuditoriaComResumo => ({ ...a, resumo: resumir(documentosDaAuditoria(a.id)) }))
    .sort((a, b) => b.numero.localeCompare(a.numero));
  // Evolução (76): documentos por mês de emissão, só de Auditorias concluídas; um parcial enganaria.
  const porMes = new Map<
    string,
    {
      periodo: string;
      documentos: number;
      semDivergencia: number;
      comDivergencia: number;
      naoConferidos: number;
    }
  >();
  for (const a of todas.filter((x) => x.situacao !== "em-processamento")) {
    for (const d of documentosDaAuditoria(a.id)) {
      if (d.situacao === "falhou") continue;
      const p = mes(d.emissao);
      const l = porMes.get(p) ?? {
        periodo: p,
        documentos: 0,
        semDivergencia: 0,
        comDivergencia: 0,
        naoConferidos: 0,
      };
      l.documentos++;
      if (d.situacao === "conforme") l.semDivergencia++;
      if (d.situacao === "divergente") l.comDivergencia++;
      if (d.situacao === "nao-conferido") l.naoConferidos++;
      porMes.set(p, l);
    }
  }
  return {
    ...paginar(lista, f.pagina ?? 1),
    totalDaEmpresa: todas.length,
    evolucao: [...porMes.values()].sort((a, b) => b.periodo.localeCompare(a.periodo)),
  };
};

export const obterAuditoria = async (empresaId: string, id: string) => {
  const auditoria = doDaEmpresa(empresaId).find((a) => a.id === id);
  if (!auditoria) return null;
  const documentos = documentosDaAuditoria(id);
  return {
    auditoria,
    documentos,
    resumo: resumir(documentos),
    itensDesconhecidos: itensDesconhecidos(documentos),
  };
};

export type FiltroDeDocumentos = {
  situacao?: SituacaoDoDocumento;
  gravidade?: Gravidade;
  tipo?: TipoDeDivergencia;
  ordem?: string;
  pagina?: number;
};

// Linha da lista "por documento" e da lista "por divergência" (item).
export type LinhaDeDivergencia = { divergencia: Divergencia; documento: DocumentoAuditado };

const pesoDaGravidade = (d: DocumentoAuditado) => {
  const g = maiorGravidade(d);
  // Não conferido e não processado vêm logo depois das divergências, antes dos sem divergência: são o
  // que o contador mais precisa olhar e não podem se esconder entre os limpos.
  return g
    ? gravidades.indexOf(g)
    : d.situacao === "nao-conferido" || d.situacao === "falhou"
      ? gravidades.length
      : gravidades.length + 1;
};

export const listarDocumentos = async (documentos: DocumentoAuditado[], f: FiltroDeDocumentos) => {
  const filtrados = documentos
    .filter((d) => !f.situacao || d.situacao === f.situacao)
    .filter((d) => !f.gravidade || d.divergencias.some((v) => v.gravidade === f.gravidade))
    .filter((d) => !f.tipo || d.divergencias.some((v) => v.tipo === f.tipo));
  const sentido = f.ordem?.startsWith("-") ? -1 : 1;
  const campo = (f.ordem ?? "gravidade").replace("-", "");
  filtrados.sort(
    (a, b) =>
      sentido *
        (campo === "emissao"
          ? a.emissao.localeCompare(b.emissao)
          : campo === "numero"
            ? a.numero.localeCompare(b.numero)
            : pesoDaGravidade(a) - pesoDaGravidade(b)) || a.numero.localeCompare(b.numero),
  );
  return paginar(filtrados, f.pagina ?? 1);
};

export const listarDivergencias = async (
  documentos: DocumentoAuditado[],
  f: FiltroDeDocumentos,
) => {
  const linhas: LinhaDeDivergencia[] = documentos
    .flatMap((documento) =>
      documento.divergencias.map((divergencia) => ({ divergencia, documento })),
    )
    .filter((l) => !f.gravidade || l.divergencia.gravidade === f.gravidade)
    .filter((l) => !f.tipo || l.divergencia.tipo === f.tipo);
  linhas.sort(
    (a, b) =>
      gravidades.indexOf(a.divergencia.gravidade) - gravidades.indexOf(b.divergencia.gravidade) ||
      a.documento.numero.localeCompare(b.documento.numero),
  );
  return paginar(linhas, f.pagina ?? 1);
};

export const obterDocumento = async (
  empresaId: string,
  auditoriaId: string,
  documentoId: string,
) =>
  doDaEmpresa(empresaId).some((a) => a.id === auditoriaId)
    ? (documentosDaAuditoria(auditoriaId).find((d) => d.id === documentoId) ?? null)
    : null;
