import { useMemo, useState } from "react";
import { Aviso } from "../../componentes/ui/aviso";
import { Botao } from "../../componentes/ui/botao";
import { Select } from "../../componentes/ui/campo";
import { EstadoRegiao } from "../../componentes/ui/estado-regiao";
import { SeloEstado } from "../../componentes/ui/selo-estado";
import {
  CampoBuscaTabela,
  type Coluna,
  type Ordenacao,
  proximaOrdenacao,
  TabelaDensa,
} from "../../componentes/ui/tabela";
import { Tecla } from "../../componentes/ui/tecla";
import { Nota } from "../amostra";
import { type ItemDeExemplo, itens } from "../exemplos";
import { Pagina } from "../ui";

export default { title: "Componentes/Tabela densa" };

const colunas: Coluna<ItemDeExemplo>[] = [
  { id: "descricao", titulo: "Descrição", ordenavel: true, celula: (i) => i.descricao },
  { id: "codigo", titulo: "NCM ou NBS", tipo: "codigo", ordenavel: true, celula: (i) => i.codigo },
  { id: "cst", titulo: "CST", tipo: "codigo", celula: (i) => i.cst },
  {
    id: "cClassTrib",
    titulo: "cClassTrib",
    tipo: "codigo",
    ordenavel: true,
    celula: (i) => i.cClassTrib,
  },
  {
    id: "estado",
    titulo: "Estado",
    ordenavel: true,
    celula: (i) => (
      <span className="inline-block px-1">
        <SeloEstado estado={i.estado} origem={i.origem} />
      </span>
    ),
  },
  {
    id: "confianca",
    titulo: "Confiança",
    tipo: "numero",
    ordenavel: true,
    celula: (i) => (i.confianca === null ? "—" : `${i.confianca}%`),
  },
  { id: "versao", titulo: "Versão das tabelas", tipo: "codigo", celula: (i) => i.versao },
];

const valorDe = (i: ItemDeExemplo, c: string) => {
  const v = (i as unknown as Record<string, string | number | null>)[c];
  return v ?? -1;
};

const filtrosDeEstado = [
  { valor: "todos", rotulo: "Todos os estados" },
  { valor: "sugerida", rotulo: "Sugerida" },
  { valor: "a-revisar", rotulo: "A revisar" },
  { valor: "confirmada", rotulo: "Confirmada" },
];

const Itens = ({
  inicial = itens,
  regiao,
  erroComDados,
  alturaMaxima,
}: {
  inicial?: ItemDeExemplo[];
  regiao?: "carregando" | "vazio" | "erro";
  erroComDados?: boolean;
  alturaMaxima?: string;
}) => {
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("todos");
  const [ordem, setOrdem] = useState<Ordenacao>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [aberto, setAberto] = useState<string>();

  const linhas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const f = inicial.filter(
      (i) =>
        (estado === "todos" || i.estado === estado) &&
        (!q || i.descricao.toLowerCase().includes(q) || i.codigo.includes(q)),
    );
    if (!ordem) return f;
    const sinal = ordem.sentido === "asc" ? 1 : -1;
    return [...f].sort(
      (a, b) =>
        sinal *
        String(valorDe(a, ordem.coluna)).localeCompare(String(valorDe(b, ordem.coluna)), "pt-BR", {
          numeric: true,
        }),
    );
  }, [inicial, busca, estado, ordem]);

  const filtrado = busca !== "" || estado !== "todos";
  const limpar = () => {
    setBusca("");
    setEstado("todos");
  };
  const regiaoAtual =
    regiao === "carregando" ? (
      <EstadoRegiao tipo="carregando" titulo="Carregando os Itens" />
    ) : regiao === "erro" ? (
      <EstadoRegiao
        tipo="erro"
        titulo="Não foi possível carregar os Itens"
        descricao="O servidor não respondeu. Nada foi perdido."
        acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
      />
    ) : linhas.length === 0 ? (
      filtrado ? (
        <EstadoRegiao
          tipo="vazio-filtro"
          titulo="Nenhum Item com esses filtros"
          descricao="Nenhum dos Itens atende à busca e ao estado escolhidos."
          acao={{ rotulo: "Limpar filtros", aoClicar: limpar }}
        />
      ) : (
        <EstadoRegiao
          tipo="vazio"
          titulo="Esta Empresa atendida ainda não tem Itens"
          descricao="Itens são os produtos e serviços que recebem Classificação. Importe uma planilha ou crie o primeiro."
          acao={{ rotulo: "Importar planilha", aoClicar: () => {} }}
        />
      )
    ) : undefined;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64">
          <CampoBuscaTabela value={busca} onChange={setBusca} />
        </div>
        <div className="w-48">
          <label htmlFor="filtro-estado" className="texto-rotulo">
            Estado
          </label>
          <Select
            id="filtro-estado"
            opcoes={filtrosDeEstado}
            value={estado}
            onValueChange={setEstado}
          />
        </div>
        <p aria-live="polite" className="texto-legenda ml-auto text-grafite">
          {linhas.length} Itens, {sel.size} selecionados
        </p>
        <Botao variante="primario" disabled={sel.size === 0}>
          Classificar selecionados
        </Botao>
      </div>
      {erroComDados && (
        <EstadoRegiao
          tipo="erro"
          faixa
          titulo="Não foi possível atualizar a lista"
          descricao="Mostramos os Itens da última leitura. Tente de novo."
          acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
        />
      )}
      <TabelaDensa
        rotulo="Itens da Empresa atendida"
        colunas={colunas}
        linhas={regiao ? [] : linhas}
        idDa={(i) => i.id}
        rotuloDaLinha={(i) => i.descricao}
        ordenacao={ordem}
        aoOrdenar={(c) => setOrdem((o) => proximaOrdenacao(o, c))}
        selecionadas={sel}
        aoSelecionar={setSel}
        aoAbrir={(i) => setAberto(i.id)}
        regiao={regiaoAtual}
        alturaMaxima={alturaMaxima}
      />
      {aberto && (
        <Aviso tom="info" titulo={`Enter abriu o Item ${aberto}`}>
          Abrir não confirma: a confirmação é outro ato, no painel do Item.
        </Aviso>
      )}
    </div>
  );
};

export const Completa = () => (
  <Pagina titulo="Tabela densa, Itens">
    <Nota>
      36 px por linha, números e códigos em mono tabular à direita, cabeçalho fixo e rolagem dentro
      de região focável. Ordenação nos cabeçalhos, filtros e seleção. Com o foco numa linha:{" "}
      <Tecla>j</Tecla> ou <Tecla>↓</Tecla> e <Tecla>k</Tecla> ou <Tecla>↑</Tecla> movem,{" "}
      <Tecla>Enter</Tecla> abre, <Tecla>x</Tecla> marca, <Tecla>Ctrl/⌘ A</Tecla> marca todas.{" "}
      <Tecla>/</Tecla> foca a busca. Dados de exemplo.
    </Nota>
    <Itens />
  </Pagina>
);

export const Carregando = () => (
  <Pagina titulo="Tabela densa, carregando">
    <Itens regiao="carregando" />
  </Pagina>
);

export const Vazia = () => (
  <Pagina titulo="Tabela densa, vazia">
    <Itens inicial={[]} />
  </Pagina>
);

export const ErroNoLugarDosDados = () => (
  <Pagina titulo="Tabela densa, erro">
    <Itens regiao="erro" />
  </Pagina>
);

export const ErroComDadosAnteriores = () => (
  <Pagina titulo="Tabela densa, erro com dados anteriores">
    <Itens erroComDados />
  </Pagina>
);

export const Confortavel = () => (
  <Pagina titulo="Tabela densa, densidade confortável">
    <Nota>Linha de 44 px e células de 16 por 10 px, aplicadas por data-densidade.</Nota>
    <div data-densidade="confortavel">
      <Itens alturaMaxima="max-h-96" />
    </div>
  </Pagina>
);
