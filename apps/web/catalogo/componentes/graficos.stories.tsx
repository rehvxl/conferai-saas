import {
  barrasDaTransicao,
  descricaoDaTransicao,
  linhasDosCenarios,
} from "../../componentes/transicao/series";
import { EstadoRegiao } from "../../componentes/ui/estado-regiao";
import { GraficoDeBarrasEmpilhadas, GraficoDeLinhas } from "../../componentes/ui/grafico";
import { calcularTransicao } from "../../dominio/projecao";
import { Amostra, Nota } from "../amostra";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Gráficos" };

// Valores de exemplo: nenhum é de empresa, tabela ou alíquota real; o cronograma é ilustrativo.
const linhas = [{ base: "120000.00" }, { base: "80000.00", reducao: "60.00" }];
const carga = { federal: "9.25", subnacional: "17.00" };
const comAntes = calcularTransicao({ linhas, ufDestino: "SP", cargaAtual: carga });
const semAntes = calcularTransicao({ linhas, ufDestino: "SP" });
const pe = calcularTransicao({
  linhas: [linhas[0] as { base: string }],
  ufDestino: "PE",
  cargaAtual: { federal: "9.25", subnacional: "12.00" },
});
const mgMenor = calcularTransicao({
  linhas: [{ base: "90000.00" }, { base: "80000.00", reducao: "60.00" }],
  ufDestino: "MG",
  cargaAtual: carga,
});

export const BarrasEmpilhadas = () => (
  <Pagina titulo="Gráfico de barras empilhadas">
    <Nota>
      Partes de um todo ao longo dos anos. Cada série tem textura própria (sólido, hachura, pontos)
      e a legenda usa a mesma forma, então o gráfico não depende da cor. A linha tracejada é o
      &quot;antes&quot;. Os números estão numa tabela na mesma tela; o gráfico a repete.
    </Nota>
    <Secao titulo="Com a carga atual informada">
      <GraficoDeBarrasEmpilhadas
        titulo="Carga por ano, de 2026 a 2033"
        descricao={descricaoDaTransicao(comAntes)}
        {...barrasDaTransicao(comAntes)}
      />
    </Secao>
    <Secao titulo="Sem carga atual informada">
      <GraficoDeBarrasEmpilhadas
        titulo="CBS e IBS por ano, de 2026 a 2033"
        descricao={descricaoDaTransicao(semAntes)}
        {...barrasDaTransicao(semAntes)}
      />
    </Secao>
  </Pagina>
);

export const Linhas = () => (
  <Pagina titulo="Gráfico de linhas">
    <Nota>
      Uma série por Cenário, no máximo três, num só eixo. Cada uma tem traço e marcador próprios.
    </Nota>
    <Secao titulo="Três Cenários">
      <GraficoDeLinhas
        titulo="Carga total por ano"
        descricao="Três Cenários de 2026 a 2033."
        categorias={comAntes.anos.map((a) => String(a.ano))}
        series={linhasDosCenarios([
          { id: "a", rotulo: "Mix atual, vendas em SP", transicao: comAntes },
          { id: "b", rotulo: "Mix menor, vendas para MG", transicao: mgMenor },
          { id: "c", rotulo: "Só o primeiro Item, vendas para PE", transicao: pe },
        ])}
      />
    </Secao>
    <Secao titulo="Dois Cenários">
      <GraficoDeLinhas
        titulo="Carga total por ano"
        descricao="Dois Cenários de 2026 a 2033."
        categorias={comAntes.anos.map((a) => String(a.ano))}
        series={linhasDosCenarios([
          { id: "a", rotulo: "Mix atual, vendas em SP", transicao: comAntes },
          { id: "b", rotulo: "Mix menor, vendas para MG", transicao: mgMenor },
        ])}
      />
    </Secao>
  </Pagina>
);

export const Estados = () => (
  <Pagina titulo="Gráfico, estados da região">
    <Nota>
      O gráfico não tem estados próprios: a região que o contém mostra carregando, vazio e erro com
      os mesmos componentes das tabelas (arquitetura de informação, 7.2).
    </Nota>
    <div className="grid gap-6 lg:grid-cols-3">
      <Amostra titulo="Carregando">
        <div className="w-full">
          <EstadoRegiao tipo="carregando" titulo="Calculando a transição" linhas={4} />
        </div>
      </Amostra>
      <Amostra titulo="Vazio">
        <EstadoRegiao
          tipo="vazio"
          titulo="Nada para desenhar ainda"
          descricao="Adicione Itens do catálogo ao Cenário para ver a transição ano a ano."
          acao={{ rotulo: "Adicionar Itens", aoClicar: () => {} }}
        />
      </Amostra>
      <Amostra titulo="Erro">
        <EstadoRegiao
          tipo="erro"
          titulo="Não foi possível calcular"
          descricao="O motor não respondeu. Os dados informados foram mantidos."
          acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
        />
      </Amostra>
    </div>
  </Pagina>
);
