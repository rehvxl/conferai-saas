import { useCallback, useState } from "react";
import { Abas } from "../../componentes/ui/abas";
import { Aviso, AvisoResponsabilidade } from "../../componentes/ui/aviso";
import { BlocoRastreabilidade } from "../../componentes/ui/bloco-rastreabilidade";
import { Botao } from "../../componentes/ui/botao";
import { PainelMestreDetalhe } from "../../componentes/ui/mestre-detalhe";
import {
  GatilhoPaleta,
  PaletaComandos,
  useAtalhoPaleta,
} from "../../componentes/ui/paleta-comandos";
import { SeloEstado } from "../../componentes/ui/selo-estado";
import { type Coluna, TabelaDensa } from "../../componentes/ui/tabela";
import { Tecla } from "../../componentes/ui/tecla";
import { Nota } from "../amostra";
import {
  acoes,
  baseLegal,
  destinos,
  empresas,
  type ItemDeExemplo,
  itens,
  versao,
} from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Navegação" };

export const AbasDaEmpresa = () => {
  const [v, setV] = useState("itens");
  const texto = (t: string) => <p className="texto-corpo text-grafite">{t}</p>;
  return (
    <Pagina titulo="Abas da Empresa atendida">
      <Nota>
        A aba ativa leva filete de 2 px em tinta e texto em tinta. Setas movem o foco entre as abas,
        Tab sai da lista. Auditorias é recurso de outro Plano: aparece com a marca Pro e abre a
        explicação, em vez de sumir.
      </Nota>
      <Abas
        rotulo="Seções da Empresa atendida"
        value={v}
        onValueChange={setV}
        abas={[
          { valor: "visao", rotulo: "Visão geral", conteudo: texto("Resumo da Empresa atendida.") },
          {
            valor: "itens",
            rotulo: "Itens",
            contagem: 312,
            conteudo: texto("312 Itens, 47 sugeridos, 3 divergentes."),
          },
          {
            valor: "simulacoes",
            rotulo: "Simulações",
            contagem: 18,
            conteudo: texto("Últimas Simulações."),
          },
          {
            valor: "auditorias",
            rotulo: "Auditorias",
            recursoPro: true,
            conteudo: texto("Auditoria é do Plano Pro. Veja o que ela faz."),
          },
          { valor: "dados", rotulo: "Dados", conteudo: texto("Dados cadastrais.") },
        ]}
      />
      <Secao titulo="Foco na aba">
        <div data-simular="foco" className="inline-flex h-(--controle) items-center px-3">
          <span className="texto-rotulo">Aba com foco</span>
        </div>
      </Secao>
    </Pagina>
  );
};

const PaletaDemo = ({
  inicial,
  busca,
  ...p
}: Partial<Parameters<typeof PaletaComandos>[0]> & { inicial?: boolean; busca?: string }) => {
  const [aberta, setAberta] = useState(inicial ?? true);
  const [msg, setMsg] = useState("");
  const abrir = useCallback(() => setAberta(true), []);
  useAtalhoPaleta(abrir);
  return (
    <div className="flex flex-col gap-3">
      <GatilhoPaleta aoClicar={abrir} />
      <p aria-live="polite" className="texto-legenda text-grafite">
        {msg}
      </p>
      <PaletaComandos
        aberta={aberta}
        aoMudarAberta={setAberta}
        empresas={empresas}
        ativaId="1"
        irPara={destinos}
        acoes={acoes}
        aoEscolherEmpresa={(e, aba) => setMsg(`Abre ${e.razaoSocial}${aba ? " em nova aba" : ""}`)}
        aoEscolherDestino={(d) => setMsg(`Vai para ${d.rotulo}`)}
        aoCadastrarComCnpj={(c) => setMsg(`Cadastrar com ${c}`)}
        buscaInicial={busca}
        {...p}
      />
    </div>
  );
};

export const PaletaAberta = () => (
  <Pagina titulo="Paleta de comandos, aberta">
    <Nota>
      Ctrl/⌘ K abre em qualquer tela. Sem digitar: as Empresas atendidas recentes, depois Ir para e
      Ações. Enter abre a Empresa; Shift+Enter, em nova aba; Esc fecha e o foco volta ao botão.
    </Nota>
    <PaletaDemo />
  </Pagina>
);

export const PaletaFechada = () => (
  <Pagina titulo="Paleta de comandos, gatilho">
    <Nota>
      Tecle <Tecla>Ctrl/⌘ K</Tecla> ou use o botão.
    </Nota>
    <PaletaDemo inicial={false} />
  </Pagina>
);

export const PaletaBuscando = () => (
  <Pagina titulo="Paleta de comandos, buscando">
    <PaletaDemo busca="exemplo 03" />
  </Pagina>
);

export const PaletaPorCnpjParcial = () => (
  <Pagina titulo="Paleta de comandos, CNPJ parcial sem pontuação">
    <PaletaDemo busca="444777" />
  </Pagina>
);

export const PaletaCnpjSemCadastro = () => (
  <Pagina titulo="Paleta de comandos, CNPJ válido sem cadastro">
    <PaletaDemo busca="40.100.200/0001-30" />
  </Pagina>
);

export const PaletaSemResultado = () => (
  <Pagina titulo="Paleta de comandos, sem resultado">
    <PaletaDemo busca="zzzz" />
  </Pagina>
);

export const PaletaCarteiraVazia = () => (
  <Pagina titulo="Paleta de comandos, carteira vazia">
    <PaletaDemo empresas={[]} acoes={[acoes[0] as (typeof acoes)[number]]} />
  </Pagina>
);

export const PaletaCarregando = () => (
  <Pagina titulo="Paleta de comandos, carregando">
    <PaletaDemo carregando />
  </Pagina>
);

const colunas: Coluna<ItemDeExemplo>[] = [
  { id: "descricao", titulo: "Descrição", celula: (i) => i.descricao },
  { id: "codigo", titulo: "NCM ou NBS", tipo: "codigo", celula: (i) => i.codigo },
  {
    id: "estado",
    titulo: "Estado",
    celula: (i) => (
      <span className="inline-block px-1">
        <SeloEstado estado={i.estado} origem={i.origem} />
      </span>
    ),
  },
];

export const ItensComPainel = ({ inicialAberto = true }: { inicialAberto?: boolean }) => {
  const [id, setId] = useState<string | undefined>(inicialAberto ? "02" : undefined);
  const item = itens.find((i) => i.id === id);
  return (
    <Pagina titulo="Itens, lista com painel do Item">
      <Nota>
        Mestre-detalhe: a lista ao lado e o painel do Item aberto, com o bloco de rastreabilidade na
        primeira dobra, ao lado do estado e antes da decisão. Enter abre sem confirmar. Esc fecha e
        o foco volta à linha. Abaixo de 1024 px o painel ocupa o lugar da lista.
      </Nota>
      <PainelMestreDetalhe
        aberto={!!item}
        aoFechar={() => setId(undefined)}
        tituloDetalhe="Painel do Item"
        lista={
          <TabelaDensa
            rotulo="Itens da Empresa atendida"
            colunas={colunas}
            linhas={itens.slice(0, 8)}
            idDa={(i) => i.id}
            rotuloDaLinha={(i) => i.descricao}
            aoAbrir={(i) => setId(i.id)}
          />
        }
        detalhe={
          item && (
            <>
              <div className="flex flex-col gap-1">
                <h2 className="texto-titulo-bloco">{item.descricao}</h2>
                <p className="texto-legenda text-grafite">
                  NCM ou NBS informado <span className="texto-codigo">{item.codigo}</span>
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <SeloEstado estado={item.estado} origem={item.origem} />
                <p className="texto-numero">
                  CST {item.cst}, cClassTrib {item.cClassTrib}
                </p>
              </div>
              <BlocoRastreabilidade
                versao={versao}
                baseLegal={baseLegal}
                origem={item.origem}
                estado={item.estado}
                confirmadaPor={item.estado === "confirmada" ? "Conta de exemplo" : undefined}
                confirmadaEm="12/11/2026"
              />
              {item.estado !== "confirmada" && <AvisoResponsabilidade />}
              <div className="flex flex-wrap gap-2">
                {item.estado === "confirmada" ? (
                  <Botao aria-keyshortcuts="r">
                    Reabrir <Tecla>r</Tecla>
                  </Botao>
                ) : (
                  <>
                    <Botao variante="primario" aria-keyshortcuts="c">
                      Confirmar <Tecla>c</Tecla>
                    </Botao>
                    <Botao aria-keyshortcuts="e">
                      Corrigir <Tecla>e</Tecla>
                    </Botao>
                  </>
                )}
              </div>
              <Aviso tom="info" titulo="Há uma Versão das tabelas posterior">
                Ela afeta este Item. Reabra a Classificação ou mantenha confirmada, revisada na nova
                Versão.
              </Aviso>
            </>
          )
        }
      />
    </Pagina>
  );
};

export const ItensSemPainel = () => <ItensComPainel inicialAberto={false} />;
