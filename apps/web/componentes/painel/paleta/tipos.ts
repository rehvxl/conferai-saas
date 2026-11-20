// Contribuição de uma área à paleta de comandos (Ctrl/⌘ K) e aos atalhos `g` (arquitetura de informação, 4.2 e
// 4.3). Cada área declara as suas em `paleta/<area>.ts`; `paleta.ts` só agrega, uma linha por área.
export type DestinoDaArea = {
  // Posição entre todos os destinos (de 10 em 10, para caber outro no meio).
  ordem: number;
  id: string;
  rotulo: string;
  // `g` + uma tecla.
  atalho: string;
  // Texto do atalho na lista de atalhos (`?`).
  ajuda: string;
  href: (ativaId?: string) => string;
};

export type AcaoDaArea = {
  ordem: number;
  id: string;
  rotulo: string;
  href: (ativaId?: string) => string;
};

export type PaletaDaArea = { destinos?: DestinoDaArea[]; acoes?: AcaoDaArea[] };

// `i`, `s` e `a` valem para a Empresa ativa; sem ela, levam à lista de Empresas atendidas.
export const daEmpresa = (secao: string) => (ativaId?: string) =>
  ativaId ? `/empresas/${ativaId}/${secao}` : "/empresas";
