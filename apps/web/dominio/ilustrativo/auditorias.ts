// DADOS ILUSTRATIVOS. Nada aqui é de empresa, norma, tabela, Conta, documento fiscal ou valor reais;
// nenhum foi conferido contra a Receita. Chaves de acesso e códigos de verificação são inventados, os
// caminhos do XML e os nomes dos elementos são ilustrativos. Ver `dominio/fixtures.ts`.
import {
  type Auditoria,
  type ComparacaoDeValor,
  type Divergencia,
  type DocumentoAuditado,
  type ItemDoDocumento,
  type MotivoNaoConferido,
  type ProblemaDeEstrutura,
  type SituacaoDoDocumento,
  type TipoDeDocumento,
  versaoNaData,
} from "../auditoria";
import { formatarMoeda } from "../formatar";
import type { BaseLegal, Item } from "../tipos";
import { pad } from "./base";
import { baseLegalDe, itensDaEmpresa } from "./itens";
import { versoes } from "./versoes";

const EMPRESA = "e_7k2m9q";
const catalogo = itensDaEmpresa(EMPRESA);

// Aritmética de fixture com BigInt em centavos; o motor real usa decimal.js (ADR 0007).
const txt = (c: bigint) => {
  const s = c.toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};
const pct = (base: bigint, pontosBase: bigint) => (base * pontosBase) / 10000n;
const CBS = 900n;
const IBS = 1800n;

type Resultado =
  | "conforme"
  | "classificacao"
  | "valores"
  | "ambos"
  | "arredondamento"
  | "fora"
  | "sem-confirmada"
  | "estrutura"
  | "malformado"
  | "falhou";

type Molde = { dia: string; tipo: TipoDeDocumento; resultado: Resultado; itens: number[] };
const m = (
  dia: string,
  tipo: TipoDeDocumento,
  resultado: Resultado,
  ...itens: number[]
): Molde => ({ dia, tipo, resultado, itens });

const contrapartes = [
  "Exemplo 11 Varejo Ltda",
  "Exemplo 12 Indústria de Plásticos S.A.",
  "Exemplo 13 Supermercados Ltda",
  "Exemplo 14 Gráfica Rápida Ltda",
  "Exemplo 15 Logística e Transportes Ltda",
];

// Itens que os documentos trazem e o catálogo não tem (75). NCM do capítulo 99, que não existe.
const foraDoCatalogo = [
  { descricao: "Etiqueta autocolante holográfica 30 mm", ncm: "9901.00.91", origem: "regra" },
  { descricao: "Lacre de segurança numerado", ncm: "9901.00.92", origem: "ia" },
  { descricao: "Fita de vedação para paletização", ncm: "9901.00.93", origem: "ia" },
] as const;

const baseDeEstrutura: BaseLegal = {
  norma: "Leiaute do documento, esquema XSD",
  dispositivo: "grupo IBSCBS (exemplo)",
  href: "/tabelas/fundamentacao-legal",
};
const baseDeValores: BaseLegal = {
  norma: "LC 214/2025",
  dispositivo: "art. 000 (exemplo)",
  href: "/tabelas/aliquotas",
};
const baseSemCodigo = (n: number): BaseLegal => {
  const { norma, dispositivo, href } = baseLegalDe(n);
  return { norma, dispositivo, href };
};

const codigoDoCatalogo = (i: Item) => i.codigoInformado ?? "9901.00.00";
const outroCClassTrib = (c: string) => String(900000 + ((Number(c) - 900000 + 3) % 40));

// cUF, AAMM, CNPJ, modelo, série, número, tipo de emissão, código numérico e dígito: 44 posições.
const chaveDeAcesso = (n: number) =>
  `352610${"00000001000136"}55001${pad(n, 9)}1${pad((n * 7919) % 100000000, 8)}0`;
const codigoDeVerificacao = (n: number) =>
  `${pad((n * 977) % 100000, 5)}-${pad((n * 4421) % 100000, 5)}`;

type Linha = { item: ItemDoDocumento; base: bigint };

const linhaDe = (numeroItem: number, idx: number, n: number, versaoId?: string): Linha => {
  const c = catalogo[idx] as Item;
  const quantidade = 1 + ((n + idx) % 5);
  const unitario = BigInt(1250 + ((n * 733 + idx * 211) % 9000));
  const base = unitario * BigInt(quantidade);
  const cl = c.classificacao;
  return {
    base,
    item: {
      numero: numeroItem,
      descricao: c.descricao,
      ncmNbs: codigoDoCatalogo(c),
      quantidade: String(quantidade),
      valor: txt(base),
      cst: cl?.codigos.cst ?? "000",
      cClassTrib: cl?.codigos.cClassTrib ?? "900000",
      situacao: "conforme",
      itemId: c.id,
      ...(cl?.estado === "confirmada"
        ? {
            esperado: {
              cst: cl.codigos.cst,
              cClassTrib: cl.codigos.cClassTrib,
              confirmadaEm: cl.confirmadaEm ?? "",
              confirmadaPor: cl.confirmadaPor ?? "",
            },
            afetadoPorVersaoId:
              c.afetadoPorVersaoId && c.afetadoPorVersaoId === versaoId
                ? c.afetadoPorVersaoId
                : undefined,
          }
        : {}),
    },
  };
};

const tributos = (linhas: Linha[], ajustes: Partial<Record<"CBS" | "IBS", bigint>> = {}) => {
  const soma = (pb: bigint) => linhas.reduce((s, l) => s + pct(l.base, pb), 0n);
  return [
    { tributo: "CBS", esperado: txt(soma(CBS)), destacado: txt(soma(CBS) + (ajustes.CBS ?? 0n)) },
    { tributo: "IBS", esperado: txt(soma(IBS)), destacado: txt(soma(IBS) + (ajustes.IBS ?? 0n)) },
    { tributo: "IS", esperado: "0.00", destacado: "0.00" },
  ] satisfies ComparacaoDeValor[];
};

const montarXml = (
  tipo: TipoDeDocumento,
  numero: string,
  emissao: string,
  itens: ItemDoDocumento[],
  valores: ComparacaoDeValor[],
  omitirVibs: boolean,
) => {
  const raiz = tipo === "nfe" ? "infNFe" : "infNFSe";
  const nNF = tipo === "nfe" ? "nNF" : "nNFSe";
  const cbs = valores.find((v) => v.tributo === "CBS")?.destacado ?? "0.00";
  const ibs = valores.find((v) => v.tributo === "IBS")?.destacado ?? "0.00";
  const primeiro = itens[0];
  const linhas = [
    `<${raiz === "infNFe" ? "NFe" : "NFSe"}>`,
    `  <${raiz}>`,
    `    <${nNF}>${numero}</${nNF}>`,
    `    <dhEmi>${emissao}T10:14:00-03:00</dhEmi>`,
    ...(primeiro
      ? [
          `    <det nItem="${primeiro.numero}">`,
          `      <xProd>${primeiro.descricao}</xProd>`,
          `      <NCM>${primeiro.ncmNbs}</NCM>`,
          `      <vProd>${primeiro.valor}</vProd>`,
          "      <IBSCBS>",
          `        <CST>${primeiro.cst}</CST>`,
          `        <cClassTrib>${primeiro.cClassTrib}</cClassTrib>`,
          "        <gIBSCBS>",
          `          <vCBS>${cbs}</vCBS>`,
          ...(omitirVibs ? [] : [`          <vIBS>${ibs}</vIBS>`]),
          "        </gIBSCBS>",
          "      </IBSCBS>",
          "    </det>",
        ]
      : []),
    ...(itens.length > 1 ? [`    <!-- mais ${itens.length - 1} item(ns) -->`] : []),
    `  </${raiz}>`,
    `</${raiz === "infNFe" ? "NFe" : "NFSe"}>`,
  ];
  return linhas.join("\n");
};

const XML_MAL_FORMADO = (numero: string) =>
  `<NFe>\n  <infNFe>\n    <nNF>${numero}</nNF>\n    <dhEmi>2026-10-22T10:14:00-03:00</dhEmi>\n    <det nItem="1">\n      <xProd>Caixa de papelão ondu`;

const construir = (auditoriaId: string, primeiroNumero: number, moldes: Molde[]) =>
  moldes.map((mo, k): DocumentoAuditado => {
    const n = primeiroNumero + k;
    const numero = pad(n, 6);
    const id = `${auditoriaId}_d${pad(k + 1, 2)}`;
    const versao = versaoNaData(versoes, mo.dia);
    const contraparte = contrapartes[n % contrapartes.length] as string;
    const identificador = mo.tipo === "nfe" ? chaveDeAcesso(n) : codigoDeVerificacao(n);
    const base = { id, tipo: mo.tipo, numero, identificador, emissao: mo.dia, contraparte, versao };
    const sem = {
      problemasDeEstrutura: [] as ProblemaDeEstrutura[],
      itens: [] as ItemDoDocumento[],
      valores: [] as ComparacaoDeValor[],
      divergencias: [] as Divergencia[],
    };
    const nada = (situacao: SituacaoDoDocumento, motivo?: MotivoNaoConferido, xml = "") => ({
      ...base,
      ...(mo.tipo === "nfe" ? { serie: "1" } : {}),
      valorTotal: "0.00",
      situacao,
      motivo,
      ...sem,
      xml,
    });

    if (mo.resultado === "falhou") return nada("falhou");
    if (mo.resultado === "malformado")
      return nada("nao-conferido", "xml-mal-formado", XML_MAL_FORMADO(numero));

    const linhas = mo.itens.map((idx, j) => linhaDe(j + 1, idx, n, versao?.id));
    const itens = linhas.map((l) => l.item);
    const naoComparado = () => {
      for (const i of itens) i.situacao = "nao-comparado";
    };
    let ajustes: Partial<Record<"CBS" | "IBS", bigint>> = {};
    const divergencias: Divergencia[] = [];
    const problemas: ProblemaDeEstrutura[] = [];
    let situacao: SituacaoDoDocumento = "conforme";
    let motivo: MotivoNaoConferido | undefined;
    let omitirVibs = false;

    if (mo.resultado === "fora") {
      const f = foraDoCatalogo[n % foraDoCatalogo.length] as (typeof foraDoCatalogo)[number];
      const base1 = BigInt(2300 + ((n * 97) % 4000));
      itens.push({
        numero: itens.length + 1,
        descricao: f.descricao,
        ncmNbs: f.ncm,
        quantidade: "10",
        valor: txt(base1 * 10n),
        cst: "000",
        cClassTrib: "900000",
        situacao: "fora-do-catalogo",
        sugestao: {
          cst: "000",
          cClassTrib: pad(900000 + (n % 40), 6),
          origem: f.origem,
          baseLegal: baseSemCodigo(n),
        },
      });
      linhas.push({ item: itens.at(-1) as ItemDoDocumento, base: base1 * 10n });
    }
    if (mo.resultado === "sem-confirmada") {
      for (const i of itens) {
        if (!i.esperado) i.situacao = "sem-classificacao-confirmada";
      }
    }

    const nao = !versao || mo.resultado === "fora" || mo.resultado === "sem-confirmada";
    if (!versao) {
      situacao = "nao-conferido";
      motivo = "anterior-a-primeira-versao";
      naoComparado();
    } else if (nao) {
      situacao = "nao-conferido";
      motivo = "sem-classificacao-confirmada";
      for (const i of itens) if (i.situacao === "conforme") i.situacao = "nao-comparado";
    } else if (mo.resultado === "estrutura") {
      situacao = "divergente";
      omitirVibs = true;
      problemas.push({
        caminho: "infNFe/det[1]/imposto/IBSCBS/gIBSCBS",
        mensagem: "O elemento vIBS é obrigatório e não foi informado.",
      });
      divergencias.push({
        id: `${id}-d1`,
        tipo: "estrutura",
        gravidade: "alta",
        titulo: "XML fora do esquema (XSD): falta o valor do IBS",
        esperado: "Elemento vIBS no grupo gIBSCBS",
        encontrado: "Elemento ausente",
        baseLegal: baseDeEstrutura,
      });
      naoComparado();
    } else {
      const primeiro = itens[0] as ItemDoDocumento;
      const l1 = linhas[0] as Linha;
      const esperado1 = primeiro.cClassTrib;
      if (mo.resultado === "classificacao" || mo.resultado === "ambos") {
        primeiro.cClassTrib = outroCClassTrib(esperado1);
        primeiro.situacao = "divergente";
        divergencias.push({
          id: `${id}-d${divergencias.length + 1}`,
          tipo: "classificacao",
          gravidade: mo.resultado === "ambos" ? "alta" : "media",
          itemNumero: 1,
          titulo:
            mo.resultado === "ambos"
              ? "Item 1: cClassTrib diferente da Classificação confirmada, com alíquota diferente"
              : "Item 1: cClassTrib diferente da Classificação confirmada, sem efeito no valor",
          esperado: `cClassTrib ${esperado1}, CST ${primeiro.esperado?.cst ?? "000"}`,
          encontrado: `cClassTrib ${primeiro.cClassTrib}, CST ${primeiro.cst}`,
          baseLegal: baseSemCodigo(Number(esperado1) - 900000),
        });
      }
      if (mo.resultado === "valores" || mo.resultado === "ambos") {
        // IBS destacado com 17,70% em vez de 18,00%.
        const certo = pct(l1.base, IBS);
        ajustes = { IBS: pct(l1.base, 1770n) - certo };
        if (primeiro.situacao !== "divergente") primeiro.situacao = "valor-divergente";
        divergencias.push({
          id: `${id}-d${divergencias.length + 1}`,
          tipo: "valores",
          gravidade: "alta",
          itemNumero: 1,
          titulo: "Item 1: IBS destacado menor que o esperado pela Simulação",
          esperado: `IBS ${formatarMoeda(txt(certo))}`,
          encontrado: `IBS ${formatarMoeda(txt(certo + (ajustes.IBS ?? 0n)))}`,
          baseLegal: baseDeValores,
        });
      }
      if (mo.resultado === "arredondamento") {
        ajustes = { CBS: 1n };
        primeiro.situacao = "valor-divergente";
        const certo = pct(l1.base, CBS);
        divergencias.push({
          id: `${id}-d1`,
          tipo: "valores",
          gravidade: "baixa",
          itemNumero: 1,
          titulo: "Item 1: CBS destacado difere em R$ 0,01 do esperado, arredondamento",
          esperado: `CBS ${formatarMoeda(txt(certo))}`,
          encontrado: `CBS ${formatarMoeda(txt(certo + 1n))}`,
          baseLegal: baseDeValores,
        });
      }
      if (divergencias.length) situacao = "divergente";
    }

    const total = linhas.reduce((s, l) => s + l.base, 0n);
    const valores = situacao === "nao-conferido" || omitirVibs ? [] : tributos(linhas, ajustes);
    return {
      ...base,
      ...(mo.tipo === "nfe" ? { serie: "1" } : {}),
      valorTotal: txt(total),
      situacao,
      motivo,
      problemasDeEstrutura: problemas,
      itens,
      valores,
      divergencias,
      xml: montarXml(
        mo.tipo,
        numero,
        mo.dia,
        itens,
        valores.length ? valores : tributos(linhas),
        omitirVibs,
      ),
    };
  });

// ---- Auditorias --------------------------------------------------------------------------------

const outubroENovembro = [
  m("2026-10-20", "nfe", "conforme", 1),
  m("2026-10-20", "nfse", "conforme", 8),
  m("2026-10-21", "nfe", "classificacao", 2, 3),
  m("2026-10-22", "nfe", "conforme", 4, 5),
  m("2026-10-23", "nfe", "valores", 6),
  m("2026-10-24", "nfe", "arredondamento", 10),
  m("2026-10-26", "nfse", "valores", 17),
  m("2026-10-27", "nfe", "conforme", 11, 12),
  m("2026-10-28", "nfe", "fora", 13),
  m("2026-10-29", "nfe", "estrutura", 14),
  m("2026-10-30", "nfe", "conforme", 15),
  m("2026-10-31", "nfse", "conforme", 26),
  m("2026-11-03", "nfe", "classificacao", 0, 1),
  m("2026-11-03", "nfe", "conforme", 2),
  m("2026-11-04", "nfe", "ambos", 4),
  m("2026-11-04", "nfe", "conforme", 5, 6),
  m("2026-11-05", "nfe", "sem-confirmada", 40),
  m("2026-11-05", "nfse", "arredondamento", 35),
  m("2026-11-06", "nfe", "fora", 7),
  m("2026-11-06", "nfe", "conforme", 9),
  m("2026-11-07", "nfe", "estrutura", 10),
  m("2026-11-07", "nfe", "valores", 11),
  m("2026-11-08", "nfse", "conforme", 8),
  m("2026-11-08", "nfe", "conforme", 12, 13),
];

const ciclo: Resultado[] = [
  "conforme",
  "conforme",
  "valores",
  "conforme",
  "classificacao",
  "conforme",
  "fora",
  "conforme",
  "arredondamento",
  "estrutura",
  "conforme",
  "sem-confirmada",
];
const emProcessamento = Array.from({ length: 24 }, (_, k) => {
  const nfse = k % 5 === 4;
  const dia = `2026-11-${pad(1 + Math.floor(k / 2), 2)}`;
  return m(
    dia,
    nfse ? "nfse" : "nfe",
    ciclo[k % ciclo.length] as Resultado,
    nfse ? ([8, 17, 26, 35][k % 4] as number) : (k % 12) + 1,
  );
});

const setembro = [
  m("2026-09-24", "nfe", "conforme", 1, 2),
  m("2026-09-25", "nfe", "valores", 4),
  m("2026-09-28", "nfse", "conforme", 8),
  m("2026-09-29", "nfe", "falhou"),
  m("2026-09-30", "nfe", "classificacao", 5),
  m("2026-10-01", "nfe", "conforme", 6),
  m("2026-10-01", "nfe", "falhou"),
  m("2026-10-02", "nfe", "malformado"),
  m("2026-10-02", "nfse", "arredondamento", 17),
];

const agosto = [
  m("2026-07-28", "nfe", "conforme", 1),
  m("2026-08-01", "nfe", "conforme", 2),
  m("2026-08-05", "nfe", "conforme", 3),
  m("2026-08-12", "nfe", "valores", 4),
  m("2026-08-18", "nfse", "conforme", 8),
  m("2026-08-20", "nfe", "classificacao", 5),
];

const unico = [m("2026-11-10", "nfe", "valores", 3)];

export const auditorias: Auditoria[] = [
  {
    id: "aud_7m3p1",
    numero: "0005",
    empresaId: EMPRESA,
    situacao: "em-processamento",
    criadaEm: "2026-11-19",
    periodoDe: "2026-11-01",
    periodoAte: "2026-11-12",
    arquivos: "xmls-novembro.zip",
    totalDocumentos: 60,
    processados: emProcessamento.length,
  },
  {
    id: "aud_1a3b7",
    numero: "0004",
    empresaId: EMPRESA,
    situacao: "concluida",
    criadaEm: "2026-11-12",
    concluidaEm: "2026-11-12",
    periodoDe: "2026-11-10",
    periodoAte: "2026-11-10",
    arquivos: "nfe-000412.xml",
    totalDocumentos: unico.length,
    processados: unico.length,
  },
  {
    id: "aud_5k8n2",
    numero: "0003",
    empresaId: EMPRESA,
    situacao: "concluida",
    criadaEm: "2026-11-09",
    concluidaEm: "2026-11-09",
    periodoDe: "2026-10-20",
    periodoAte: "2026-11-08",
    arquivos: "24 arquivos XML",
    totalDocumentos: outubroENovembro.length,
    processados: outubroENovembro.length,
  },
  {
    id: "aud_2h6w9",
    numero: "0002",
    empresaId: EMPRESA,
    situacao: "concluida-com-erros",
    criadaEm: "2026-10-03",
    concluidaEm: "2026-10-03",
    periodoDe: "2026-09-24",
    periodoAte: "2026-10-02",
    arquivos: "xmls-setembro.zip",
    totalDocumentos: setembro.length,
    processados: setembro.length,
  },
  {
    id: "aud_8c1d5",
    numero: "0001",
    empresaId: EMPRESA,
    situacao: "concluida",
    criadaEm: "2026-09-02",
    concluidaEm: "2026-09-02",
    periodoDe: "2026-07-28",
    periodoAte: "2026-08-20",
    arquivos: "xmls-agosto.zip",
    totalDocumentos: agosto.length,
    processados: agosto.length,
  },
];

const documentosPorAuditoria = new Map<string, DocumentoAuditado[]>([
  ["aud_7m3p1", construir("aud_7m3p1", 431, emProcessamento)],
  ["aud_1a3b7", construir("aud_1a3b7", 412, unico)],
  ["aud_5k8n2", construir("aud_5k8n2", 301, outubroENovembro)],
  ["aud_2h6w9", construir("aud_2h6w9", 201, setembro)],
  ["aud_8c1d5", construir("aud_8c1d5", 101, agosto)],
]);
export const documentosDaAuditoria = (id: string) => documentosPorAuditoria.get(id) ?? [];

// Estados do relatório que a tela simula com `?simular=`: a Auditoria "em processamento" do protótipo
// tem 24 de 60 documentos prontos, e a "concluída com erros" tem dois não processados.
export const AUDITORIA_PRINCIPAL = "aud_5k8n2";
export const AUDITORIA_EM_PROCESSAMENTO = "aud_7m3p1";
export const AUDITORIA_COM_ERROS = "aud_2h6w9";
export const AUDITORIA_DE_UM_DOCUMENTO = "aud_1a3b7";
