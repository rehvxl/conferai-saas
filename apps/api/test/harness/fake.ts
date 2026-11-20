import type { DependenciasDosModulos } from "../../src/modulo.ts";
import type { Portas } from "../../src/portas.ts";

// Convenção do harness (docs/arquitetura.md, "Módulos da API"): o módulo `<nome>` de `src/modulos.ts` pode ter o
// arquivo `modulos/<nome>.ts` aqui, com o fake dele como export padrão. O harness percorre a lista de módulos e
// junta o que cada fake traz; módulo novo não edita `harness.ts`.
export type FakeDeModulo<E = unknown> = {
  portas?: Partial<Portas>;
  dependencias?: Partial<DependenciasDosModulos>;
  // O que o teste enxerga em `harness.fakes.<nome>`.
  expor: E;
  encerrar?: () => void;
};

// Cada fake acrescenta a sua chave por declaration merging (`declare module "../fake.ts"`).
// biome-ignore lint/suspicious/noEmptyInterface: ponto de extensão por declaration merging
export interface FakesDosModulos {}

export type OpcoesDoHarness = {
  urlApi?: string;
  agora?: () => Date;
  // Opções por módulo, para o módulo que não está na lista abaixo: `{ meuModulo: { ... } }`.
  modulos?: Record<string, unknown>;
  // Google nos testes: o fake de login com Google (módulo `contas`).
  google?: boolean;
  // Modo `PROVEDORES_SIMULADOS`: Google e Stripe simulados no lugar dos fakes de porta (módulo `simulados`).
  simulado?: boolean;
  // Substitui a contagem de Empresas atendidas (módulo `planos`).
  contarEmpresas?: (contaId: string) => Promise<number>;
  // Stripe não configurado: a Assinatura fica indisponível (módulo `assinaturas`).
  semStripe?: boolean;
  // Configuração de Contas além do padrão de teste (módulo `contas`).
  contas?: Partial<DependenciasDosModulos["contas"]>;
  limitesTentativas?: DependenciasDosModulos["limitesTentativas"];
};

export type CriarFake<E = unknown> = (opcoes: OpcoesDoHarness) => FakeDeModulo<E>;
