// Um documento legal é dado, não JSX: o texto fica fácil de revisar (por advogado) e de versionar. Dentro
// de um parágrafo, `[texto](/rota)` vira link interno e `[razão social]`, `[CNPJ/CPF]`, `[contato]` e
// `[foro]` viram campo a preencher, em destaque, para ninguém publicar sem completar.
export type Bloco =
  | string
  | { lista: string[] }
  | { tabela: { colunas: string[]; linhas: string[][] } };

export type SecaoLegal = { id: string; titulo: string; blocos: Bloco[] };

export type DocumentoLegal = {
  titulo: string;
  resumo: string;
  secoes: SecaoLegal[];
};
