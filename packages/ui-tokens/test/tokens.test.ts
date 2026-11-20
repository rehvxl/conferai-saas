import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gerarTokensCss } from "../src/css";
import { cores, gerarTailwindCss, razao, verificar } from "../src/index";
import { nativewind } from "../src/nativewind";
import { tamanhos } from "../src/tipografia";

const temas = ["claro", "escuro"] as const;
const lerArquivo = (nome: string) => readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");

describe("contraste WCAG 2.2 AA", () => {
  it("calcula a razão como o WCAG", () => {
    expect(razao("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(razao("#767676", "#ffffff")).toBeGreaterThan(4.5);
    expect(razao("#777777", "#ffffff")).toBeLessThan(4.5);
  });

  for (const tema of temas) {
    const resultados = verificar(tema);
    it(`${tema}: confere pares de texto, componente, foco e gráfico`, () => {
      expect(resultados.length).toBeGreaterThan(40);
    });
    for (const r of resultados) {
      it(`${tema}: ${r.id} >= ${r.minimo}:1`, () => {
        expect(r.razao, `${r.fgHex} sobre ${r.bgHex}`).toBeGreaterThanOrEqual(r.minimo);
      });
    }
  }
});

describe("decisões do Douglas na issue #12", () => {
  it("divergência e erro são magenta, não carmim nem o tijolo da marca", () => {
    expect(cores.claro.estado.divergente.texto).toBe("#8a1c6e");
    expect(cores.escuro.estado.divergente.texto).toBe("#f0a0d8");
    expect(cores.claro.erro).toEqual(cores.claro.estado.divergente);
  });

  for (const tema of temas) {
    it(`${tema}: o tijolo da marca não é cor de ação nem de estado`, () => {
      const c = cores[tema];
      const usadas = [
        c.acao.fundo,
        c.acao.texto,
        c.nota,
        c.foco,
        ...Object.values(c.estado).flatMap((e) => [e.texto, e.fundo]),
      ];
      expect(usadas).not.toContain(c.marca);
    });
  }
});

describe("tokens", () => {
  it("toda cor é #rrggbb em minúsculas", () => {
    const todas = JSON.stringify(cores).match(/"#[^"]*"/g) ?? [];
    for (const c of todas) expect(c).toMatch(/^"#[0-9a-f]{6}"$/);
  });

  it("nenhum tamanho de texto abaixo de 14 px", () => {
    for (const v of Object.values(tamanhos)) expect(v * 16).toBeGreaterThanOrEqual(14);
  });

  it("tokens.css e tailwind.css estão em dia com src/ (rode `pnpm --filter @conferai/ui-tokens gerar`)", () => {
    expect(lerArquivo("tokens.css")).toBe(gerarTokensCss());
    expect(lerArquivo("tailwind.css")).toBe(gerarTailwindCss());
  });

  it("todo nome de propriedade CSS é válido (ponto no nome faz o Next recusar o arquivo)", () => {
    const nomes = [...gerarTokensCss().matchAll(/^\s*(--[^:\s]+):/gm)].map((m) => m[1]);
    expect(nomes.length).toBeGreaterThan(50);
    for (const nome of nomes) expect(nome).toMatch(/^--[a-z0-9-]+$/);
  });

  it("o CSS cobre os dois temas, o forçado e o do sistema, e prefers-reduced-motion", () => {
    const css = gerarTokensCss();
    expect(css).toContain('[data-tema="escuro"]');
    expect(css).toContain("prefers-color-scheme: dark");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });

  it("o formato NativeWind tem as mesmas cores dos dois temas", () => {
    expect(nativewind.vars.claro["--cor-papel"]).toBe(cores.claro.papel);
    expect(nativewind.vars.escuro["--cor-estado-divergente-texto"]).toBe("#f0a0d8");
    expect(nativewind.tailwind.colors["estado-a-revisar-fundo"]).toBe(
      "var(--cor-estado-a-revisar-fundo)",
    );
  });
});
