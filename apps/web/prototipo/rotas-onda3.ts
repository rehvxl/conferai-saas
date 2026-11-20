// Manifesto dos protótipos da onda 3, Auditoria (issue #18). Fica em arquivo próprio para a onda 3 e a
// onda 2 não editarem a mesma lista; `rotas.ts` só o reúne. Mesmos campos e mesma regra: tela nova entra
// aqui uma vez e passa a ser conferida pelo axe, pelo teclado e pelo índice `/prototipos`.
import type { TelaPrototipada } from "./rotas";

const E = "/empresas/e_7k2m9q";
const A = `${E}/auditorias`;
const R = `${A}/aud_5k8n2`;

export const telasDaOnda3: TelaPrototipada[] = [
  {
    id: "U1",
    titulo: "Auditorias da Empresa atendida",
    rota: A,
    estados: ["completo", "carregando", "vazio", "erro", "gratuito", "desatualizadas"],
    grupo: "Auditoria",
  },
  {
    id: "U1b",
    titulo: "Auditorias, filtro por período",
    rota: `${A}?periodo=2026-10`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U1c",
    titulo: "Auditorias, filtro sem resultado",
    rota: `${A}?periodo=2026-01`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U2",
    titulo: "Nova Auditoria",
    rota: `${A}/nova`,
    estados: ["completo", "carregando", "erro", "gratuito"],
    grupo: "Auditoria",
  },
  {
    id: "U2b",
    titulo: "Nova Auditoria, refazendo uma Auditoria",
    rota: `${A}/nova?refazer=aud_5k8n2`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3",
    titulo: "Relatório de Auditoria, documentos",
    rota: R,
    estados: ["completo", "carregando", "erro", "desatualizadas"],
    grupo: "Auditoria",
  },
  {
    id: "U3b",
    titulo: "Relatório, divergências por item",
    rota: `${R}?visao=divergencias`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3c",
    titulo: "Relatório, filtro de gravidade alta",
    rota: `${R}?gravidade=alta`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3d",
    titulo: "Relatório, documentos não conferidos",
    rota: `${R}?situacao=nao-conferido`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3e",
    titulo: "Relatório, Itens fora do catálogo",
    rota: `${R}?visao=itens`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Auditoria",
  },
  {
    id: "U3p",
    titulo: "Painel do documento, Classificação divergente",
    rota: `${R}?documento=aud_5k8n2_d03`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3q",
    titulo: "Painel do documento, NFS-e com valor divergente",
    rota: `${R}?documento=aud_5k8n2_d07`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3r",
    titulo: "Painel do documento, XML fora do XSD",
    rota: `${R}?documento=aud_5k8n2_d10`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3s",
    titulo: "Painel do documento, Item fora do catálogo",
    rota: `${R}?documento=aud_5k8n2_d09`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3t",
    titulo: "Painel do documento, Versão posterior afeta o Item",
    rota: `${R}?documento=aud_5k8n2_d13`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3u",
    titulo: "Painel do documento, sem divergência",
    rota: `${R}?documento=aud_5k8n2_d01`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3v",
    titulo: "Auditoria em processamento",
    rota: `${A}/aud_7m3p1`,
    estados: ["completo", "concluindo"],
    grupo: "Auditoria",
  },
  {
    id: "U3w",
    titulo: "Auditoria concluída com erros",
    rota: `${A}/aud_2h6w9`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3x",
    titulo: "Documento anterior à primeira Versão",
    rota: `${A}/aud_8c1d5?documento=aud_8c1d5_d01`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U3y",
    titulo: "Auditoria de um documento",
    rota: `${A}/aud_1a3b7`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U4",
    titulo: "Exportar, PDF",
    rota: `${R}/exportar?formato=pdf`,
    estados: ["completo", "carregando", "erro", "desatualizadas"],
    grupo: "Auditoria",
  },
  {
    id: "U4b",
    titulo: "Exportar, planilha",
    rota: `${R}/exportar?formato=planilha`,
    estados: ["completo"],
    grupo: "Auditoria",
  },
  {
    id: "U5",
    titulo: "DANFSe",
    rota: `${R}/documentos/aud_5k8n2_d07/danfse`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Auditoria",
  },
];
