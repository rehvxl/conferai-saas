// Manifesto dos protótipos da onda 4 (issue #19): chaves de API, documentação e sandbox da API, lote de
// Classificação e Simples Nacional. Mesmo formato e mesmos testes do manifesto da onda 1; `rotas.ts` só
// concatena esta lista. O app (M1 a M9) fica em `apps/app`, fora do Next.
import type { TelaPrototipada } from "./rotas";

const E = "/empresas/e_7k2m9q";
const regioes = ["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"];

export const telasOnda4: TelaPrototipada[] = [
  {
    id: "C6",
    titulo: "Chaves de API e consumo",
    rota: "/conta/chaves-api",
    estados: ["completo", "vazio", "sem-plano", "limite", "carregando", "erro"],
    grupo: "Conta e Plano",
  },
  {
    id: "P7",
    titulo: "Documentação da API, visão geral",
    rota: "/desenvolvedores",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P7b",
    titulo: "Documentação da API, referência",
    rota: "/desenvolvedores/referencia",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8",
    titulo: "Sandbox, casos de referência",
    rota: "/desenvolvedores/sandbox",
    estados: ["completo", "sem-chave", "carregando", "erro"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8b",
    titulo: "Sandbox, gerar grupos XML",
    rota: "/desenvolvedores/sandbox?aba=gerar",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8c",
    titulo: "Sandbox, verificar XML",
    rota: "/desenvolvedores/sandbox?aba=verificar",
    estados: ["completo", "xml-conforme", "xml-divergente", "xml-invalido"],
    grupo: "Desenvolvedores",
  },
  {
    id: "L1n",
    titulo: "Classificar em lote, início",
    rota: `${E}/itens/lotes/novo`,
    estados: ["completo", "folga", "carregando", "erro"],
    grupo: "Itens e Classificação",
  },
  {
    id: "L1",
    titulo: "Lote em andamento",
    rota: `${E}/itens/lotes/l_8c4n6`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Itens e Classificação",
  },
  {
    id: "L1b",
    titulo: "Lote concluído",
    rota: `${E}/itens/lotes/l_5m2q8`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "L1c",
    titulo: "Lote concluído com falhas",
    rota: `${E}/itens/lotes/l_2h7r3`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "L1d",
    titulo: "Lote interrompido pelo limite",
    rota: `${E}/itens/lotes/l_9d1k5`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "T7",
    titulo: "Simples Nacional",
    rota: "/tabelas/simples-nacional",
    estados: regioes,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T7b",
    titulo: "Simples Nacional, consulta por data",
    rota: "/tabelas/simples-nacional?em=2026-10-15",
    estados: ["completo"],
    grupo: "Tabelas e Versões",
  },
  {
    id: "T7c",
    titulo: "Simples Nacional, data fora do intervalo",
    rota: "/tabelas/simples-nacional?em=2026-01-15",
    estados: ["completo"],
    grupo: "Tabelas e Versões",
  },
];
