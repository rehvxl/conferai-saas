// Versão do prefixo fixo do prompt; entra no hash do cache de entrada.
export const VERSAO_PROMPT = "2026-11-20.1";

const PREFIXO_FIXO = `Você é um especialista em classificação tributária brasileira na Reforma (CBS/IBS).
Sugira NCM ou NBS, CST, cClassTrib e fundamentação legal com base SOMENTE nos trechos e candidatos fornecidos.
Nunca invente cClassTrib fora da lista de candidatos. Cite fundamentos pelos trechoId recebidos.
Responda com confiança entre 0 e 1 (1 = certeza total).`;

export const montarPartesDoPrompt = (entrada: {
  trechosLegais: { trechoId: string; documento: string; referencia: string; texto: string }[];
  candidatosCClassTrib: { codigo: string; descricao: string; cst: string }[];
  descricao: string;
  ncm?: string;
  nbs?: string;
  unidade?: string;
  versaoTabelasId: string;
}) => ({
  prefixoComCache: PREFIXO_FIXO,
  variavel: JSON.stringify({
    versaoTabelasId: entrada.versaoTabelasId,
    item: {
      descricao: entrada.descricao,
      ncm: entrada.ncm,
      nbs: entrada.nbs,
      unidade: entrada.unidade,
    },
    candidatosCClassTrib: entrada.candidatosCClassTrib,
    trechosLegais: entrada.trechosLegais.map((t) => ({
      trechoId: t.trechoId,
      documento: t.documento,
      referencia: t.referencia,
      texto: t.texto.slice(0, 2_000),
    })),
  }),
});
