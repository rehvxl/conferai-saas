import type { Metadata } from "next";
import {
  Cod,
  Codigo,
  IrPara,
  LEGENDA_PREENCHIMENTO,
  P,
  PaginaDeDocumentacao,
  SecaoDeDoc,
  TabelaDeDoc,
} from "../../../../componentes/telas/desenvolvedores";

export const metadata: Metadata = { title: "Referência da API", robots: { index: false } };

const indice = [
  { id: "endpoints", titulo: "Endpoints" },
  { id: "classificacoes", titulo: "Classificação" },
  { id: "simulacoes", titulo: "Simulação" },
  { id: "tabelas", titulo: "Tabelas" },
  { id: "auditorias", titulo: "Auditoria" },
  { id: "grupos-xml", titulo: "Grupos XML" },
];

const campo = (nome: string) => <Cod key={nome}>{nome}</Cod>;

export default function Referencia() {
  return (
    <PaginaDeDocumentacao
      atual="referencia"
      titulo="Referência da API"
      introducao="Os endpoints da versão 1, com o que cada um recebe e devolve. Toda resposta informa a Versão das tabelas."
      indice={indice}
    >
      <SecaoDeDoc id="endpoints" titulo="Endpoints">
        <P>
          Uma mudança incompatível num endpoint cria a versão seguinte do caminho (<Cod>/v2</Cod>);
          a <Cod>/v1</Cod> continua como está.
        </P>
        <TabelaDeDoc
          rotulo="Endpoints da API"
          colunas={["Método", "Caminho", "O que faz"]}
          codigo={[0, 1]}
          linhas={[
            ["POST", "/v1/classificacoes", "Pede uma Classificação sugerida para um Item"],
            ["POST", "/v1/simulacoes", "Simula CBS, IBS e Imposto Seletivo de uma operação"],
            ["GET", "/v1/tabelas/{tabela}", "Consulta os códigos de uma tabela oficial"],
            [
              "POST",
              "/v1/auditorias",
              "Confere um documento fiscal contra a Classificação e a Simulação",
            ],
            [
              "POST",
              "/v1/documentos/grupos-xml",
              "Gera os grupos XML de CBS, IBS e IS de uma operação",
            ],
          ]}
        />
      </SecaoDeDoc>

      <SecaoDeDoc id="classificacoes" titulo="Classificação">
        <P>
          <Cod>POST /v1/classificacoes</Cod> devolve o NCM ou NBS, o CST e o cClassTrib sugeridos,
          com a base legal. Quando a tabela dá resposta única, a origem é a regra; senão, a IA, com
          justificativa e confiança. Confiança baixa vem marcada como <Cod>aRevisar</Cod>.
        </P>
        <TabelaDeDoc
          rotulo="Campos do pedido de Classificação"
          colunas={["Campo", "Obrigatório", "Descrição"]}
          codigo={[0]}
          linhas={[
            [campo("descricao"), "Sim", "Descrição do Item, como no seu catálogo"],
            [campo("tipo"), "Sim", "mercadoria ou servico"],
            [
              campo("codigoInformado"),
              "Não",
              "NCM ou NBS que você já tem; ajuda a regra da tabela",
            ],
          ]}
        />
        <Codigo rotulo={`Resposta, ${LEGENDA_PREENCHIMENTO}`}>{`{
  "estado": "sugerida",
  "origem": "ia",
  "aRevisar": false,
  "codigos": { "ncmNbs": "0000.00.00", "cst": "000", "cClassTrib": "000000" },
  "baseLegal": { "norma": "Norma", "dispositivo": "dispositivo", "trecho": "..." },
  "justificativa": "...",
  "confianca": "alta",
  "versaoTabelas": { "id": "T-0000", "data": "AAAA-MM-DD" }
}`}</Codigo>
      </SecaoDeDoc>

      <SecaoDeDoc id="simulacoes" titulo="Simulação">
        <P>
          <Cod>POST /v1/simulacoes</Cod> simula a operação e devolve, por Item, a memória de
          cálculo: base, alíquotas publicadas, reduções e valores. Dinheiro e alíquota viajam como
          texto decimal, nunca como número.
        </P>
        <TabelaDeDoc
          rotulo="Campos do pedido de Simulação"
          colunas={["Campo", "Obrigatório", "Descrição"]}
          codigo={[0]}
          linhas={[
            [campo("dataOperacao"), "Sim", "Data civil da operação, AAAA-MM-DD"],
            [campo("uf"), "Sim", "UF de destino"],
            [campo("itens[].cClassTrib"), "Sim", "Classificação aplicada ao Item"],
            [campo("itens[].valor"), "Sim", "Valor do Item, em texto decimal"],
          ]}
        />
        <Codigo rotulo={`Resposta, ${LEGENDA_PREENCHIMENTO}`}>{`{
  "versaoTabelas": { "id": "T-0000", "data": "AAAA-MM-DD" },
  "totais": { "cbs": "0.00", "ibs": "0.00", "is": "0.00" },
  "itens": [
    { "cClassTrib": "000000", "memoria": [ { "passo": "base", "valor": "0.00" } ] }
  ]
}`}</Codigo>
      </SecaoDeDoc>

      <SecaoDeDoc id="tabelas" titulo="Tabelas">
        <P>
          <Cod>GET /v1/tabelas/{"{tabela}"}</Cod> lista os códigos de <Cod>ncm</Cod>, <Cod>nbs</Cod>
          , <Cod>cst</Cod>, <Cod>cclasstrib</Cod>, <Cod>aliquotas</Cod> ou{" "}
          <Cod>fundamentacao-legal</Cod>. Filtre por <Cod>q</Cod>, <Cod>em</Cod> (data civil, que
          resolve para a Versão vigente nela) ou fixe a Versão pelo cabeçalho{" "}
          <Cod>Conferai-Versao-Tabelas</Cod>. As Versões disponíveis dependem do Plano.
        </P>
      </SecaoDeDoc>

      <SecaoDeDoc id="auditorias" titulo="Auditoria">
        <P>
          <Cod>POST /v1/auditorias</Cod> recebe o XML de uma NF-e ou NFS-e e devolve as divergências
          em estrutura, Classificação e valores, cada uma com o esperado e o encontrado. Um
          documento sem Classificação confirmada na Versão da data aparece como não conferido, com o
          motivo, nunca como conforme.
        </P>
      </SecaoDeDoc>

      <SecaoDeDoc id="grupos-xml" titulo="Grupos XML">
        <P>
          <Cod>POST /v1/documentos/grupos-xml</Cod> gera, a partir dos dados da operação, os grupos
          de CBS, IBS e IS prontos para a nota. O leiaute é o da nota técnica vigente na Versão das
          tabelas informada na resposta. Para testar sem risco, use o{" "}
          <IrPara href="/desenvolvedores/sandbox?aba=gerar">sandbox</IrPara>.
        </P>
      </SecaoDeDoc>
    </PaginaDeDocumentacao>
  );
}
