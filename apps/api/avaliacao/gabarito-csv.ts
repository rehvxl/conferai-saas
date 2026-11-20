import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import type { CasoGabarito } from "./tipos.ts";

const normalizarCodigo = (valor: string | undefined, tipo: "mercadoria" | "servico") => {
  const bruto = (valor ?? "").replace(/\D/g, "");
  if (!bruto) return undefined;
  if (tipo === "servico") return bruto.length === 9 ? bruto : bruto.padStart(9, "0").slice(-9);
  return bruto.length === 8 ? bruto : bruto.padStart(8, "0").slice(-8);
};

type LinhaCsv = Record<string, string | undefined>;

const coluna = (linha: LinhaCsv, ...nomes: string[]) => {
  for (const nome of nomes) {
    const v = linha[nome];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return undefined;
};

export const carregarGabaritoCsv = (caminho: string): CasoGabarito[] => {
  const texto = readFileSync(caminho, "utf8");
  const linhas = parse(texto, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  }) as LinhaCsv[];

  return linhas.map((linha, indice) => {
    const descricao = coluna(linha, "descricao", "descrição", "Descricao", "Descrição");
    if (!descricao) throw new Error(`Linha ${indice + 2}: falta a coluna descricao.`);
    const ncm = coluna(linha, "ncm", "NCM");
    const nbs = coluna(linha, "nbs", "NBS");
    const tipo: "mercadoria" | "servico" = nbs && !ncm ? "servico" : "mercadoria";
    const codigo = normalizarCodigo(ncm ?? nbs, tipo);
    const cClassTrib = coluna(linha, "cClassTrib", "c_class_trib", "cclasstrib");
    const cst = coluna(linha, "cst", "CST");
    if (!cClassTrib || !cst)
      throw new Error(`Linha ${indice + 2}: informe cClassTrib e CST esperados.`);

    return {
      id: `csv-${indice + 1}`,
      entrada: {
        descricao,
        tipo,
        ...(codigo ? { codigo } : {}),
        unidade: coluna(linha, "unidade", "Unidade") ?? "UN",
      },
      esperado: {
        cClassTrib: cClassTrib.replace(/\D/g, "").padStart(6, "0").slice(-6),
        cst: cst.replace(/\D/g, "").padStart(3, "0").slice(-3),
        ...(codigo ? { ncmNbs: codigo } : {}),
      },
      origem: `arquivo ${caminho}, linha ${indice + 2}`,
      caminhoEsperado: codigo ? "regra" : "ia",
    } satisfies CasoGabarito;
  });
};
