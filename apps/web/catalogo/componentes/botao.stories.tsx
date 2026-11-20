import { Botao } from "../../componentes/ui/botao";
import { IconeFechar } from "../../componentes/ui/icones";
import { Amostra, Estados, Nota } from "../amostra";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Botão" };

const variantes = [
  ["primario", "Primário", "Confirmar Classificação"],
  ["secundario", "Secundário", "Corrigir"],
  ["destrutivo", "Destrutivo", "Excluir Item"],
  ["fantasma", "Fantasma", "Ver histórico"],
] as const;

export const Variantes = () => (
  <Pagina titulo="Botão, variantes e estados">
    <Nota>
      Um primário por tela, em tinta (The One Ink Rule). Destrutivo em magenta de divergência, nunca
      em tijolo. Fantasma é o terciário do DESIGN.md: texto em nota, sublinhado. Desabilitado usa
      borda tracejada e texto em grafite, nunca só opacidade. Carregando mantém o foco no botão.
      Hover, ativo e foco aparecem simulados nesta tela; o comportamento real está nos testes de
      teclado.
    </Nota>
    {variantes.map(([v, titulo, rotulo]) => (
      <Secao key={v} titulo={titulo}>
        <Estados colunas="11rem">
          <Amostra titulo="Padrão">
            <Botao variante={v}>{rotulo}</Botao>
          </Amostra>
          <Amostra titulo="Hover">
            <Botao variante={v} data-simular="hover">
              {rotulo}
            </Botao>
          </Amostra>
          <Amostra titulo="Ativo">
            <Botao variante={v} data-simular="active">
              {rotulo}
            </Botao>
          </Amostra>
          <Amostra titulo="Foco">
            <Botao variante={v} data-simular="foco">
              {rotulo}
            </Botao>
          </Amostra>
          <Amostra titulo="Desabilitado">
            <Botao variante={v} disabled>
              {rotulo}
            </Botao>
          </Amostra>
          <Amostra titulo="Carregando">
            <Botao variante={v} carregando>
              {rotulo}
            </Botao>
          </Amostra>
        </Estados>
      </Secao>
    ))}
    <Secao titulo="Ícone">
      <Estados colunas="11rem">
        <Amostra titulo="Padrão">
          <Botao tamanho="icone" aria-label="Fechar">
            <IconeFechar />
          </Botao>
        </Amostra>
        <Amostra titulo="Foco">
          <Botao tamanho="icone" aria-label="Fechar" data-simular="foco">
            <IconeFechar />
          </Botao>
        </Amostra>
        <Amostra titulo="Desabilitado">
          <Botao tamanho="icone" aria-label="Fechar" disabled>
            <IconeFechar />
          </Botao>
        </Amostra>
      </Estados>
    </Secao>
  </Pagina>
);

export const DensidadeConfortavel = () => (
  <Pagina titulo="Botão, densidade confortável">
    <Nota>
      Com data-densidade="confortavel" (Preferências), o controle passa de 36 para 44 px sem mudar o
      componente.
    </Nota>
    <div data-densidade="confortavel" className="flex flex-wrap gap-3">
      <Botao variante="primario">Confirmar Classificação</Botao>
      <Botao>Corrigir</Botao>
      <Botao variante="fantasma">Ver histórico</Botao>
    </div>
  </Pagina>
);
