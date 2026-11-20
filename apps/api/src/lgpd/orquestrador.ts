import type { Contexto, Modulo, TransacaoDoModulo } from "../modulo.ts";

// Ordem de exclusão respeitando FKs entre módulos (filhos antes dos pais).
const ORDEM_EXCLUSAO = [
  "classificacao",
  "simulacao",
  "avisos",
  "importacao",
  "catalogo",
  "empresasAtendidas",
  "sugestaoIa",
  "planos",
  "assinaturas",
  "contas",
] as const;

const porNome = (lista: readonly Modulo[]) => new Map(lista.map((m) => [m.nome, m]));

export const modulosComExportacao = (lista: readonly Modulo[]) =>
  lista.filter(
    (m): m is Modulo & { exportarDadosDaConta: NonNullable<Modulo["exportarDadosDaConta"]> } =>
      Boolean(m.exportarDadosDaConta),
  );

export const exportarTodosOsModulos = async (
  contaId: string,
  db: Contexto["db"],
  lista: readonly Modulo[],
) => {
  const partes: Record<string, unknown> = {};
  for (const modulo of modulosComExportacao(lista)) {
    partes[modulo.nome] = await modulo.exportarDadosDaConta(contaId, db);
  }
  return partes;
};

export const excluirDadosDeTodosOsModulos = async (
  contaId: string,
  tx: TransacaoDoModulo,
  lista: readonly Modulo[],
) => {
  const mapa = porNome(lista);
  for (const nome of ORDEM_EXCLUSAO) {
    const modulo = mapa.get(nome);
    await modulo?.excluirDadosDaConta?.(contaId, tx);
  }
};
