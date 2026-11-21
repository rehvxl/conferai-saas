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
