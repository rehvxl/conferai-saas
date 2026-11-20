import type { ResultadoSimulacao } from "@conferai/contratos";

type Item = ResultadoSimulacao["itens"][number];
type Memoria = Item["memoriaCalculo"];

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFPage, rgb } from "pdf-lib";
import {
  AVISO_CLASSIFICACAO_NAO_CONFIRMADA,
  type ContextoExportacao,
  dataCivilBr,
  FRASE_RESPONSABILIDADE,
} from "./contexto.ts";
import { fontesPdf } from "./fontes.ts";

const PAPEL = rgb(246 / 255, 242 / 255, 233 / 255);
const TINTA = rgb(35 / 255, 30 / 255, 26 / 255);
const GRAFITE = rgb(91 / 255, 82 / 255, 74 / 255);
const MARGEM = 40;
const RODAPE_ALTURA = 118;
const CABECALHO_ALTURA = 72;

type Fontes = {
  display: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  corpo: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  mono: Awaited<ReturnType<PDFDocument["embedFont"]>>;
};

const resumirBaseLegal = (itens: Item[]) => {
  const textos = [...new Set(itens.map((i) => i.baseLegal?.texto).filter((t): t is string => !!t))];
  if (textos.length === 0) return null;
  if (textos.length === 1) return textos[0] ?? null;
  return "Por item, na tabela do resultado";
};

const rotuloItem = (item: Item) => item.descricao ?? item.itemId ?? `Item ${item.indice + 1}`;

const quebrar = (texto: string, largura: number, medir: (t: string) => number) => {
  const palavras = texto.split(/\s+/);
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const tentativa = atual ? `${atual} ${p}` : p;
    if (medir(tentativa) <= largura) atual = tentativa;
    else {
      if (atual) linhas.push(atual);
      atual = p;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length ? linhas : [""];
};

export const gerarPdf = async (ctx: ContextoExportacao): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const bytes = fontesPdf();
  const fontes: Fontes = {
    display: await doc.embedFont(bytes.display),
    corpo: await doc.embedFont(bytes.corpo),
    mono: await doc.embedFont(bytes.mono),
  };
  const paginas: PDFPage[] = [];
  const novaPagina = () => {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: page.getWidth(),
      height: page.getHeight(),
      color: PAPEL,
    });
    paginas.push(page);
    return page;
  };

  const larguraUtil = 595.28 - MARGEM * 2;

  const desenharCabecalho = (page: PDFPage, numeroPagina: number, total: number) => {
    const topo = page.getHeight() - MARGEM;
    const { simulacao, empresa, escritorio } = ctx;
    const crc = escritorio.crc ?? "previsto, não informado";
    page.drawText(`Simulação ${simulacao.numero}`, {
      x: MARGEM,
      y: topo - 18,
      size: 16,
      font: fontes.display,
      color: TINTA,
    });
    page.drawText(`${escritorio.nome}  ·  CRC: ${crc}`, {
      x: MARGEM,
      y: topo - 34,
      size: 9,
      font: fontes.corpo,
      color: GRAFITE,
    });
    page.drawText(`${empresa.razaoSocial} — ${empresa.municipio}/${empresa.uf}`, {
      x: MARGEM,
      y: topo - 48,
      size: 9,
      font: fontes.corpo,
      color: GRAFITE,
    });
    page.drawText(`Operação em ${dataCivilBr(simulacao.entrada.dataOperacao)}`, {
      x: MARGEM,
      y: topo - 62,
      size: 8,
      font: fontes.mono,
      color: GRAFITE,
    });
    page.drawText(`Página ${numeroPagina} de ${total}`, {
      x: page.getWidth() - MARGEM - 70,
      y: topo - 18,
      size: 8,
      font: fontes.corpo,
      color: GRAFITE,
    });
  };

  const desenharRodape = (page: PDFPage, numeroPagina: number, total: number) => {
    const base = RODAPE_ALTURA - 10;
    const x = MARGEM;
    const y0 = base + 78;
    page.drawRectangle({ x, y: y0, width: 64, height: 2, color: TINTA });
    const v = ctx.simulacao.resultado.versao;
    const baseLegal = resumirBaseLegal(ctx.simulacao.resultado.itens);
    const pares: [string, string][] = [
      ["Versão das tabelas", `${v.rotulo} (${v.id})`],
      ["Data da Simulação", dataCivilBr(ctx.simulacao.entrada.dataOperacao)],
    ];
    if (baseLegal) pares.push(["Base legal", baseLegal]);
    if (ctx.simulacao.resultado.classificacaoNaoConfirmada) {
      pares.push(["Aviso", AVISO_CLASSIFICACAO_NAO_CONFIRMADA]);
    }
    let y = y0 + 10;
    for (const [rotulo, valor] of pares) {
      page.drawText(rotulo, { x, y, size: 7.5, font: fontes.corpo, color: GRAFITE });
      for (const linha of quebrar(valor, larguraUtil * 0.62, (t) =>
        fontes.corpo.widthOfTextAtSize(t, 7.5),
      )) {
        page.drawText(linha, {
          x: x + larguraUtil * 0.34,
          y,
          size: 7.5,
          font: /^\d|Versão|cClass|LC /.test(linha) ? fontes.mono : fontes.corpo,
          color: TINTA,
        });
        y -= 9;
      }
      y -= 2;
    }
    for (const linha of quebrar(FRASE_RESPONSABILIDADE, larguraUtil, (t) =>
      fontes.corpo.widthOfTextAtSize(t, 7),
    )) {
      page.drawText(linha, { x, y, size: 7, font: fontes.corpo, color: GRAFITE });
      y -= 9;
    }
    page.drawText(`Página ${numeroPagina} de ${total}`, {
      x: page.getWidth() - MARGEM - 70,
      y: base,
      size: 8,
      font: fontes.corpo,
      color: GRAFITE,
    });
  };

  let page = novaPagina();
  let y = page.getHeight() - MARGEM - CABECALHO_ALTURA - 8;

  const cols = [
    { rotulo: "Item", w: 130, mono: false },
    { rotulo: "cClass", w: 52, mono: true },
    { rotulo: "CBS", w: 52, mono: true },
    { rotulo: "IBS UF", w: 48, mono: true },
    { rotulo: "IBS Mun", w: 52, mono: true },
    { rotulo: "IBS", w: 48, mono: true },
    { rotulo: "IS", w: 48, mono: true },
  ] as const;
  let xCol = MARGEM;
  for (const c of cols) {
    page.drawText(c.rotulo, {
      x: xCol,
      y,
      size: 7.5,
      font: fontes.corpo,
      color: GRAFITE,
    });
    xCol += c.w;
  }
  y -= 12;
  page.drawLine({
    start: { x: MARGEM, y },
    end: { x: page.getWidth() - MARGEM, y },
    thickness: 0.5,
    color: GRAFITE,
  });
  y -= 10;

  const limiteCorpo = RODAPE_ALTURA + 12;
  const novaPaginaSePreciso = () => {
    if (y < limiteCorpo) {
      page = novaPagina();
      y = page.getHeight() - MARGEM - CABECALHO_ALTURA - 20;
    }
  };

  for (const item of ctx.simulacao.resultado.itens) {
    novaPaginaSePreciso();
    const valores = [
      rotuloItem(item).slice(0, 42),
      item.cClassTrib,
      item.cbs.tributoDevido,
      item.ibsEstadual.tributoDevido,
      item.ibsMunicipal.tributoDevido,
      item.ibs,
      item.impostoSeletivo ?? "0.00",
    ];
    xCol = MARGEM;
    for (const [i, v] of valores.entries()) {
      const col = cols[i];
      if (!col) continue;
      page.drawText(v, {
        x: col.mono ? xCol + col.w - fontes.mono.widthOfTextAtSize(v, 8) - 2 : xCol,
        y,
        size: 8,
        font: col.mono ? fontes.mono : fontes.corpo,
        color: TINTA,
      });
      xCol += col.w;
    }
    y -= 11;
  }

  const t = ctx.simulacao.resultado.totais;
  y -= 4;
  page.drawLine({
    start: { x: MARGEM, y: y + 8 },
    end: { x: page.getWidth() - MARGEM, y: y + 8 },
    thickness: 0.75,
    color: TINTA,
  });
  const totais: [string, string][] = [
    ["Base de cálculo", t.baseCalculo],
    ["CBS", t.cbs],
    ["IBS", t.ibs],
    ["Imposto Seletivo", t.impostoSeletivo],
    ["Total devido", t.devido],
  ];
  for (const [rotulo, valor] of totais) {
    novaPaginaSePreciso();
    page.drawText(rotulo, { x: MARGEM, y, size: 8.5, font: fontes.corpo, color: TINTA });
    page.drawText(valor, {
      x: page.getWidth() - MARGEM - fontes.mono.widthOfTextAtSize(valor, 9),
      y,
      size: 9,
      font: fontes.mono,
      color: TINTA,
    });
    y -= 12;
  }

  const passosMemoria = (memoria: Memoria, item: Item) => {
    const blocos: { titulo: string; passos: Memoria["cbs"]["passos"] }[] = [
      { titulo: "CBS", passos: memoria.cbs.passos },
      { titulo: "IBS estadual", passos: memoria.ibsEstadual.passos },
      { titulo: "IBS municipal", passos: memoria.ibsMunicipal.passos },
    ];
    if (memoria.impostoSeletivo) {
      blocos.push({ titulo: "Imposto Seletivo", passos: memoria.impostoSeletivo.passos });
    }
    page.drawText(`Memória de cálculo — ${rotuloItem(item)}`, {
      x: MARGEM,
      y,
      size: 11,
      font: fontes.display,
      color: TINTA,
    });
    y -= 16;
    for (const bloco of blocos) {
      novaPaginaSePreciso();
      page.drawText(bloco.titulo, { x: MARGEM, y, size: 9, font: fontes.corpo, color: GRAFITE });
      y -= 11;
      for (const p of bloco.passos) {
        novaPaginaSePreciso();
        const txt = `${p.passo}: ${p.expressao} = ${p.resultado}`;
        for (const linha of quebrar(txt, larguraUtil, (s) =>
          fontes.mono.widthOfTextAtSize(s, 7.5),
        )) {
          page.drawText(linha, { x: MARGEM + 8, y, size: 7.5, font: fontes.mono, color: TINTA });
          y -= 9;
        }
      }
      y -= 4;
    }
    y -= 8;
  };

  for (const item of ctx.simulacao.resultado.itens) {
    novaPaginaSePreciso();
    passosMemoria(item.memoriaCalculo, item);
  }

  const total = paginas.length;
  for (const [i, p] of paginas.entries()) {
    desenharCabecalho(p, i + 1, total);
    desenharRodape(p, i + 1, total);
  }

  return doc.save();
};
