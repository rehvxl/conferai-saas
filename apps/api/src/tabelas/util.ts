/** Texto normalizado para busca case-insensitive sem acento. */
export const normalizarBusca = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Escapa curingas do LIKE/ILIKE com `ESCAPE '\'` (ordem: `\` primeiro). */
export const escaparLike = (texto: string) =>
  texto.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");

/** Padrão `%termo%` já normalizado e escapado para LIKE/ILIKE. */
export const padraoBuscaLike = (busca: string) => `%${escaparLike(normalizarBusca(busca))}%`;

export const rotuloVersao = (sequencia: number) => `Versão ${String(sequencia).padStart(2, "0")}`;
