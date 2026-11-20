import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import {
  type CasoComEsperado,
  ehRecusa,
  paraSaida,
  RECUSA_NAO_IMPLEMENTADO,
} from "../oraculo/comparar.ts";
import { type ModelosMemoria, textoCbsIbs, textoIs } from "../oraculo/memoria.ts";
import {
  CalculoForaDoEscopo,
  calcularTributos,
  EntradaRecusada,
  formatarMoeda,
  type MemoriaTributo,
  type TabelasCbsIbs,
} from "../src/index.ts";

const DIR = resolve(import.meta.dirname, "../.oraculo");

const vigente = (v: { inicioVigencia: string; fimVigencia: string | null }, data: string) =>
  v.inicioVigencia <= data && (v.fimVigencia === null || v.fimVigencia >= data);

/** Tratamento que de fato calcula (o da tributação regular, na suspensão). Independente do motor. */
function tratamentoQueCalcula(tabelas: TabelasCbsIbs, caso: CasoComEsperado["entrada"]) {
  // O mesmo código existe para o IBS/CBS e para o Imposto Seletivo: vale o vinculado à CBS.
  const deCbs = (c: TabelasCbsIbs["classificacoes"][number]) =>
    vigente(c, caso.data) &&
    tabelas.tributos.some((t) => t.id === 2 && vigente(t, caso.data)) &&
    tabelas.situacoes.some(
      (s) =>
        s.id === c.situacaoId &&
        vigente(s, caso.data) &&
        tabelas.tributosSituacoes.some(
          (ts) => ts.situacaoId === s.id && ts.tributoId === 2 && vigente(ts, caso.data),
        ),
    );
  const classificacao = (codigo: string) =>
    tabelas.classificacoes.find((c) => c.codigo === codigo && deCbs(c));
  const item = classificacao(caso.cClassTrib);
  const vinculo = (id: number | undefined) =>
    tabelas.tratamentosClassificacoes.find(
      (v) => v.classificacaoId === id && vigente(v, caso.data),
    );
  const tratamento = (id: number | undefined) => tabelas.tratamentos.find((t) => t.id === id);
  const doItem = tratamento(vinculo(item?.id)?.tratamentoId);
  const regular = caso.tributacaoRegular
    ? classificacao(caso.tributacaoRegular.cClassTrib)
    : undefined;
  const usado = doItem?.exigeGrupoDesoneracao ? regular : item;
  return tratamento(vinculo(usado?.id)?.tratamentoId);
}

const CAMPO = {
  aliquota: "expressaoAliquota",
  aliquotaEfetiva: "expressaoAliquotaEfetiva",
  baseCalculo: "expressaoBaseCalculo",
  tributoCalculado: "expressaoTributoCalculado",
  percentualDiferimento: "expressaoPercentualDiferimento",
  valorDiferimento: "expressaoValorDiferimento",
  tributoDevido: "expressaoTributoDevido",
} as const;

function passosDivergem(
  memoria: MemoriaTributo,
  tratamento: NonNullable<ReturnType<typeof tratamentoQueCalcula>> | undefined,
): string | null {
  if (!tratamento) return "tratamento de cálculo não encontrado nas tabelas";
  for (const passo of memoria.passos) {
    const expressao = tratamento[CAMPO[passo.passo]];
    if (passo.expressao !== expressao)
      return `passo ${passo.passo}: "${passo.expressao}" × "${expressao}"`;
  }
  const base = memoria.passos.find((p) => p.passo === "baseCalculo");
  if (base && base.resultado !== formatarMoeda(memoria.baseCalculo))
    return "passo da base não publica o mesmo valor da memória";
  return null;
}

// Teste diferencial (ADR 0001): cada caso gerado das tabelas oficiais passa pelo motor em TypeScript e
// pelo JAR oficial; qualquer diferença falha o build mostrando entrada, esperado (JAR) e obtido (motor).
it("o motor dá o mesmo resultado que o JAR oficial em toda a bateria", () => {
  if (
    !existsSync(resolve(DIR, "casos.json")) ||
    !existsSync(resolve(DIR, "memoria-modelos.json"))
  ) {
    throw new Error("Bateria ausente. Rode antes: pnpm --filter @conferai/motor oraculo");
  }
  const tabelas = JSON.parse(readFileSync(resolve(DIR, "tabelas.json"), "utf8")) as TabelasCbsIbs;
  const modelos = JSON.parse(
    readFileSync(resolve(DIR, "memoria-modelos.json"), "utf8"),
  ) as ModelosMemoria;
  const casos = JSON.parse(readFileSync(resolve(DIR, "casos.json"), "utf8")) as CasoComEsperado[];
  expect(casos.length).toBeGreaterThan(1000);
  const esperados = casos.map((c) => c.esperado);
  const calculos = esperados.filter(
    (e): e is Exclude<typeof e, null | string | { status: number }> =>
      !!e && typeof e === "object" && "vBC" in e,
  );
  expect(calculos.filter((e) => e.cbs.dif).length).toBeGreaterThan(0);
  expect(calculos.filter((e) => e.tribRegular).length).toBeGreaterThan(0);
  expect(calculos.filter((e) => e.tribRegular && e.compraGov).length).toBeGreaterThan(0);
  expect(calculos.filter((e) => e.impostoSeletivo).length).toBeGreaterThan(0);
  expect(
    calculos.filter((e) => e.impostoSeletivo?.pIS && e.impostoSeletivo.adRem).length,
  ).toBeGreaterThan(0);
  expect(
    esperados.some(
      (e) =>
        ehRecusa(e) && e.mensagem.includes("ainda não possui tratamento tributário implementado"),
    ),
  ).toBe(true);
  expect(
    esperados.some((e) => ehRecusa(e) && e.mensagem.includes("Não é permitido informar NCM e NBS")),
  ).toBe(true);
  expect(
    esperados.some(
      (e) => ehRecusa(e) && e.mensagem.includes("não vinculada ao tipo de documento fiscal"),
    ),
  ).toBe(true);
  expect(
    casos.some(
      (c) =>
        c.entrada.tpDoc !== undefined &&
        !!c.esperado &&
        typeof c.esperado === "object" &&
        "vBC" in c.esperado,
    ),
  ).toBe(true);

  const divergencias: string[] = [];
  for (const caso of casos) {
    let obtido: unknown;
    let memoriaMotor: ReturnType<typeof calcularTributos> extends infer R
      ? R extends { memoriaCalculo: infer M }
        ? M
        : null
      : null = null;
    try {
      const r = calcularTributos(caso.entrada, tabelas);
      obtido = r && paraSaida(r);
      memoriaMotor = r?.memoriaCalculo ?? null;
    } catch (e) {
      if (e instanceof EntradaRecusada) obtido = { status: e.status, mensagem: e.message };
      else if (e instanceof CalculoForaDoEscopo) obtido = RECUSA_NAO_IMPLEMENTADO;
      else obtido = `erro: ${e instanceof Error ? e.message : e}`;
    }
    if (JSON.stringify(obtido) !== JSON.stringify(caso.esperado)) {
      divergencias.push(
        `caso ${caso.id}\n  entrada:  ${JSON.stringify(caso.entrada)}\n  esperado: ${JSON.stringify(caso.esperado)}\n  obtido:   ${JSON.stringify(obtido)}`,
      );
      continue;
    }
    if (
      !caso.memoria ||
      !memoriaMotor ||
      !caso.esperado ||
      typeof caso.esperado !== "object" ||
      !("vBC" in caso.esperado)
    )
      continue;
    const tratamentoId = tabelas.tratamentosClassificacoes.find(
      (v) => v.classificacaoId === memoriaMotor.classificacaoId && vigente(v, caso.entrada.data),
    )?.tratamentoId;
    const textos = {
      cbs: textoCbsIbs(
        modelos,
        memoriaMotor.classificacaoId,
        tratamentoId,
        caso.entrada.data,
        memoriaMotor.cbs,
        memoriaMotor.quantidade,
        memoriaMotor.unidade,
      ),
      ibsUF: textoCbsIbs(
        modelos,
        memoriaMotor.classificacaoId,
        tratamentoId,
        caso.entrada.data,
        memoriaMotor.ibsEstadual,
        memoriaMotor.quantidade,
        memoriaMotor.unidade,
      ),
      ibsMun: textoCbsIbs(
        modelos,
        memoriaMotor.classificacaoId,
        tratamentoId,
        caso.entrada.data,
        memoriaMotor.ibsMunicipal,
        memoriaMotor.quantidade,
        memoriaMotor.unidade,
      ),
      is: memoriaMotor.impostoSeletivo
        ? textoIs(
            modelos,
            tabelas.tratamentosClassificacoes.find(
              (v) =>
                v.classificacaoId === memoriaMotor.impostoSeletivo?.classificacaoId &&
                vigente(v, caso.entrada.data),
            )?.tratamentoId,
            caso.entrada.data,
            memoriaMotor.impostoSeletivo,
          )
        : null,
    };
    const passo = passosDivergem(memoriaMotor.cbs, tratamentoQueCalcula(tabelas, caso.entrada));
    if (
      memoriaMotor.versaoTabelas !== caso.memoria.versaoTabelas ||
      textos.cbs !== caso.memoria.cbs ||
      textos.ibsUF !== caso.memoria.ibsUF ||
      textos.ibsMun !== caso.memoria.ibsMun ||
      textos.is !== caso.memoria.impostoSeletivo ||
      passo
    ) {
      divergencias.push(
        `caso ${caso.id} memória\n  versão: ${memoriaMotor.versaoTabelas} × ${caso.memoria.versaoTabelas}\n  passo: ${passo ?? "ok"}\n  cbs JAR: ${caso.memoria.cbs}\n  cbs motor: ${textos.cbs}`,
      );
    }
  }
  expect(
    divergencias,
    `${divergencias.length} de ${casos.length} casos divergem do JAR:\n${divergencias.slice(0, 8).join("\n")}`,
  ).toEqual([]);
});
