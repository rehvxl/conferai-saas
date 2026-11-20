import { paletaAuditorias } from "./paleta/auditorias";
import { paletaAvisos } from "./paleta/avisos";
import { paletaConta } from "./paleta/conta";
import { paletaEmpresas } from "./paleta/empresas";
import { paletaItens } from "./paleta/itens";
import { paletaSimulacoes } from "./paleta/simulacoes";
import { paletaTabelas } from "./paleta/tabelas";
import type { PaletaDaArea } from "./paleta/tipos";

// Uma linha por área, em ordem alfabética; a posição na paleta vem do `ordem` de cada item. Área nova: arquivo
// novo em `paleta/` e uma linha aqui.
const areas: PaletaDaArea[] = [
  paletaAuditorias,
  paletaAvisos,
  paletaConta,
  paletaEmpresas,
  paletaItens,
  paletaSimulacoes,
  paletaTabelas,
];

const porOrdem = <T extends { ordem: number }>(itens: T[]) =>
  [...itens].sort((a, b) => a.ordem - b.ordem);

const destinosDeTodas = porOrdem(areas.flatMap((a) => a.destinos ?? []));

// Destinos da paleta e dos atalhos `g`.
export const irParaDestinos = (ativaId?: string) =>
  destinosDeTodas.map(({ id, rotulo, atalho, href }) => ({
    id,
    rotulo,
    atalho,
    href: href(ativaId),
  }));

export const acoesDaPaleta = (ativaId?: string) =>
  porOrdem(areas.flatMap((a) => a.acoes ?? [])).map(({ id, rotulo, href }) => ({
    id,
    rotulo,
    href: href(ativaId),
  }));

// Os atalhos `g` na lista de atalhos (`?`).
export const atalhosDeIrPara = destinosDeTodas.map(({ atalho, ajuda }) => ({
  teclas: atalho,
  acao: ajuda,
}));
