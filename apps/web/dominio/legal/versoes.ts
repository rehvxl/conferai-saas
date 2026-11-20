// Versões vigentes dos documentos legais. São as mesmas variáveis que a API lê (`TERMOS_USO_VERSAO` e
// `POLITICA_PRIVACIDADE_VERSAO`, padrão "1"): a página mostra a versão que a Conta aceita no cadastro.
// Ao mudar o texto, suba a versão nas duas pontas e a data abaixo; a Conta aceita de novo (história 11).
export const versaoDosTermos = () => process.env.TERMOS_USO_VERSAO ?? "1";
export const versaoDaPolitica = () => process.env.POLITICA_PRIVACIDADE_VERSAO ?? "1";

// Data de vigência do texto atual (AAAA-MM-DD).
export const VIGENTE_DESDE = "2026-11-20";
