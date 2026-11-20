import { AvisoTabelasDesatualizadas } from "../../componentes/ui/aviso";
import { BlocoRastreabilidade } from "../../componentes/ui/bloco-rastreabilidade";
import { EstadoRegiao } from "../../componentes/ui/estado-regiao";
import { MemoriaCalculo } from "../../componentes/ui/memoria-calculo";
import { Amostra, Estados, Nota } from "../amostra";
import { baseLegal, versao } from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Rastreabilidade" };

export const Bloco = () => (
  <Pagina titulo="Bloco de rastreabilidade">
    <Nota>
      O objeto-assinatura do produto: nota de rodapé, sem caixa, sem sombra e sem fundo. Filete de 2
      px em tinta no alto, rótulos em grafite e valores em duas colunas, estado como carimbo. Quem e
      quando só aparecem na Confirmada. Valores ilustrativos.
    </Nota>
    <Estados colunas="22rem">
      <Amostra titulo="Sugerida, IA">
        <BlocoRastreabilidade versao={versao} baseLegal={baseLegal} origem="ia" estado="sugerida" />
      </Amostra>
      <Amostra titulo="Sugerida, regra">
        <BlocoRastreabilidade
          versao={versao}
          baseLegal={baseLegal}
          origem="regra"
          estado="sugerida"
        />
      </Amostra>
      <Amostra titulo="A revisar">
        <BlocoRastreabilidade
          versao={versao}
          baseLegal={baseLegal}
          origem="ia"
          estado="a-revisar"
        />
      </Amostra>
      <Amostra titulo="Confirmada">
        <BlocoRastreabilidade
          versao={versao}
          baseLegal={baseLegal}
          origem="regra"
          estado="confirmada"
          confirmadaPor="Conta de exemplo"
          confirmadaEm="12/11/2026"
        />
      </Amostra>
    </Estados>
  </Pagina>
);

const etapas = [
  { etapa: "CBS", base: "1.000,00", aliquota: "10,0000%", valor: "100,00" },
  { etapa: "IBS", base: "1.000,00", aliquota: "20,0000%", valor: "200,00" },
];

const rastreabilidade = {
  versao,
  baseLegal,
  origem: "regra",
  estado: "confirmada",
  confirmadaPor: "Conta de exemplo",
  confirmadaEm: "12/11/2026",
} as const;

export const Memoria = () => (
  <Pagina titulo="Memória de cálculo">
    <MemoriaCalculo
      titulo="Simulação do Item de exemplo 01"
      etapas={etapas}
      total={{ rotulo: "Total", valor: "300,00" }}
      rastreabilidade={rastreabilidade}
      nota="Valores e alíquotas ilustrativos, sem relação com os vigentes. Cada número publicado é arredondado uma única vez, na casa do leiaute."
    />
  </Pagina>
);

export const MemoriaComItemSugerido = () => (
  <Pagina titulo="Memória de cálculo, Item apenas sugerido">
    <Nota>
      A Simulação com Item sugerido avisa isso onde o número aparece (história 59, princípio 4).
    </Nota>
    <MemoriaCalculo
      titulo="Simulação do Item de exemplo 02"
      etapas={etapas}
      total={{ rotulo: "Total", valor: "300,00" }}
      rastreabilidade={{
        ...rastreabilidade,
        origem: "ia",
        estado: "sugerida",
        confirmadaPor: undefined,
      }}
      nota="Este resultado usa uma Classificação sugerida, ainda não confirmada por você."
    />
  </Pagina>
);

export const VariasVersoes = () => (
  <Pagina titulo="Bloco de rastreabilidade, mais de uma Versão">
    <Nota>
      Um relatório de Auditoria abrange documentos de datas diferentes, e cada documento usa a
      Versão das tabelas vigente na data dele. O bloco lista as Versões distintas, com os documentos
      de cada uma.
    </Nota>
    <Estados colunas="24rem">
      <Amostra titulo="Duas Versões">
        <BlocoRastreabilidade
          versao={[
            { id: "T-0043", data: "03/11/2026", documentos: 11 },
            { id: "T-0042", data: "01/10/2026", documentos: 12 },
          ]}
          extras={[{ rotulo: "Base legal", valor: "Por divergência, na lista do relatório" }]}
        />
      </Amostra>
      <Amostra titulo="Uma Versão, um documento">
        <BlocoRastreabilidade
          versao={[{ ...versao, documentos: 1 }]}
          extras={[{ rotulo: "Base legal", valor: "Por divergência, na lista do relatório" }]}
        />
      </Amostra>
    </Estados>
  </Pagina>
);

export const MemoriaComTabelasDesatualizadas = () => (
  <Pagina titulo="Memória de cálculo, tabelas possivelmente desatualizadas">
    <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versao.id} />
    <MemoriaCalculo
      titulo="Simulação do Item de exemplo 01"
      etapas={etapas}
      total={{ rotulo: "Total", valor: "300,00" }}
      rastreabilidade={rastreabilidade}
    />
  </Pagina>
);

export const MemoriaCarregandoEErro = () => (
  <Pagina titulo="Memória de cálculo, carregando e erro">
    <Secao titulo="Carregando">
      <EstadoRegiao tipo="carregando" titulo="Calculando a Simulação" linhas={3} />
    </Secao>
    <Secao titulo="Erro">
      <EstadoRegiao
        tipo="erro"
        titulo="Não foi possível calcular a Simulação"
        descricao="O cálculo não terminou. Seus dados foram mantidos. Tente de novo."
        acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
      />
    </Secao>
  </Pagina>
);
