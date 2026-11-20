// Tipos e regras da Auditoria (onda 3, issue #18). Mesmo contrato do restante do domínio da interface:
// hoje descrevem o que as telas consomem e, na integração, viram `z.infer` dos esquemas de
// `@conferai/contratos`. Termos do `GLOSSARY.md`. Dinheiro em texto decimal ("1250.00"), nunca `number`.
import type { BaseLegal, Origem, VersaoDasTabelas, VersaoTabelas } from "./tipos";

export type TipoDeDocumento = "nfe" | "nfse";
export const rotuloDoTipo: Record<TipoDeDocumento, string> = { nfe: "NF-e", nfse: "NFS-e" };

// Tipos de divergência (histórias 71, 72, 73) e gravidade. Os critérios de gravidade são a proposta de
// design de `docs/design/prototipos-onda3.md`, a confirmar com o motor.
export type TipoDeDivergencia = "estrutura" | "classificacao" | "valores";
export type Gravidade = "alta" | "media" | "baixa";
export const rotuloDoTipoDeDivergencia: Record<TipoDeDivergencia, string> = {
  estrutura: "Estrutura",
  classificacao: "Classificação",
  valores: "Valores",
};
export const rotuloDaGravidade: Record<Gravidade, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};
// Do mais grave ao menos grave: a ordem da lista e do "maior gravidade" do documento.
export const gravidades: Gravidade[] = ["alta", "media", "baixa"];

export type Divergencia = {
  id: string;
  tipo: TipoDeDivergencia;
  gravidade: Gravidade;
  // Número do item no documento; ausente quando a divergência é do documento todo.
  itemNumero?: number;
  titulo: string;
  esperado: string;
  encontrado: string;
  baseLegal: BaseLegal;
};

// Documento "não conferido" nunca soma a "sem divergência" (princípio 4 do PRODUCT.md).
export type MotivoNaoConferido =
  | "sem-classificacao-confirmada"
  | "anterior-a-primeira-versao"
  | "xml-mal-formado";
export const textoDoMotivo: Record<MotivoNaoConferido, string> = {
  "sem-classificacao-confirmada":
    "Há Item do documento sem Classificação confirmada no catálogo: não há com o que comparar.",
  "anterior-a-primeira-versao":
    "A data do documento é anterior à primeira Versão das tabelas guardada: não há Versão para conferir.",
  "xml-mal-formado": "O arquivo não é um XML bem formado: não foi possível ler o documento.",
};

export type SituacaoDoDocumento = "conforme" | "divergente" | "nao-conferido" | "falhou";
export const rotuloDaSituacao: Record<SituacaoDoDocumento, string> = {
  conforme: "Sem divergência",
  divergente: "Com divergência",
  "nao-conferido": "Não conferido",
  falhou: "Não processado",
};

export type ProblemaDeEstrutura = { caminho: string; mensagem: string };

export type SituacaoDoItemDoDocumento =
  | "conforme"
  | "divergente"
  // A Classificação confere e só o valor destacado difere do esperado.
  | "valor-divergente"
  | "fora-do-catalogo"
  | "sem-classificacao-confirmada"
  // Documento que não chegou à comparação (estrutura, data, falha).
  | "nao-comparado";

export type ItemDoDocumento = {
  numero: number;
  descricao: string;
  ncmNbs: string;
  quantidade: string;
  valor: string;
  cst: string;
  cClassTrib: string;
  situacao: SituacaoDoItemDoDocumento;
  // Item correspondente do catálogo (72); ausente quando o Item não existe lá.
  itemId?: string;
  esperado?: { cst: string; cClassTrib: string; confirmadaEm: string; confirmadaPor: string };
  // Versão posterior afeta a Classificação confirmada usada na comparação (39): limite dito junto.
  afetadoPorVersaoId?: string;
  // Item fora do catálogo: a Classificação sugerida que a Auditoria propõe (75).
  sugestao?: { cst: string; cClassTrib: string; origem: Origem; baseLegal: BaseLegal };
};

export type Tributo = "CBS" | "IBS" | "IS";
export type ComparacaoDeValor = { tributo: Tributo; destacado: string; esperado: string };

export type DocumentoAuditado = {
  id: string;
  tipo: TipoDeDocumento;
  numero: string;
  serie?: string;
  // Chave de acesso (NF-e) ou código de verificação (NFS-e).
  identificador: string;
  emissao: string;
  contraparte: string;
  valorTotal: string;
  situacao: SituacaoDoDocumento;
  motivo?: MotivoNaoConferido;
  // Vigente na data de emissão (Q6); `null` quando anterior à primeira Versão guardada.
  versao: VersaoTabelas | null;
  problemasDeEstrutura: ProblemaDeEstrutura[];
  itens: ItemDoDocumento[];
  valores: ComparacaoDeValor[];
  divergencias: Divergencia[];
  xml: string;
};

export type SituacaoDaAuditoria = "em-processamento" | "concluida" | "concluida-com-erros";
export const rotuloDaSituacaoDaAuditoria: Record<SituacaoDaAuditoria, string> = {
  "em-processamento": "Em processamento",
  concluida: "Concluída",
  "concluida-com-erros": "Concluída com erros",
};

export type Auditoria = {
  id: string;
  numero: string;
  empresaId: string;
  situacao: SituacaoDaAuditoria;
  criadaEm: string;
  concluidaEm?: string;
  // Intervalo das datas de emissão dos documentos (data civil ISO).
  periodoDe: string;
  periodoAte: string;
  arquivos: string;
  totalDocumentos: number;
  // Quantos documentos já foram processados; só difere de `totalDocumentos` em processamento.
  processados: number;
};

export type ResumoDaAuditoria = {
  documentos: number;
  situacoes: Record<SituacaoDoDocumento, number>;
  porGravidade: Record<Gravidade, number>;
  porTipo: Record<TipoDeDivergencia, number>;
  // Versões distintas usadas, da mais recente à mais antiga, com o número de documentos de cada uma.
  versoes: { versao: VersaoTabelas; documentos: number }[];
  itensForaDoCatalogo: number;
};

export const resumir = (documentos: DocumentoAuditado[]): ResumoDaAuditoria => {
  const r: ResumoDaAuditoria = {
    documentos: documentos.length,
    situacoes: { conforme: 0, divergente: 0, "nao-conferido": 0, falhou: 0 },
    porGravidade: { alta: 0, media: 0, baixa: 0 },
    porTipo: { estrutura: 0, classificacao: 0, valores: 0 },
    versoes: [],
    itensForaDoCatalogo: 0,
  };
  const porVersao = new Map<string, { versao: VersaoTabelas; documentos: number }>();
  for (const d of documentos) {
    r.situacoes[d.situacao]++;
    for (const v of d.divergencias) {
      r.porGravidade[v.gravidade]++;
      r.porTipo[v.tipo]++;
    }
    r.itensForaDoCatalogo += d.itens.filter((i) => i.situacao === "fora-do-catalogo").length;
    if (d.versao) {
      const atual = porVersao.get(d.versao.id);
      if (atual) atual.documentos++;
      else porVersao.set(d.versao.id, { versao: d.versao, documentos: 1 });
    }
  }
  r.versoes = [...porVersao.values()].sort((a, b) => b.versao.id.localeCompare(a.versao.id));
  return r;
};

// Q6: a Auditoria usa a Versão vigente na data do documento. `null` antes da primeira Versão guardada.
// `versoes` vem da mais recente para a mais antiga.
export const versaoNaData = (
  versoes: VersaoDasTabelas[],
  dataIso: string,
): VersaoTabelas | null => {
  const v = versoes.find((x) => x.dataIso <= dataIso);
  return v ? { id: v.id, data: v.data } : null;
};

export const maiorGravidade = (d: DocumentoAuditado): Gravidade | null =>
  gravidades.find((g) => d.divergencias.some((v) => v.gravidade === g)) ?? null;

// Itens do documento que a Auditoria não achou no catálogo, sem repetir o mesmo Item.
export type ItemDesconhecido = {
  chave: string;
  descricao: string;
  ncmNbs: string;
  sugestao: NonNullable<ItemDoDocumento["sugestao"]>;
  documentos: { id: string; rotulo: string }[];
};

export const itensDesconhecidos = (documentos: DocumentoAuditado[]): ItemDesconhecido[] => {
  const mapa = new Map<string, ItemDesconhecido>();
  for (const d of documentos) {
    for (const i of d.itens) {
      if (i.situacao !== "fora-do-catalogo" || !i.sugestao) continue;
      const chave = `${i.descricao}|${i.ncmNbs}`;
      const rotulo = `${rotuloDoTipo[d.tipo]} ${d.numero}`;
      const atual = mapa.get(chave);
      if (atual) atual.documentos.push({ id: d.id, rotulo });
      else
        mapa.set(chave, {
          chave,
          descricao: i.descricao,
          ncmNbs: i.ncmNbs,
          sugestao: i.sugestao,
          documentos: [{ id: d.id, rotulo }],
        });
    }
  }
  return [...mapa.values()];
};

const meses = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
// "2026-11" -> "novembro de 2026". O período do histórico é um mês, na URL como AAAA-MM.
export const rotuloDoMes = (periodo: string) => {
  const [a, m] = periodo.split("-");
  return `${meses[Number(m) - 1] ?? m} de ${a}`;
};
