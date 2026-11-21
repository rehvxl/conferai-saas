import type { Simulacao } from "@conferai/contratos";

export type ContextoExportacao = {
  escritorio: { nome: string; crc: string | null };
  empresa: {
    razaoSocial: string;
    cnpj: string;
    municipio: string;
    uf: string;
  };
  simulacao: Simulacao;
};

export const slugArquivo = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "empresa";

export const nomeBaseExportacao = (ctx: ContextoExportacao) =>
  `simulacao-${ctx.simulacao.numero}-${slugArquivo(ctx.empresa.razaoSocial)}`;

export const dataCivilBr = (iso: string) => {
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
};

export const FRASE_RESPONSABILIDADE =
  "A Classificação sugerida é uma proposta. A decisão e a responsabilidade por ela são do profissional que a confirma.";

export const AVISO_CLASSIFICACAO_NAO_CONFIRMADA =
  "Esta Simulação usou Classificação não confirmada.";
