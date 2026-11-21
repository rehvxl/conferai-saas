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
} from "../../../componentes/telas/desenvolvedores";

export const metadata: Metadata = {
  // Protótipo (Simulador público, onda 2; API, onda 3): no ar para revisão, fora da busca até existir.
  robots: { index: false },
  title: "API do Conferai",
  description:
    "Classifique Itens, simule CBS, IBS e Imposto Seletivo e consulte as tabelas oficiais pelo seu sistema, com a Versão das tabelas em toda resposta.",
};

const indice = [
  { id: "comecar", titulo: "Começar" },
  { id: "autenticacao", titulo: "Autenticação" },
  { id: "versao-das-tabelas", titulo: "Versão das tabelas" },
  { id: "limites", titulo: "Limites e consumo" },
  { id: "erros", titulo: "Erros" },
];

export default function Desenvolvedores() {
  return (
    <PaginaDeDocumentacao
      atual="visao-geral"
      titulo="API do Conferai"
      introducao="Classifique Itens, simule CBS, IBS e Imposto Seletivo e consulte as tabelas oficiais pelo seu sistema, com a mesma base legal e a mesma Versão das tabelas que o painel mostra."
      indice={indice}
    >
      <SecaoDeDoc id="comecar" titulo="Começar">
        <ol className="texto-corpo flex max-w-xl list-decimal text-pretty flex-col gap-2 pl-5">
          <li>
            Crie uma chave de <strong>sandbox</strong> em{" "}
            <IrPara href="/conta/chaves-api">Chaves de API</IrPara>, na sua Conta.
          </li>
          <li>
            Rode os casos de referência no <IrPara href="/desenvolvedores/sandbox">sandbox</IrPara>{" "}
            e confira se a sua integração chega aos mesmos valores.
          </li>
          <li>Troque pela chave de produção quando os testes passarem.</li>
        </ol>
        <P>A primeira chamada, para pedir uma Classificação sugerida:</P>
        <Codigo
          rotulo={`Pedido, ${LEGENDA_PREENCHIMENTO}`}
        >{`curl https://api.exemplo.invalid/v1/classificacoes \\
  -H "Authorization: Bearer <sua chave>" \\
  -H "Content-Type: application/json" \\
  -d '{ "descricao": "Descrição do Item", "tipo": "mercadoria" }'`}</Codigo>
        <P>
          O endereço acima é um marcador: os endereços de produção e de sandbox serão publicados com
          o contrato. Todos os endpoints estão na{" "}
          <IrPara href="/desenvolvedores/referencia">referência</IrPara>.
        </P>
      </SecaoDeDoc>

      <SecaoDeDoc id="autenticacao" titulo="Autenticação">
        <P>
          Cada requisição leva a chave no cabeçalho <Cod>Authorization</Cod>, no formato{" "}
          <Cod>Bearer</Cod>. A chave identifica a sua Conta: o <Cod>contaId</Cod> nunca vai no corpo
          nem na URL, e um recurso de outra Conta responde como não encontrado.
        </P>
        <TabelaDeDoc
          rotulo="Ambientes e chaves"
          colunas={["Ambiente", "Chave começa com", "O que faz"]}
          codigo={[1]}
          linhas={[
            [
              "Sandbox",
              "cf_test_",
              "Casos de referência e dados fictícios; não mexe em dados reais",
            ],
            ["Produção", "cf_live_", "Usa as Empresas atendidas, os Itens e o Plano da sua Conta"],
          ]}
        />
        <P>
          Uma chave revogada responde com erro 401 na requisição seguinte. A chave inteira aparece
          uma única vez, ao ser criada.
        </P>
      </SecaoDeDoc>

      <SecaoDeDoc id="versao-das-tabelas" titulo="Versão das tabelas">
        <P>
          Toda resposta de Classificação, Simulação e Auditoria informa a Versão das tabelas que a
          gerou, no corpo (<Cod>versaoTabelas</Cod>) e no cabeçalho{" "}
          <Cod>Conferai-Versao-Tabelas</Cod>. Guarde-a junto do resultado: é ela que permite
          explicar o número depois.
        </P>
        <P>
          Para reproduzir um resultado passado, mande o mesmo cabeçalho na requisição. Sem ele, a
          API usa a Versão vigente. Uma Versão que não existe responde com erro 422.
        </P>
        <Codigo
          rotulo={`Fixar a Versão, ${LEGENDA_PREENCHIMENTO}`}
        >{`curl https://api.exemplo.invalid/v1/simulacoes \\
  -H "Authorization: Bearer <sua chave>" \\
  -H "Conferai-Versao-Tabelas: T-0000" \\
  -H "Content-Type: application/json" \\
  -d '{ ... }'`}</Codigo>
        <Codigo rotulo={`Trecho da resposta, ${LEGENDA_PREENCHIMENTO}`}>{`HTTP/1.1 200 OK
Conferai-Versao-Tabelas: T-0000

{
  "versaoTabelas": { "id": "T-0000", "data": "AAAA-MM-DD" },
  ...
}`}</Codigo>
      </SecaoDeDoc>

      <SecaoDeDoc id="limites" titulo="Limites e consumo">
        <P>
          Os limites de requisição são do Plano de API da sua Conta. Toda resposta traz o consumo
          nos cabeçalhos abaixo, para você dimensionar o seu uso sem abrir o painel. O consumo do
          mês e as chaves ficam em <IrPara href="/conta/chaves-api">Chaves de API</IrPara>.
        </P>
        <TabelaDeDoc
          rotulo="Cabeçalhos de consumo"
          colunas={["Cabeçalho", "O que traz"]}
          linhas={[
            [<Cod key="a">RateLimit-Limit</Cod>, "Requisições permitidas na janela atual"],
            [<Cod key="b">RateLimit-Remaining</Cod>, "Requisições que ainda cabem na janela"],
            [<Cod key="c">RateLimit-Reset</Cod>, "Segundos até a janela recomeçar"],
            [<Cod key="d">Conferai-Versao-Tabelas</Cod>, "Versão das tabelas da resposta"],
          ]}
        />
        <P>
          Ao passar do limite, a API responde 429 com o erro <Cod>LimiteDoPlanoAtingido</Cod> e o
          cabeçalho <Cod>Retry-After</Cod>. Ler dados que você já tem continua possível.
        </P>
      </SecaoDeDoc>

      <SecaoDeDoc id="erros" titulo="Erros">
        <P>
          Erros seguem a RFC 9457, com <Cod>application/problem+json</Cod>, um <Cod>title</Cod> em
          português e um código estável em <Cod>type</Cod>. Trate o código, não o texto.
        </P>
        <Codigo
          rotulo={`Resposta de erro, ${LEGENDA_PREENCHIMENTO}`}
        >{`HTTP/1.1 429 Too Many Requests
Content-Type: application/problem+json
Retry-After: 41

{
  "type": "LimiteDoPlanoAtingido",
  "title": "Limite do Plano de API atingido",
  "status": 429
}`}</Codigo>
        <P>
          Uma Classificação devolvida pela API é sempre <strong>sugerida</strong>. Confirmá-la é um
          ato do profissional, feito no painel ou no app, com registro de quem e quando.
        </P>
      </SecaoDeDoc>
    </PaginaDeDocumentacao>
  );
}
