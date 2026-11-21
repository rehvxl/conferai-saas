import { segmentarTexto } from "@conferai/corpus";
import { expect, it } from "vitest";

// Uma quebra de linha que deixa "Anexo I desta Lei..." no começo da linha não é título de anexo: o art. 125
// tem de ficar inteiro, e o ANEXO I de verdade (em maiúsculas) continua abrindo o anexo.
it("não corta o artigo quando a linha começa com a menção a um anexo", () => {
  const texto = [
    "Art. 125. Ficam reduzidas a zero as alíquotas do IBS e da CBS incidentes sobre",
    "as vendas de produtos destinados à alimentação humana relacionados no",
    "Anexo I desta Lei Complementar, com a especificação das respectivas",
    "classificações da NCM/SH.",
    "Art. 126. Ficam instituídos regimes diferenciados.",
    "ANEXO I",
    "PRODUTOS DESTINADOS À ALIMENTAÇÃO HUMANA",
  ].join("\n");
  const blocos = segmentarTexto(
    {
      id: "t",
      titulo: "t",
      tipo: "lei",
      norma: "LC 214/2025",
      url: "",
      formato: "texto",
      segmentador: "lei",
    } as never,
    texto,
  );
  const art125 = blocos.find((b) => b.referencia.artigo === 125);
  expect(art125?.texto).toContain("Anexo I desta Lei Complementar");
  expect(art125?.texto).toContain("classificações da NCM/SH.");
  expect(
    blocos.some((b) => b.referencia.anexo === "I" && b.texto.includes("PRODUTOS DESTINADOS")),
  ).toBe(true);
});

it("tira o rótulo e o nome de capítulo e de seção do fim do artigo anterior", () => {
  const texto = [
    "Art. 136. Ficam reduzidas em 60% as alíquotas relacionadas no Anexo VIII.",
    "Seção IX",
    "Dos Produtos Agropecuários In Natura",
    "Art. 137. Ficam reduzidas as alíquotas dos produtos in natura.",
    "CAPÍTULO II",
    "DA CESTA BÁSICA NACIONAL DE ALIMENTOS",
    "Art. 138. Texto do artigo.",
  ].join("\n");
  const blocos = segmentarTexto(
    {
      id: "t",
      titulo: "t",
      tipo: "lei",
      norma: "LC 214/2025",
      url: "",
      formato: "texto",
      segmentador: "lei",
    } as never,
    texto,
  );
  const de = (n: number) => blocos.find((b) => b.referencia.artigo === n)?.texto ?? "";
  expect(de(136)).not.toMatch(/Seção|Agropecuários/);
  expect(de(137)).not.toMatch(/CAPÍTULO|CESTA/);
  expect(de(138)).toBe("Texto do artigo.");
  expect(blocos.some((b) => /Dos Produtos|DA CESTA/.test(b.texto))).toBe(false);
});
