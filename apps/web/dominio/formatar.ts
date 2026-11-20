// Formatação de texto decimal sem passar por `number`: a precisão é do motor, não da tela.

const agrupar = (inteiro: string) => inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// "1250.5" -> "1.250,50". Duas casas, como os valores publicados (ADR 0007).
export const formatarDecimal = (texto: string, casas = 2) => {
  const [i = "0", f = ""] = texto.split(".");
  return `${agrupar(i)},${f.padEnd(casas, "0").slice(0, casas)}`;
};

export const formatarMoeda = (texto: string) => `R$ ${formatarDecimal(texto)}`;

// "9.0000" -> "9,0000%".
export const formatarPercentual = (texto: string) => `${formatarDecimal(texto, 4)}%`;

// Datas civis ISO (AAAA-MM-DD) viram DD/MM/AAAA na tela; a URL e o banco guardam a ISO.
export const formatarData = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
};

// Instante ISO (UTC) vira a data civil de Brasília (AAAA-MM-DD), a que o contador enxerga.
export const dataCivilDe = (instanteIso: string) =>
  new Date(instanteIso).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

export const formatarInteiro = (n: number) => agrupar(String(n));

// Diferença entre dois valores decimais em texto ("1.80" menos "2.00"), sem `number`, em centavos.
export const diferencaDecimal = (depois: string, antes: string) => {
  const c = (t: string) => BigInt(t.replace(".", ""));
  const d = c(depois) - c(antes);
  const abs = (d < 0n ? -d : d).toString().padStart(3, "0");
  return {
    texto: `${abs.slice(0, -2)}.${abs.slice(-2)}`,
    sentido: d === 0n ? 0 : d > 0n ? 1 : -1,
  } as const;
};

// Código fiscal como a pessoa o lê: NCM 0101.21.00 e NBS 1.0101.10.00. A API e a URL guardam só os
// dígitos; outros comprimentos (capítulos, posições) e as demais tabelas ficam como vêm.
export const formatarCodigo = (tabela: string, codigo: string) => {
  if (tabela === "ncm" && /^\d{8}$/.test(codigo)) {
    return `${codigo.slice(0, 4)}.${codigo.slice(4, 6)}.${codigo.slice(6)}`;
  }
  if (tabela === "nbs" && /^\d{9}$/.test(codigo)) {
    return `${codigo[0]}.${codigo.slice(1, 5)}.${codigo.slice(5, 7)}.${codigo.slice(7)}`;
  }
  return codigo;
};
