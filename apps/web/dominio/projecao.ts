// Porta de cálculo da transição para as telas que recalculam enquanto o contador edita (premissas da
// Simulação, Cenário, Projeção, Simulador público). Hoje chama a calculadora do protótipo; na integração
// vira uma chamada assíncrona ao motor pela API (com pausa na digitação), com a mesma entrada e saída.
import {
  ANO_FINAL,
  ANO_INICIAL,
  calcularTransicao,
  reducaoDoCClassTrib,
  ufsDeDestino,
} from "./ilustrativo/cronograma";
import type {
  AnoDaTransicao,
  Cenario,
  EntradaDeTransicao,
  ItemDoCenario,
  Simulacao,
  Transicao,
} from "./tipos";

export { ANO_FINAL, ANO_INICIAL, calcularTransicao, reducaoDoCClassTrib, ufsDeDestino };

// Valor anual do Item no Cenário: volume mensal vezes 12 vezes o valor unitário, em centavos exatos.
export const baseAnualDoItem = (i: Pick<ItemDoCenario, "valorUnitario" | "quantidadeMensal">) => {
  const [inteiro = "0", f = ""] = i.valorUnitario.replace(",", ".").split(".");
  const centavos = BigInt(inteiro || "0") * 100n + BigInt(f.padEnd(2, "0").slice(0, 2));
  const c = (centavos * BigInt(Math.max(0, Math.trunc(i.quantidadeMensal))) * 12n)
    .toString()
    .padStart(3, "0");
  return `${c.slice(0, -2)}.${c.slice(-2)}`;
};

export const entradaDoCenario = (
  c: Pick<Cenario, "itens" | "ufDestino" | "cargaAtual">,
): EntradaDeTransicao => ({
  linhas: c.itens.map((i) => ({
    base: baseAnualDoItem(i),
    reducao: reducaoDoCClassTrib(i.cClassTrib),
  })),
  ufDestino: c.ufDestino,
  cargaAtual: c.cargaAtual,
});

// A operação de uma Simulação repetida em cada ano, sem correção de valores.
export const entradaDaSimulacao = (
  s: Simulacao,
  cargaAtual: EntradaDeTransicao["cargaAtual"],
): EntradaDeTransicao => ({
  linhas: s.itens.map((i) => {
    const c = (BigInt(i.valor.replace(".", "")) * BigInt(i.quantidade)).toString().padStart(3, "0");
    return { base: `${c.slice(0, -2)}.${c.slice(-2)}`, reducao: reducaoDoCClassTrib(i.cClassTrib) };
  }),
  ufDestino: s.uf,
  cargaAtual,
  // Simulação feita numa Versão anterior (T-0042) usa a referência de IBS dela, não a vigente.
  ibsReferencia: s.versao.id === "T-0042" ? "18.00" : undefined,
});

// ---- Leitura dos resultados --------------------------------------------------------------------

const c = (t: string) => BigInt(t.replace(".", ""));
export const emTexto = (n: bigint) => {
  const s = (n < 0n ? -n : n).toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};

export const somaDeTextos = (...v: string[]) => emTexto(v.reduce((s, t) => s + c(t), 0n));

// Diferença `depois` menos `antes`, com o sentido, e a variação em pontos-base do `antes` (null quando
// o `antes` é zero).
export const variacao = (depois: string, antes: string) => {
  const d = c(depois) - c(antes);
  const pb = c(antes) === 0n ? null : (d * 10000n) / c(antes);
  return {
    valor: emTexto(d),
    sentido: (d === 0n ? 0 : d > 0n ? 1 : -1) as -1 | 0 | 1,
    // "12.3" para 12,3%
    percentual:
      pb === null
        ? null
        : `${(pb < 0n ? -pb : pb) / 100n}.${((pb < 0n ? -pb : pb) % 100n).toString().padStart(2, "0").slice(0, 1)}`,
  };
};

export const anoDe = (t: Transicao, ano: number) =>
  t.anos.find((a) => a.ano === ano) as AnoDaTransicao;
export const rotuloDaFase = (f: AnoDaTransicao["fase"]) =>
  f === "teste" ? "teste" : f === "pleno" ? "regime pleno" : "transição";

// "9,25" ou "9.25" vira "9.25"; fora de 0 a 100 ou com mais de duas casas, nulo.
export const lerPercentual = (t: string) => {
  const n = t.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(n) || Number(n) > 100) return null;
  const [i = "0", f = ""] = n.split(".");
  return `${Number(i)}.${f.padEnd(2, "0")}`;
};
