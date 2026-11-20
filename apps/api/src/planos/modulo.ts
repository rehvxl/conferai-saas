import { contarEmpresasDaConta } from "../empresas-atendidas/servico.ts";
import { ganchosLgpdPlanos } from "../lgpd/ganchos.ts";
import { definirModulo } from "../modulo.ts";
import { registrarPlanos } from "./rotas.ts";
import { criarPlanos, type Planos } from "./servico.ts";

declare module "../modulo.ts" {
  interface DependenciasDosModulos {
    // Substitui a contagem real de Empresas atendidas (arquivadas inclusive, Q12): só para o teste de Planos.
    contarEmpresas?: (contaId: string) => Promise<number>;
  }
  interface ServicosDosModulos {
    planos: Planos;
  }
}

export const moduloPlanos = definirModulo({
  nome: "planos",
  criar: ({ db, agora, dependencias, servicos }) =>
    criarPlanos({
      db,
      contas: servicos.contas,
      assinaturas: servicos.assinaturas,
      agora,
      contarEmpresas:
        dependencias.contarEmpresas ?? ((contaId) => contarEmpresasDaConta(db, contaId)),
    }),
  rotas: (app) => registrarPlanos(app),
  ...ganchosLgpdPlanos,
});
