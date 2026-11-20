import type { FonteOficial } from "./tipos.ts";

/** Fontes oficiais aprovadas para ingestão reprodutível. */
export const fontesOficiais: FonteOficial[] = [
  {
    id: "lc214-compilado",
    titulo: "Lei Complementar 214/2025 (texto compilado)",
    tipo: "lei",
    norma: "LC 214/2025",
    url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm",
    formato: "html",
    segmentador: "lei",
  },
  {
    id: "receita-reforma-consumo",
    titulo: "Receita Federal — Reforma Tributária do Consumo (orientação)",
    tipo: "regulamento",
    norma: "RFB — Reforma do Consumo",
    url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2025/julho/receita-federal-libera-ferramenta-oficial-de-calculo-da-reforma-tributaria-sobre-o-consumo",
    formato: "html",
    segmentador: "blocos",
  },
  {
    id: "nfse-rtc-indice",
    titulo: "Portal NFS-e — documentação RTC (grupos IBSCBS)",
    tipo: "nota_tecnica",
    norma: "NFS-e RTC",
    url: "https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc",
    formato: "html",
    segmentador: "blocos",
  },
  {
    id: "nt-nfe-2025-002-rtc",
    titulo: "Nota Técnica 2025.002-RTC — Adequações NF-e/NFC-e (IBS/CBS/IS)",
    tipo: "nota_tecnica",
    norma: "NT 2025.002",
    url: "https://www.cgibs.gov.br/upload/arquivos/202606/17141803-nt-2025-002-v1-40-rtc-nf-e-ibs-cbs-is-final.pdf",
    formato: "pdf",
    segmentador: "blocos",
  },
  {
    id: "nt-nfse-004-rtc",
    titulo: "Nota Técnica 004 SE/CGNFS-e — layout RTC NFS-e",
    tipo: "nota_tecnica",
    norma: "NT NFS-e 004",
    url: "https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/producao-restrita/nt-004-se-cgnfse-novo-layout-rtc-v2-00-20251210.pdf/@@download/file",
    formato: "pdf",
    segmentador: "blocos",
  },
];
