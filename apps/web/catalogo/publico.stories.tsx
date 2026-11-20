import { BlocoRastreabilidade, CabecalhoDoItem } from "../componentes/bloco-rastreabilidade";
import { Botao } from "../componentes/botao";
import { Logotipo, Simbolo } from "../componentes/logotipo";
import { Pagina, Secao } from "./ui";

export default { title: "Páginas públicas" };

export const BlocoDeRastreabilidadeEmUso = () => (
  <Pagina titulo="Bloco de rastreabilidade, como na landing">
    <p className="texto-corpo max-w-prose">
      O mesmo componente da landing: Sugerida com moldura simples tracejada e Confirmada com moldura
      dupla. Os valores são de preenchimento até o motor gerar Classificação.
    </p>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 bg-painel p-8 sm:grid-cols-2">
      <div className="col-span-full">
        <CabecalhoDoItem />
      </div>
      <BlocoRastreabilidade estado="sugerida" />
      <BlocoRastreabilidade estado="confirmada" />
    </div>
  </Pagina>
);

export const BotoesELogotipo = () => (
  <Pagina titulo="Botões e marca nas páginas públicas">
    <Secao titulo="Botões (um primário por tela)">
      <div className="flex flex-wrap items-center gap-4">
        <Botao href="#primario">Primário</Botao>
        <Botao href="#secundario" variante="secundario">
          Secundário
        </Botao>
        <Botao href="#terciario" variante="terciario">
          Terciário
        </Botao>
      </div>
    </Secao>
    <Secao titulo="Logotipo e símbolo (20 px e 32 px de altura no mínimo)">
      <div className="flex flex-wrap items-center gap-8">
        <Logotipo className="h-7 w-auto" />
        <Simbolo className="size-8" />
      </div>
    </Secao>
  </Pagina>
);
