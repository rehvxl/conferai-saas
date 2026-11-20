import { useState } from "react";
import { BlocoRastreabilidade } from "../../componentes/ui/bloco-rastreabilidade";
import { Botao } from "../../componentes/ui/botao";
import { CabecalhoPagina } from "../../componentes/ui/cabecalho-pagina";
import { AreaTexto, Campo } from "../../componentes/ui/campo";
import { CampoArquivo } from "../../componentes/ui/campo-arquivo";
import { Definicoes } from "../../componentes/ui/definicoes";
import { DialogoAtalhos } from "../../componentes/ui/dialogo-atalhos";
import { FaixaTarefa } from "../../componentes/ui/faixa-tarefa";
import { FiltroEstados } from "../../componentes/ui/filtro-estados";
import { HistoricoEventos } from "../../componentes/ui/historico-eventos";
import { IconeARevisar, IconeConfirmada, IconeSugerida } from "../../componentes/ui/icones";
import { MedidorUso } from "../../componentes/ui/medidor-uso";
import { MenuSuspenso } from "../../componentes/ui/menu-suspenso";
import { NavegacaoAbas } from "../../componentes/ui/navegacao-abas";
import { Paginacao } from "../../componentes/ui/paginacao";
import { SeloMudanca } from "../../componentes/ui/selo-mudanca";
import { Tecla } from "../../componentes/ui/tecla";
import { Amostra, Estados, Nota } from "../amostra";
import { versao } from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Painel" };

const grupos = [
  {
    titulo: "Em qualquer tela",
    atalhos: [
      { teclas: "Ctrl/⌘ K", acao: "Busca e comandos" },
      { teclas: "g e", acao: "Ir para Empresas atendidas" },
    ],
  },
  {
    titulo: "Itens e painel do Item",
    atalhos: [
      { teclas: "c", acao: "Confirmar a Classificação do Item aberto" },
      { teclas: "r", acao: "Reabrir uma Classificação confirmada" },
    ],
  },
];

export const Menus = () => (
  <Pagina titulo="Menu suspenso">
    <Nota>
      Menu de navegação ou de ações (Avulsas, Conta, Exportar). Setas movem, Enter escolhe, Esc
      fecha e o foco volta ao gatilho. Não é modal: o resto da página continua na árvore de
      acessibilidade.
    </Nota>
    <div className="flex min-h-72 flex-wrap items-start gap-6">
      <Amostra titulo="Aberto">
        <MenuSuspenso
          rotulo="Exportar"
          abertoInicial
          gatilho={
            <>
              Exportar <Tecla>Shift E</Tecla>
            </>
          }
          itens={[
            { rotulo: "Planilha, com as colunas da tela", aoEscolher: () => {} },
            { rotulo: "PDF, com o bloco de rastreabilidade", aoEscolher: () => {} },
            {
              rotulo: "Item desabilitado",
              desabilitado: true,
              aoEscolher: () => {},
              separador: true,
            },
          ]}
        />
      </Amostra>
      <Amostra titulo="Fechado, fantasma">
        <MenuSuspenso
          rotulo="Conta"
          variante="fantasma"
          gatilho="Conta"
          itens={[{ rotulo: "Conta", href: "/conta" }]}
        />
      </Amostra>
    </div>
  </Pagina>
);

export const AbasEFiltros = () => (
  <Pagina titulo="Abas de rota, filtros e paginação">
    <Nota>
      As abas por rota levam a uma URL e marcam a atual com `aria-current`. O filtro por estado é um
      conjunto de links com a contagem em mono; a opção ativa leva contorno de tinta. A paginação
      substitui a entrada do histórico.
    </Nota>
    <Secao titulo="Abas por rota">
      <NavegacaoAbas
        rotulo="Seções da Empresa atendida"
        abas={[
          { href: "#visao", rotulo: "Visão geral" },
          { href: "#itens", rotulo: "Itens", contagem: 60, atual: true },
          { href: "#simulacoes", rotulo: "Simulações" },
          { href: "#auditorias", rotulo: "Auditorias", recursoPro: true },
        ]}
      />
    </Secao>
    <Secao titulo="Filtro por estado">
      <FiltroEstados
        rotulo="Filtro por estado da Classificação"
        opcoes={[
          { rotulo: "Todos", contagem: 60, href: "#todos" },
          { rotulo: "Sem Classificação", contagem: 8, href: "#sem" },
          {
            rotulo: "Sugeridas",
            contagem: 14,
            href: "#sug",
            ativo: true,
            icone: <IconeSugerida width={14} height={14} />,
          },
          {
            rotulo: "A revisar",
            contagem: 3,
            href: "#rev",
            icone: <IconeARevisar width={14} height={14} />,
          },
          {
            rotulo: "Confirmadas",
            contagem: 38,
            href: "#conf",
            icone: <IconeConfirmada width={14} height={14} />,
          },
        ]}
      />
    </Secao>
    <Secao titulo="Paginação, primeira e última página">
      <div className="flex max-w-xl flex-col gap-4">
        <Paginacao pagina={1} paginas={3} hrefDe={(n) => `#pagina-${n}`} />
        <Paginacao pagina={3} paginas={3} hrefDe={(n) => `#pagina-${n}`} />
      </div>
    </Secao>
    <Secao titulo="Cabeçalho de página">
      <CabecalhoPagina
        titulo="Itens"
        descricao="60 Itens, 14 sugeridos, 3 a revisar"
        acoes={
          <>
            <Botao variante="primario">Novo Item</Botao>
            <Botao>Importar planilha</Botao>
          </>
        }
      />
    </Secao>
  </Pagina>
);

export const TarefaEmSegundoPlano = () => (
  <Pagina titulo="Tarefa em segundo plano na tela">
    <Nota>
      Diz o que está fazendo, a Versão das tabelas usada e a contagem; deixa sair da tela e avisa ao
      concluir. Preenchimento chapado, sem sombra.
    </Nota>
    <div className="max-w-2xl">
      <FaixaTarefa
        titulo="Classificando os Itens sem Classificação"
        feitos={31}
        total={85}
        versaoId={versao.id}
        aoCancelar={() => {}}
      />
    </div>
    <p className="texto-legenda text-grafite">
      Auditoria: a unidade é o documento e a Versão das tabelas é a vigente na data de cada um.
    </p>
    <div className="max-w-2xl">
      <FaixaTarefa
        titulo="Conferindo os documentos da Auditoria"
        feitos={24}
        total={60}
        unidade="documentos"
        versaoRotulo="Versões das tabelas, a vigente na data de cada documento:"
        versaoId="T-0043, T-0042"
        aoCancelar={() => {}}
      />
    </div>
    <p className="texto-legenda text-grafite">
      Etapa que depende da tela aberta (envio de arquivos): o texto pede para ficar, em vez de
      oferecer sair.
    </p>
    <div className="max-w-2xl">
      <FaixaTarefa
        titulo="Enviando os arquivos"
        feitos={11}
        total={24}
        unidade="arquivos"
        podeSair={false}
        versaoRotulo="Versões das tabelas, a vigente na data de cada documento:"
        versaoId="T-0043, T-0042"
      />
    </div>
  </Pagina>
);

export const CamposDoPainel = () => {
  const [texto, setTexto] = useState("");
  return (
    <Pagina titulo="Arquivo e texto longo">
      <Nota>
        Escolha de arquivo nativa, no estilo de campo do sistema, e área de texto para motivos e
        observações. Rótulo sempre visível, erro com ícone e saída.
      </Nota>
      <Estados colunas="22rem">
        <Amostra titulo="Arquivo">
          <div className="w-full">
            <Campo
              rotulo="Planilha de Itens"
              ajuda="CSV ou XLSX, com a primeira linha com os nomes das colunas."
            >
              {(p) => <CampoArquivo {...p} accept=".csv,.xlsx" />}
            </Campo>
          </div>
        </Amostra>
        <Amostra titulo="Arquivo, com erro">
          <div className="w-full">
            <Campo
              rotulo="Planilha de Itens"
              erro="O arquivo não é CSV nem XLSX. Salve a planilha num desses formatos."
            >
              {(p) => <CampoArquivo {...p} accept=".csv,.xlsx" />}
            </Campo>
          </div>
        </Amostra>
        <Amostra titulo="Texto longo">
          <div className="w-full">
            <Campo rotulo="Motivo" ajuda="Fica registrado no histórico.">
              {(p) => <AreaTexto {...p} value={texto} onChange={(e) => setTexto(e.target.value)} />}
            </Campo>
          </div>
        </Amostra>
        <Amostra titulo="Texto longo, com erro">
          <div className="w-full">
            <Campo rotulo="Motivo" erro="Diga o motivo da concessão. Ele fica registrado.">
              {(p) => <AreaTexto {...p} />}
            </Campo>
          </div>
        </Amostra>
        <Amostra titulo="Texto longo, desabilitado">
          <div className="w-full">
            <Campo rotulo="Motivo">
              {(p) => <AreaTexto {...p} disabled defaultValue="Teste com contador convidado" />}
            </Campo>
          </div>
        </Amostra>
      </Estados>
    </Pagina>
  );
};

export const DefinicoesEUso = () => (
  <Pagina titulo="Definições, uso do Plano e bloco da Simulação">
    <Nota>
      Lista de rótulo e valor para dados cadastrais e do Plano. O medidor diz “usadas de limite” e,
      perto do limite (80%) ou no limite, o estado em texto com ícone, nunca só em cor.
    </Nota>
    <Secao titulo="Definições">
      <Definicoes
        itens={[
          { rotulo: "Plano", valor: "Pro, R$ 99 por mês, no cartão" },
          { rotulo: "Situação", valor: "Assinatura do Pro ativa" },
          { rotulo: "Próxima cobrança", valor: <span className="texto-codigo">01/12/2026</span> },
        ]}
      />
    </Secao>
    <Secao titulo="Medidor de uso">
      <div className="grid max-w-xl gap-4">
        <MedidorUso
          rotulo="Classificações, dentro do limite"
          usadas={310}
          limite={1000}
          renovacao="01/12/2026"
        />
        <MedidorUso
          rotulo="Classificações, perto do limite"
          usadas={812}
          limite={1000}
          renovacao="01/12/2026"
        />
        <MedidorUso rotulo="Simulações, no limite" usadas={20} limite={20} renovacao="01/12/2026" />
        <MedidorUso rotulo="Empresas atendidas, ilimitadas" usadas={8} limite={null} />
      </div>
    </Secao>
    <Secao titulo="Bloco de rastreabilidade de uma Simulação">
      <BlocoRastreabilidade
        versao={versao}
        extras={[
          { rotulo: "Data da operação", valor: <span className="texto-codigo">19/11/2026</span> },
          { rotulo: "Classificações usadas", valor: "2 confirmadas, 1 sugerida" },
          { rotulo: "Base legal", valor: "Por Item, na tabela do resultado" },
        ]}
      />
    </Secao>
  </Pagina>
);

export const HistoricoEMudancas = () => (
  <Pagina titulo="Histórico da Classificação e mudanças entre Versões">
    <Nota>
      O histórico é só acréscimo: cada evento com data, Conta, ação e Versão das tabelas. A mudança
      entre Versões usa ícone e rótulo em texto, sem cor de estado.
    </Nota>
    <Secao titulo="Histórico, aberto">
      <div className="max-w-xl">
        <HistoricoEventos
          abertoInicial
          eventos={[
            { em: "2026-10-03", conta: "IA", acao: "sugerida por IA", versaoId: "T-0042" },
            {
              em: "2026-10-04",
              conta: "contador@exemplo.com.br",
              acao: "confirmada",
              versaoId: "T-0042",
            },
            {
              em: "2026-11-19",
              conta: "contador@exemplo.com.br",
              acao: "revisão registrada, Classificação mantida confirmada",
              versaoId: "T-0043",
            },
          ]}
        />
      </div>
    </Secao>
    <Secao titulo="Mudança entre Versões">
      <div className="flex flex-wrap gap-3">
        <SeloMudanca mudanca="acrescentado" />
        <SeloMudanca mudanca="removido" />
        <SeloMudanca mudanca="alterado" />
      </div>
    </Secao>
  </Pagina>
);

export const ListaDeAtalhos = () => {
  const [aberto, setAberto] = useState(true);
  return (
    <Pagina titulo="Lista de atalhos">
      <Nota>
        `?` abre a lista de atalhos da tela. Atalhos de uma tecla só valem fora de campo de texto e
        podem ser desligados em Preferências (WCAG 2.1.4).
      </Nota>
      <div>
        <Botao onClick={() => setAberto(true)}>Abrir a lista de atalhos</Botao>
      </div>
      <DialogoAtalhos
        aberto={aberto}
        aoMudarAberto={setAberto}
        grupos={grupos}
        hrefPreferencias="#preferencias"
      />
    </Pagina>
  );
};
