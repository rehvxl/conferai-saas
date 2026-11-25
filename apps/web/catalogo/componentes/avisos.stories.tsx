import {
  Aviso,
  AvisoLimitePlano,
  AvisoResponsabilidade,
  AvisoTabelasDesatualizadas,
} from "../../componentes/ui/aviso";
import { Botao } from "../../componentes/ui/botao";
import { EstadoRegiao } from "../../componentes/ui/estado-regiao";
import { Nota } from "../amostra";
import { versao } from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Avisos e regiões" };

const verPlano = <Botao>Ver Plano</Botao>;

export const Avisos = () => (
  <Pagina titulo="Avisos">
    <Nota>
      Preenchimento sem borda lateral nem sombra, com ícone e título em texto: a cor nunca fala
      sozinha. Aviso usa a cor de “a revisar”, erro a de divergente, sucesso a de confirmada.
    </Nota>
    <Secao titulo="Tons">
      <div className="flex max-w-3xl flex-col gap-3">
        <Aviso tom="aviso" titulo="Cobertura parcial do Simples Nacional">
          A Simulação ainda não cobre o regime desta Empresa atendida por inteiro.
        </Aviso>
        <Aviso tom="erro" titulo="O arquivo não pôde ser lido">
          A planilha tem colunas que não reconhecemos. Baixe o modelo e tente de novo.
        </Aviso>
        <Aviso tom="sucesso" titulo="Classificação confirmada">
          Registrada com a sua Conta e a data de hoje.
        </Aviso>
        <Aviso tom="info" titulo="Nova Versão das tabelas disponível">
          Ela afeta 3 Itens confirmados desta Empresa atendida.
        </Aviso>
      </div>
    </Secao>
    <Secao titulo="Tabelas possivelmente desatualizadas">
      <div className="max-w-3xl">
        <AvisoTabelasDesatualizadas
          ultimaSincronizacao="12/11/2026"
          versaoId={versao.id}
          acao={<Botao>Ver Versões das tabelas</Botao>}
        />
      </div>
    </Secao>
    <Secao titulo="Limite do Plano, próximo e atingido">
      <div className="flex max-w-3xl flex-col gap-3">
        <AvisoLimitePlano
          recurso="classificacao"
          usado={18}
          limite={20}
          plano="Gratuito"
          acao={verPlano}
        />
        <AvisoLimitePlano
          recurso="classificacao"
          usado={20}
          limite={20}
          plano="Gratuito"
          acao={verPlano}
        />
        <AvisoLimitePlano recurso="empresa" usado={1} limite={1} plano="Gratuito" acao={verPlano} />
      </div>
    </Secao>
    <Secao titulo="Responsabilidade do profissional">
      <AvisoResponsabilidade />
    </Secao>
  </Pagina>
);

export const Regioes = () => (
  <Pagina titulo="Estados de região com dados">
    <Nota>
      Carregando mostra o esqueleto do que vem; vazio diz o que pertence ali e oferece uma ação;
      vazio de filtro oferece limpar filtros; erro diz o que quebrou, com repetir, e os dados
      carregados ficam abaixo.
    </Nota>
    <Secao titulo="Carregando">
      <EstadoRegiao tipo="carregando" titulo="Carregando os Itens" />
    </Secao>
    <Secao titulo="Carregando, na forma da tabela">
      <EstadoRegiao tipo="carregando" titulo="Carregando os Itens" forma="tabela" colunas={4} />
    </Secao>
    <Secao titulo="Carregando, na forma da lista">
      <EstadoRegiao tipo="carregando" titulo="Carregando as Simulações" forma="lista" linhas={3} />
    </Secao>
    <Secao titulo="Carregando, na forma do bloco">
      <EstadoRegiao tipo="carregando" titulo="Carregando o Item" forma="bloco" linhas={5} />
    </Secao>
    <Secao titulo="Carregando, só o indicador">
      <EstadoRegiao tipo="carregando" titulo="Carregando os avisos" forma="indicador" />
    </Secao>
    <Secao titulo="Vazio">
      <EstadoRegiao
        tipo="vazio"
        titulo="Esta Empresa atendida ainda não tem Itens"
        descricao="Itens são os produtos e serviços que recebem Classificação. Importe uma planilha ou crie o primeiro."
        acao={{ rotulo: "Importar planilha", aoClicar: () => {} }}
      />
    </Secao>
    <Secao titulo="Vazio de filtro">
      <EstadoRegiao
        tipo="vazio-filtro"
        titulo="Nenhum Item com esses filtros"
        descricao="Nenhum dos Itens atende à busca e ao estado escolhidos."
        acao={{ rotulo: "Limpar filtros", aoClicar: () => {} }}
      />
    </Secao>
    <Secao titulo="Erro, no lugar dos dados">
      <EstadoRegiao
        tipo="erro"
        titulo="Não foi possível carregar os Itens"
        descricao="O servidor não respondeu. Nada foi perdido."
        acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
      />
    </Secao>
    <Secao titulo="Erro em faixa, dados anteriores mantidos">
      <EstadoRegiao
        tipo="erro"
        faixa
        titulo="Não foi possível atualizar a lista"
        descricao="Mostramos os Itens da última leitura. Tente de novo."
        acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
      />
    </Secao>
  </Pagina>
);
