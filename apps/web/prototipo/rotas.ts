// Manifesto dos protótipos: cada tela com a rota real, os ids de exemplo e os estados que `?simular=` mostra.
// O índice `/prototipos` e os testes de acessibilidade e de teclado leem este arquivo, então tela nova entra
// aqui uma vez e passa a ser conferida. Cada área declara as suas telas em `areas/<area>.ts`; este arquivo só as
// agrega, uma linha por área, em ordem alfabética (área nova = arquivo novo + uma linha aqui).
import { telasAcesso } from "./areas/acesso";
import { telasAdministracao } from "./areas/administracao";
import { telasAuditoria } from "./areas/auditoria";
import { telasAvisos } from "./areas/avisos";
import type { TelaPrototipada } from "./areas/comuns";
import { telasContaEPlano } from "./areas/conta-e-plano";
import { telasDesenvolvedores } from "./areas/desenvolvedores";
import { telasEmpresasAtendidas } from "./areas/empresas-atendidas";
import { telasItensEClassificacao } from "./areas/itens-e-classificacao";
import { telasSimulacao } from "./areas/simulacao";
import { telasSimuladorPublico } from "./areas/simulador-publico";
import { telasTabelasEVersoes } from "./areas/tabelas-e-versoes";
import { telasTransicaoDaReforma } from "./areas/transicao-da-reforma";

export type { TelaPrototipada } from "./areas/comuns";

export const telas: TelaPrototipada[] = [
  ...telasAcesso,
  ...telasAdministracao,
  ...telasAuditoria,
  ...telasAvisos,
  ...telasContaEPlano,
  ...telasDesenvolvedores,
  ...telasEmpresasAtendidas,
  ...telasItensEClassificacao,
  ...telasSimulacao,
  ...telasSimuladorPublico,
  ...telasTabelasEVersoes,
  ...telasTransicaoDaReforma,
];

export const urlDoEstado = (rota: string, estado: string) =>
  estado === "completo" ? rota : `${rota}${rota.includes("?") ? "&" : "?"}simular=${estado}`;
