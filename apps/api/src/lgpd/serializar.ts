// Converte linhas do banco para JSON sem surpresas de `Date` ou `Decimal`.
export const serializarValor = (valor: unknown): unknown => {
  if (valor == null || typeof valor !== "object") return valor;
  if (valor instanceof Date) return valor.toISOString();
  if (Array.isArray(valor)) return valor.map(serializarValor);
  const saida: Record<string, unknown> = {};
  for (const [chave, v] of Object.entries(valor as Record<string, unknown>)) {
    saida[chave] =
      typeof v === "object" &&
      v !== null &&
      "toFixed" in v &&
      typeof (v as { toFixed: unknown }).toFixed === "function"
        ? String(v)
        : serializarValor(v);
  }
  return saida;
};

export const serializarLinhas = <T extends Record<string, unknown>>(linhas: T[]) =>
  linhas.map((l) => serializarValor(l) as T);
