import type { ResultadoSimulacao } from "@conferai/contratos";
import { decimal } from "@conferai/motor";
import writeXlsxFile, { type Cell, type Row } from "write-excel-file/node";
import {
  AVISO_CLASSIFICACAO_NAO_CONFIRMADA,
  type ContextoExportacao,
  dataCivilBr,
  FRASE_RESPONSABILIDADE,
} from "./contexto.ts";

type Item = ResultadoSimulacao["itens"][number];

const moedaNumero = (texto: string) => decimal(texto).toDecimalPlaces(2).toNumber();
const cel = (valor: string | number): Cell =>
  typeof valor === "number" ? { value: valor, type: Number } : { value: valor, type: String };
const linhaVazia = (): Row => [cel("")];

const cabecalhoPlanilha = (ctx: ContextoExportacao): Row[] => {
  const { simulacao, empresa, escritorio } = ctx;
  const v = simulacao.resultado.versao;
  return [
    [cel(`Versão das tabelas: ${v.rotulo} (${v.id})`)],
    [
      cel(
        `Escritório: ${escritorio.nome}${escritorio.crc ? `, CRC ${escritorio.crc}` : ", CRC (previsto, não informado)"}`,
      ),
    ],
    [cel(`Empresa atendida: ${empresa.razaoSocial}`)],
    [
      cel(
        `Simulação ${simulacao.numero}, operação em ${dataCivilBr(simulacao.entrada.dataOperacao)}, ${empresa.municipio}/${empresa.uf}`,
      ),
    ],
    linhaVazia(),
  ];
};

const rotuloItem = (item: Item) => item.descricao ?? item.itemId ?? `Item ${item.indice + 1}`;

const linhasItens = (ctx: ContextoExportacao): Row[] => {
  const cab: Row = [
    cel("Item"),
    cel("cClassTrib"),
    cel("CST"),
    cel("Código"),
    cel("Base legal"),
    cel("Base de cálculo"),
    cel("CBS"),
    cel("IBS estadual"),
    cel("IBS municipal"),
    cel("IBS"),
    cel("Imposto Seletivo"),
    cel("Total devido do Item"),
  ];
  const dados: Row[] = ctx.simulacao.resultado.itens.map((i) => {
    const codigo = i.ncm ?? i.nbs ?? "";
    const devido = decimal(i.cbs.tributoDevido)
      .plus(i.ibs)
      .plus(i.impostoSeletivo ?? "0")
      .toDecimalPlaces(2)
      .toNumber();
    return [
      cel(rotuloItem(i)),
      cel(i.cClassTrib),
      cel(i.cst),
      cel(codigo),
      cel(i.baseLegal?.texto ?? ""),
      cel(moedaNumero(i.baseCalculo)),
      cel(moedaNumero(i.cbs.tributoDevido)),
      cel(moedaNumero(i.ibsEstadual.tributoDevido)),
      cel(moedaNumero(i.ibsMunicipal.tributoDevido)),
      cel(moedaNumero(i.ibs)),
      cel(moedaNumero(i.impostoSeletivo ?? "0")),
      cel(devido),
    ];
  });
  const t = ctx.simulacao.resultado.totais;
  const totais: Row[] = [
    [
      cel("Totais"),
      cel(""),
      cel(""),
      cel(""),
      cel(""),
      cel(moedaNumero(t.baseCalculo)),
      cel(moedaNumero(t.cbs)),
      cel(moedaNumero(t.ibsEstadual)),
      cel(moedaNumero(t.ibsMunicipal)),
      cel(moedaNumero(t.ibs)),
      cel(moedaNumero(t.impostoSeletivo)),
      cel(moedaNumero(t.devido)),
    ],
  ];
  return [...cabecalhoPlanilha(ctx), cab, ...dados, ...totais];
};

const passosDe = (memoria: Item["memoriaCalculo"]) => {
  const blocos: {
    tributo: string;
    passos: Item["memoriaCalculo"]["cbs"]["passos"];
  }[] = [
    { tributo: "CBS", passos: memoria.cbs.passos },
    { tributo: "IBS estadual", passos: memoria.ibsEstadual.passos },
    { tributo: "IBS municipal", passos: memoria.ibsMunicipal.passos },
  ];
  if (memoria.impostoSeletivo) {
    blocos.push({ tributo: "Imposto Seletivo", passos: memoria.impostoSeletivo.passos });
  }
  return blocos.flatMap((b) =>
    b.passos.map((p) => ({
      tributo: b.tributo,
      passo: p.passo,
      expressao: p.expressao,
      resultado: p.resultado,
    })),
  );
};

const linhasMemoria = (ctx: ContextoExportacao): Row[] => {
  const cab: Row = [cel("Item"), cel("Tributo"), cel("Passo"), cel("Expressão"), cel("Resultado")];
  const linhas: Row[] = ctx.simulacao.resultado.itens.flatMap((item) =>
    passosDe(item.memoriaCalculo).map((p) => [
      cel(rotuloItem(item)),
      cel(p.tributo),
      cel(p.passo),
      cel(p.expressao),
      cel(p.resultado),
    ]),
  );
  const rodape: Row[] = [];
  if (ctx.simulacao.resultado.classificacaoNaoConfirmada) {
    rodape.push(linhaVazia(), [cel(AVISO_CLASSIFICACAO_NAO_CONFIRMADA)], linhaVazia());
  }
  rodape.push([cel(FRASE_RESPONSABILIDADE)]);
  return [...cabecalhoPlanilha(ctx), cab, ...linhas, ...rodape];
};

export const gerarXlsx = async (ctx: ContextoExportacao) =>
  writeXlsxFile([
    { data: linhasItens(ctx), sheet: "Itens" },
    { data: linhasMemoria(ctx), sheet: "Memória de cálculo" },
  ]).toBuffer();

const escCsv = (valor: string) => {
  if (/[;"\n\r]/.test(valor)) return `"${valor.replace(/"/g, '""')}"`;
  return valor;
};

export const gerarCsv = (ctx: ContextoExportacao) => {
  const linhas = linhasItens(ctx)
    .map((row) =>
      row
        .map((c) => {
          const v = typeof c === "object" && c !== null && "value" in c ? c.value : c;
          return escCsv(String(v ?? ""));
        })
        .join(";"),
    )
    .join("\r\n");
  return `\uFEFF${linhas}`;
};
