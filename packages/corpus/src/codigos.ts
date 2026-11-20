const ncm = /\b(\d{4}\.\d{2}\.\d{2})\b/g;
const ncmSemPonto = /\b(\d{8})\b/g;
const cClassTrib = /\b(\d{6})\b/g;

const filtrarCclassTrib = (achados: string[]): string[] => {
  const unicos = [...new Set(achados)];
  return unicos.filter((c) => {
    const n = Number(c);
    return n >= 100_000 && n <= 999_999;
  });
};

const normalizarNcm = (bruto: string): string | null => {
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(bruto)) return bruto;
  if (/^\d{8}$/.test(bruto)) {
    return `${bruto.slice(0, 4)}.${bruto.slice(4, 6)}.${bruto.slice(6, 8)}`;
  }
  return null;
};

/** Extrai NCM e cClassTrib citados no trecho, com prefixo discriminador. */
export const extrairCodigosDoTexto = (texto: string): string[] => {
  const codigos = new Set<string>();

  for (const m of texto.matchAll(ncm)) {
    const n = normalizarNcm(m[1] ?? "");
    if (n) codigos.add(`NCM:${n}`);
  }

  for (const m of texto.matchAll(ncmSemPonto)) {
    if ((m[1]?.length ?? 0) !== 8) continue;
    if (m.index !== undefined && texto[m.index - 1] === ".") continue;
    const n = normalizarNcm(m[1] ?? "");
    if (n) codigos.add(`NCM:${n}`);
  }

  for (const c of filtrarCclassTrib([...texto.matchAll(cClassTrib)].map((m) => m[1] ?? ""))) {
    codigos.add(`cClassTrib:${c}`);
  }

  return [...codigos].sort();
};
