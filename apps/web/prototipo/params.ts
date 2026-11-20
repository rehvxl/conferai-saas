// Estado na URL (arquitetura de informação, 5.1): leitura e escrita dos parâmetros de busca. Defaults
// ficam fora da URL; parâmetro inválido é ignorado, nunca erro de página.
export type Param = string | string[] | undefined;
export type Params = Record<string, Param>;

export const um = (p: Param) => (Array.isArray(p) ? p[0] : p);
export const lista = (p: Param) =>
  (um(p) ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export const inteiro = (p: Param, padrao = 1) => {
  const n = Number(um(p));
  return Number.isInteger(n) && n >= 1 ? n : padrao;
};

export const montarUrl = (
  base: string,
  atual: Params,
  mudar: Record<string, string | number | undefined | null>,
) => {
  const q = new URLSearchParams();
  const todos = { ...atual, ...mudar };
  for (const [k, v] of Object.entries(todos)) {
    const valor = Array.isArray(v) ? v[0] : v;
    if (valor === undefined || valor === null || valor === "") continue;
    q.set(k, String(valor));
  }
  const s = q.toString();
  return s ? `${base}?${s}` : base;
};
