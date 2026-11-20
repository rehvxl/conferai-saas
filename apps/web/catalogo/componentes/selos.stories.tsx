import { CitacaoBaseLegal } from "../../componentes/ui/citacao-base-legal";
import { SeloEstado } from "../../componentes/ui/selo-estado";
import { SeloGravidade } from "../../componentes/ui/selo-gravidade";
import { SeloVersaoTabelas } from "../../componentes/ui/selo-versao-tabelas";
import { Amostra, Estados, Nota } from "../amostra";
import { baseLegal, trechoDeExemplo, versao } from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Selos e citações" };

export const SeloDeEstado = () => (
  <Pagina titulo="Selo de estado da Classificação">
    <Nota>
      Ícone, rótulo e cor, nessa ordem de peso: o estado nunca depende só da cor. Só a Confirmada
      leva moldura dupla de carimbo; a Sugerida, moldura simples tracejada e a origem (regra ou IA).
    </Nota>
    <Secao titulo="Estados">
      <Estados colunas="14rem">
        <Amostra titulo="Sugerida, por IA">
          <SeloEstado estado="sugerida" origem="ia" />
        </Amostra>
        <Amostra titulo="Sugerida, por regra">
          <SeloEstado estado="sugerida" origem="regra" />
        </Amostra>
        <Amostra titulo="A revisar">
          <SeloEstado estado="a-revisar" />
        </Amostra>
        <Amostra titulo="Confirmada">
          <span className="p-1">
            <SeloEstado estado="confirmada" />
          </span>
        </Amostra>
        <Amostra titulo="Divergente">
          <SeloEstado estado="divergente" />
        </Amostra>
      </Estados>
    </Secao>
    <Secao titulo="Em escala de cinza (a forma carrega o estado)">
      <div className="flex flex-wrap gap-6 grayscale">
        <SeloEstado estado="sugerida" origem="ia" />
        <SeloEstado estado="a-revisar" />
        <span className="p-1">
          <SeloEstado estado="confirmada" />
        </span>
        <SeloEstado estado="divergente" />
      </div>
    </Secao>
  </Pagina>
);

export const BaseLegalEVersao = () => (
  <Pagina titulo="Citação de base legal e selo de Versão das tabelas">
    <Nota>
      A base legal é link em azul-nota, sempre sublinhado, e o trecho fica à vista, nunca atrás de
      “ver mais”. Norma, dispositivo e trecho de exemplo, nenhum conferido contra a norma.
    </Nota>
    <Secao titulo="Citação">
      <CitacaoBaseLegal {...baseLegal} trecho={trechoDeExemplo} />
    </Secao>
    <Secao titulo="Foco no link">
      <span data-simular="foco" className="inline-block rounded-sm">
        <CitacaoBaseLegal {...baseLegal} trecho={trechoDeExemplo} />
      </span>
    </Secao>
    <Secao titulo="Versão das tabelas">
      <Estados colunas="22rem">
        <Amostra titulo="Padrão">
          <SeloVersaoTabelas versao={versao} />
        </Amostra>
        <Amostra titulo="Possivelmente desatualizada">
          <SeloVersaoTabelas versao={versao} desatualizada />
        </Amostra>
      </Estados>
    </Secao>
  </Pagina>
);

export const SeloDeGravidade = () => (
  <Pagina titulo="Selo de gravidade da divergência">
    <Nota>
      Gravidade de uma divergência da Auditoria: ícone, rótulo e cor, nessa ordem de peso. O peso
      visual cai da alta (magenta de divergência) à baixa (só contorno), e a gravidade nunca depende
      só da cor.
    </Nota>
    <Secao titulo="Gravidades">
      <Estados colunas="12rem">
        <Amostra titulo="Alta">
          <SeloGravidade gravidade="alta" />
        </Amostra>
        <Amostra titulo="Média">
          <SeloGravidade gravidade="media" />
        </Amostra>
        <Amostra titulo="Baixa">
          <SeloGravidade gravidade="baixa" />
        </Amostra>
      </Estados>
    </Secao>
    <Secao titulo="Em escala de cinza (a forma carrega a gravidade)">
      <div className="flex flex-wrap gap-6 grayscale">
        <SeloGravidade gravidade="alta" />
        <SeloGravidade gravidade="media" />
        <SeloGravidade gravidade="baixa" />
      </div>
    </Secao>
  </Pagina>
);
