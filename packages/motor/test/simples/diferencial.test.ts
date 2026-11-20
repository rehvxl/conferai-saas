import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import type { CasoComResposta } from "../../oraculo/simples/casos.ts";
import { esperadoDoJar, obtidoDoMotor } from "../../oraculo/simples/comparar.ts";
import { consultarClassificacao, type TabelasSimples } from "../../src/index.ts";

/** JSON com as chaves em ordem alfabética: a ordem das propriedades do JAR não importa. */
const canonico = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) =>
    x !== null && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)),
        )
      : x,
  );

const RAIZ = resolve(import.meta.dirname, "../../.oraculo");

// A segunda bateria roda sobre o banco com vigências alteradas (oraculo/simples/alteracoes.sql).
it.each(["simples", "simples-alterado"])(
  "o motor do Simples responde a cada caso como o JAR oficial (%s)",
  (pasta) => {
    const DIR = resolve(RAIZ, pasta);
    if (!existsSync(resolve(DIR, "casos.json"))) {
      throw new Error("Sem bateria: rode `pnpm --filter @conferai/motor oraculo:simples` antes.");
    }
    const tabelas = JSON.parse(
      readFileSync(resolve(DIR, "tabelas.json"), "utf8"),
    ) as TabelasSimples;
    const casos = JSON.parse(readFileSync(resolve(DIR, "casos.json"), "utf8")) as CasoComResposta[];
    expect(casos.length).toBeGreaterThan(0);

    const divergencias: string[] = [];
    for (const [i, caso] of casos.entries()) {
      const esperado = esperadoDoJar(caso);
      let obtido: ReturnType<typeof obtidoDoMotor>;
      try {
        obtido = obtidoDoMotor(caso, tabelas);
      } catch (e) {
        divergencias.push(
          `#${i}: motor lançou ${(e as Error).stack}\ncaso: ${JSON.stringify(caso)}`,
        );
        continue;
      }
      if (esperado.status >= 500) {
        divergencias.push(
          `#${i}: JAR respondeu ${esperado.status} (bug do gerador)\ncaso: ${JSON.stringify(caso)}`,
        );
      } else if (canonico(esperado) !== canonico(obtido)) {
        divergencias.push(
          `#${i}\ncaso: ${JSON.stringify(caso)}\nesperado (JAR): ${canonico(esperado)}\nobtido (motor): ${canonico(obtido)}`,
        );
      }
    }

    // A consulta de classificação por data tem de dar o mesmo tpRBSN e a mesma descrição que o JAR calculou.
    for (const [i, caso] of casos.entries()) {
      if (caso.tipo !== "calculo" || caso.resposta.status !== 200) continue;
      const { operacao } = caso;
      const tpDoc = Number(operacao.tpDoc);
      const vocabulario = tabelas.tiposDfeCalculo.find(
        (c) => tabelas.tiposDfe.find((d) => d.id === c.tipoDfeId)?.tipo === tpDoc,
      )?.vocabulario;
      const objetos = (
        caso.resposta.corpo as {
          objetos: { nObj: number; tribCalc?: { tpRBSN: number; tpRBSNDescricao: string } }[];
        }
      ).objetos;
      for (const objeto of objetos) {
        const itens = (operacao.itens ?? []).filter((it) => it?.numero === objeto.nObj);
        const classe = itens[0]?.cClassTrib;
        if (!objeto.tribCalc || itens.length !== 1 || !classe || !operacao.data) continue;
        const c = consultarClassificacao(
          classe.trim(),
          operacao.data.trim(),
          { tpDoc, vocabulario },
          tabelas,
        );
        if (
          c?.tipoReceitaBruta?.codigo !== objeto.tribCalc.tpRBSN ||
          c.tipoReceitaBruta.descricao !== objeto.tribCalc.tpRBSNDescricao
        ) {
          divergencias.push(
            `#${i}: consulta de classificação ${classe} diverge do JAR: ${JSON.stringify(c)} × ${JSON.stringify(objeto.tribCalc)}`,
          );
        }
      }
    }
    expect(
      divergencias.length,
      `${divergencias.length} divergências de ${casos.length}\n\n${divergencias.slice(0, 3).join("\n\n")}`,
    ).toBe(0);
  },
);
