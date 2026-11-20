import { moduloAssinaturas } from "./assinaturas/modulo.ts";
import { moduloAvisos } from "./avisos/modulo.ts";
import { moduloCatalogo } from "./catalogo/modulo.ts";
import { moduloClassificacao } from "./classificacao/modulo.ts";
import { moduloContas } from "./contas/modulo.ts";
import { moduloEmail } from "./email/modulo.ts";
import { moduloEmpresasAtendidas } from "./empresas-atendidas/modulo.ts";
import { moduloImportacao } from "./importacao/modulo.ts";
import { moduloLgpd } from "./lgpd/modulo.ts";
import { moduloPlanos } from "./planos/modulo.ts";
import { moduloSimplesNacional } from "./simples-nacional/modulo.ts";
import { moduloSimulacao } from "./simulacao/modulo.ts";
import { moduloSimulados } from "./simulados/modulo.ts";
import { moduloSugestaoIa } from "./sugestao-ia/modulo.ts";
import { moduloTabelas } from "./tabelas/modulo.ts";

// Os módulos da API, um por linha, em ordem alfabética. Módulo novo = diretório novo com um `modulo.ts` + uma
// linha aqui; `app.ts`, `main.ts`, `config.ts`, o worker e o harness de testes só percorrem esta lista.
export const modulos = [
  moduloAssinaturas,
  moduloAvisos,
  moduloCatalogo,
  moduloClassificacao,
  moduloContas,
  moduloEmail,
  moduloEmpresasAtendidas,
  moduloImportacao,
  moduloLgpd,
  moduloPlanos,
  moduloSimplesNacional,
  moduloSimulacao,
  moduloSimulados,
  moduloSugestaoIa,
  moduloTabelas,
] as const;
