// Conta ilustrativa da Simulação (M6), só para o protótipo mostrar a forma do resultado: pontos-base e
// inteiros, sem `number` de dinheiro, com arredondamento HALF_EVEN uma vez por valor publicado, como
// manda a política numérica (ADR 0007). O app real chama o pacote `motor`, embarcado, com as tabelas
// da Versão baixada; nada daqui é cálculo de tributo.
export const emCentavos = (texto: string): bigint | null => {
  const t = texto.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [i = "0", f = ""] = t.split(".");
  return BigInt(i) * 100n + BigInt(f.padEnd(2, "0"));
};

export const aplicarBps = (centavos: bigint, bps: bigint): bigint => {
  const n = centavos * bps;
  const q = n / 10000n;
  const dobro = (n % 10000n) * 2n;
  return dobro > 10000n || (dobro === 10000n && q % 2n === 1n) ? q + 1n : q;
};

const agrupar = (i: string) => i.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const moeda = (c: bigint) => {
  const s = c.toString().padStart(3, "0");
  return `R$ ${agrupar(s.slice(0, -2))},${s.slice(-2)}`;
};
export const percentual = (bps: number) =>
  `${Math.floor(bps / 100)},${String(bps % 100).padStart(2, "0")}00%`;
