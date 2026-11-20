// DADOS ILUSTRATIVOS. O cronograma, as alíquotas de referência por UF e as reduções abaixo são
// inventados para o protótipo e NÃO foram conferidos contra a LC 214/2025 nem contra as tabelas da
// Receita. Têm o formato do que o motor devolverá; `calcularTransicao` faz as vezes do motor, que na
// integração responde por esta conta (decimal.js, ADR 0007, e as tabelas da Versão).
import type { AnoDaTransicao, EntradaDeTransicao, FaseDaTransicao, Transicao } from "../tipos";

export const ANO_INICIAL = 2026;
export const ANO_FINAL = 2033;

// Pontos-base de 100% = 10000; 9,00% = 900.
type Passo = {
  ano: number;
  fase: FaseDaTransicao;
  cbs: "teste" | "referencia";
  // IBS: até 2028 uma alíquota fixa de teste; depois, esta parte da referência da UF.
  ibsParte: bigint | "teste";
  // Quanto dos tributos atuais ainda existe.
  federais: bigint;
  subnacionais: bigint;
};

export const cronograma: Passo[] = [
  {
    ano: 2026,
    fase: "teste",
    cbs: "teste",
    ibsParte: "teste",
    federais: 10000n,
    subnacionais: 10000n,
  },
  {
    ano: 2027,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: "teste",
    federais: 0n,
    subnacionais: 10000n,
  },
  {
    ano: 2028,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: "teste",
    federais: 0n,
    subnacionais: 10000n,
  },
  {
    ano: 2029,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: 1000n,
    federais: 0n,
    subnacionais: 9000n,
  },
  {
    ano: 2030,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: 2000n,
    federais: 0n,
    subnacionais: 8000n,
  },
  {
    ano: 2031,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: 3000n,
    federais: 0n,
    subnacionais: 7000n,
  },
  {
    ano: 2032,
    fase: "transicao",
    cbs: "referencia",
    ibsParte: 4000n,
    federais: 0n,
    subnacionais: 6000n,
  },
  { ano: 2033, fase: "pleno", cbs: "referencia", ibsParte: 10000n, federais: 0n, subnacionais: 0n },
];

const CBS_REFERENCIA = 900n;
const CBS_TESTE = 90n;
const IBS_TESTE = 10n;

// Alíquota de referência do IBS por UF de destino, na Versão vigente (T-0043).
export const ibsReferenciaPorUf: Record<string, string> = {
  SP: "17.70",
  RJ: "17.60",
  MG: "17.90",
  PR: "17.50",
  SC: "17.40",
  RS: "17.80",
  BA: "17.80",
  PE: "17.30",
  GO: "17.50",
  DF: "17.70",
};
export const ufsDeDestino = Object.keys(ibsReferenciaPorUf);

// Redução que o cClassTrib dá a CBS e IBS, em %. Os códigos 9000xx são de exemplo.
export const reducaoPorCClassTrib: Record<string, string> = {
  "900004": "60.00",
  "900007": "30.00",
  "900011": "60.00",
  "900019": "30.00",
};
export const reducaoDoCClassTrib = (c: string) => reducaoPorCClassTrib[c] ?? "0.00";

// Texto decimal com até duas casas ("17.70", "9") em pontos-base (1770).
const emPontos = (t: string) => {
  const [i = "0", f = ""] = t.split(".");
  return BigInt(i || "0") * 100n + BigInt(f.padEnd(2, "0").slice(0, 2));
};
const emCentavos = (t: string) => {
  const [i = "0", f = ""] = t.split(".");
  return BigInt(i || "0") * 100n + BigInt(f.padEnd(2, "0").slice(0, 2));
};
const texto = (c: bigint) => {
  const s = c.toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};

// Divisão com arredondamento HALF_EVEN (um por número publicado, CODING_STANDARDS.md).
export const dividirHalfEven = (n: bigint, d: bigint) => {
  const q = n / d;
  const dobro = 2n * (n % d);
  return dobro > d || (dobro === d && q % 2n !== 0n) ? q + 1n : q;
};

export const calcularTransicao = (e: EntradaDeTransicao): Transicao => {
  const ibsRef = emPontos(e.ibsReferencia ?? ibsReferenciaPorUf[e.ufDestino] ?? "17.70");
  const federal = e.cargaAtual ? emPontos(e.cargaAtual.federal) : 0n;
  const subnacional = e.cargaAtual ? emPontos(e.cargaAtual.subnacional) : 0n;
  const linhas = e.linhas.map((l) => ({
    base: emCentavos(l.base),
    // A redução vale para CBS e IBS; a carga atual já é a efetiva informada.
    fator: 10000n - emPontos(l.reducao ?? "0"),
  }));
  const soma = (f: (l: { base: bigint; fator: bigint }) => bigint) =>
    linhas.reduce((s, l) => s + f(l), 0n);
  const base = soma((l) => l.base);
  // Um arredondamento por linha e por tributo: `parte` é a fração do tributo que ainda vale no ano.
  const sobreBase = (pontos: bigint, parte = 10000n) =>
    soma((l) => dividirHalfEven(l.base * pontos * parte, 100000000n));
  const sobreBaseReduzida = (pontos: bigint, parte = 10000n) =>
    soma((l) =>
      dividirHalfEven(dividirHalfEven(l.base * l.fator, 10000n) * pontos * parte, 100000000n),
    );

  const anos: AnoDaTransicao[] = cronograma.map((p) => {
    const cbs = sobreBaseReduzida(p.cbs === "teste" ? CBS_TESTE : CBS_REFERENCIA);
    const ibs =
      p.ibsParte === "teste" ? sobreBaseReduzida(IBS_TESTE) : sobreBaseReduzida(ibsRef, p.ibsParte);
    const federais = sobreBase(federal, p.federais);
    const subnacionais = sobreBase(subnacional, p.subnacionais);
    return {
      ano: p.ano,
      fase: p.fase,
      cbs: texto(cbs),
      ibs: texto(ibs),
      federais: texto(federais),
      subnacionais: texto(subnacionais),
      novos: texto(cbs + ibs),
      total: texto(cbs + ibs + federais + subnacionais),
    };
  });
  return {
    base: texto(base),
    ufDestino: e.ufDestino,
    aliquotas: { cbs: "9.00", ibs: texto(ibsRef) },
    cargaAtual: e.cargaAtual,
    antes: e.cargaAtual ? texto(sobreBase(federal) + sobreBase(subnacional)) : undefined,
    anos,
  };
};
