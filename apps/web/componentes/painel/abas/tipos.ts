// Aba da Empresa atendida declarada pela área dona dela, em `abas/<area>.ts`; `abas-da-empresa.tsx` só agrega.
export type AbaDaArea = {
  // Posição entre as abas (de 10 em 10, para caber outra no meio).
  ordem: number;
  // Caminho depois de `/empresas/<id>`; vazio para a Visão geral.
  href: string;
  rotulo: string;
  // Segmento da URL em que a aba está atual.
  chave: string;
  contagem?: (empresa: { totalItens: number }) => number;
  // Aba Pro: no Plano Gratuito aparece com a marca Pro e abre a explicação (D8, Q15).
  recursoPro?: true;
};
