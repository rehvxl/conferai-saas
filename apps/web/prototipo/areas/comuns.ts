// Tipo e constantes que as áreas do manifesto dos protótipos compartilham.
export type TelaPrototipada = {
  id: string;
  titulo: string;
  rota: string;
  // Estados simulados; "completo" é a rota sem `simular`.
  estados: string[];
  // Ligada à API real (sem `?simular=`): precisa do backend, então os testes de protótipo (sem backend) a
  // pulam e o e2e (`playwright.e2e.config.ts`) a confere contra a API com Postgres e carga inicial.
  comApi?: true;
  grupo:
    | "Acesso"
    | "Empresas atendidas"
    | "Itens e Classificação"
    | "Simulação"
    | "Tabelas e Versões"
    | "Avisos"
    | "Conta e Plano"
    | "Administração"
    | "Transição da reforma"
    | "Simulador público"
    | "Auditoria"
    | "Desenvolvedores";
};

export const E = "/empresas/e_7k2m9q";
export const regioes = ["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"];
export const lerERepetir = ["completo", "carregando", "erro", "desatualizadas"];
