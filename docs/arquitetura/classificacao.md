# Módulo `classificacao`

Regra → Haiku → validação; sugerida e confirmada; histórico. A **regra** (resposta única da tabela), os estados, os atos e o histórico estão em #30; a **IA** (Haiku ou simulador, base legal por RAG e marca "a revisar" por validação ou baixa confiança) integra-se aqui via [`sugestaoIa`](sugestao-ia.md) (#31) em `pedir`, não em `reavaliar` (cadastro/importação). Código em `apps/api/src/classificacao/`. Índice: [`docs/arquitetura.md`](../arquitetura.md). ADR: [`docs/adr/0004-classificacao-so-com-haiku-sem-gateway.md`](../adr/0004-classificacao-so-com-haiku-sem-gateway.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

## Caminho principal

1. `classificacao` pede a Versão das tabelas vigente à interface pública de `tabelas` (`candidatosDoCodigo`), nunca ao schema dela.
2. Se o NCM (mercadoria) ou NBS (serviço) do Item tem **um único** cClassTrib vinculado na Versão, a regra responde (origem `regra`), sem IA. A base legal é a fundamentação da tabela na linha vigente hoje do cClassTrib (um código pode ter linhas de vigências diferentes, como o 200003: art. 125 desde 2026 e art. 409, § 2º, a partir de 2027), e a leitura traz `baseLegal.trecho` com o caput do artigo da LC 214/2025 vindo do corpus legal (`corpus/busca.ts`, `trechoDoArtigo`), ou nulo quando o artigo não está no corpus, e a tela diz isso (#114); senão, em **Pedir sugestão** o módulo chama `sugestaoIa.sugerirClassificacao` (origem `ia`), com base legal recuperada (RAG).
3. A sugestão da IA é validada no `sugestaoIa`; inválida ou de baixa confiança fica **a revisar** (`aRevisarMotivo`).
4. Grava como **sugerida**, com a Versão das tabelas (e, na IA, justificativa, confiança, modelo e versão do prompt em `registro`); só a Conta a torna **confirmada**.

A regra não considera vigência do cClassTrib: a Classificação não tem data de operação, vale o retrato da Versão. Cada sugestão gerada (regra ou IA) consome uma Classificação do Plano (`planos.registrarConsumo`); a IA também soma custo no orçamento mensal USD do `sugestaoIa`. Confirmar, corrigir, reabrir e revisar não consomem.

## Quando a Classificação nasce

- **Ao cadastrar o Item** com NCM ou NBS: o `catalogo` chama `reavaliar`. Com resposta única, nasce sugerida com origem "regra". Sem ela, sem código, sem Versão das tabelas carregada ou sem vaga no Plano, o Item é criado mesmo assim, **sem Classificação** (ler e editar nunca dependem do limite).
- **Ao pedir** (`POST .../classificacao`): regra e, se não houver resposta única, IA. Erros: `item_sem_codigo` (409), `item_ja_classificado` (409), `limite_do_plano_atingido` ou `orcamento_de_ia_atingido` (402), `c_class_trib_inexistente` (422) se a IA sugerir código inexistente na Versão.
- **Importação e cadastro em lote** usam só `reavaliar` (regra); sem resposta única o Item fica **sem Classificação** até o contador pedir sugestão na tela (evita centenas de chamadas síncronas; lote de IA na onda 4).
- **Ao mudar o NCM ou NBS** do Item: se a Classificação está **confirmada**, a mudança é recusada (`classificacao_confirmada_bloqueia_codigo`, 409): reabra antes. Se está sugerida, a regra roda de novo: resposta única substitui a sugestão (registro novo); sem resposta única (ou sem vaga no Plano, ou código removido) a sugestão fica **marcada "a revisar"**, com o motivo. Confirmar ou corrigir tira a marca.

## Histórico só de acréscimo

A tabela `classificacao.registro` guarda um registro por ato, com a foto completa do resultado (NCM/NBS, CST, cClassTrib, base legal, a checagem `vinculada`, origem, a Versão das tabelas com rótulo e data; na origem `ia`, também `justificativa_ia`, `confianca_ia`, `modelo_ia` e `versao_prompt`). A Classificação atual de um Item é o registro mais recente dele; **nenhum registro é atualizado**. Atos: `sugerida`, `a-revisar` (marca), `corrigida`, `confirmada`, `reaberta`, `revisada` ("manter confirmada, revisada na Versão X": a Versão vigente é registrada e o estado segue confirmado; só vale se a vigente difere da do último registro e o cClassTrib ainda existe nela).

Estados: **sugerida** e **confirmada**. "A revisar" é marca sobre a sugerida (D5), e `Item.estado` a mostra como `a-revisar`. Os atos são serializados por Item (`pg_advisory_xact_lock`): duas confirmações simultâneas geram um só registro.

- **Confirmar** (só da sugerida): registra a Conta e a data (`confirmadaPor`, `confirmadaEm`, do registro `confirmada`); tira a marca.
- **Corrigir** (só da sugerida): o contador informa o cClassTrib; o CST é o da tabela para ele, na Versão vigente. cClassTrib que a Versão não tem é `422 c_class_trib_inexistente`; um que existe mas não está vinculado ao NCM é aceito, com `vinculada: false` na checagem. Origem preservada.
- **Reabrir** (só da confirmada): volta a sugerida.
- **Revisar** (só da confirmada): revisão registrada.

Transição fora do estado é `409 transicao_invalida_da_classificacao`. Todo ato respeita Empresa atendida arquivada (só leitura, `409 empresa_atendida_arquivada`) e isolamento por Conta (404).

## Excluir Item com Classificação (decisão)

O histórico não se apaga, e o `registro` referencia o Item **sem `cascade`**. O `catalogo` pede, antes de excluir, que este módulo libere o Item (`liberarParaExclusao`):

- **Com ato de uma Conta** (confirmada, corrigida, reaberta ou revisada, hoje ou no passado): `409 item_com_classificacao`, com a explicação; nada é apagado. O contador reabre ou corrige se estiver errada. A web esconde "Excluir Item" nesses Itens e diz por quê (`Item.classificacao.comDecisao`).
- **Só com a sugestão automática** (nenhuma Conta decidiu, só a regra e marcas "a revisar"): a exclusão segue, e essa sugestão sai junto. Sem isso todo Item com NCM de resposta única ficaria impossível de excluir, e o que se perde não é decisão de ninguém: a regra a refaz.

Alternativa não adotada: arquivar o Item. Pediria estado e filtro novos no catálogo; fica como evolução se o contador precisar tirar da lista um Item com histórico. Excluir a Conta ou a Empresa atendida continua apagando tudo (`on delete cascade` das duas), como a saída de dados da LGPD exige. Não há trigger no Postgres impedindo `update`/`delete` em `registro`: a garantia está em o módulo só inserir.

**Exceção (exclusão LGPD da Conta, história 8).** Quando a Conta exerce o direito de exclusão (`POST /contas/eu/exclusao`), o gancho `excluirDadosDaConta` apaga **todos** os registros da Conta, inclusive confirmados — única situação em que o histórico deixa de ser só acréscimo. Ver [`lgpd.md`](lgpd.md).

## Interface pública

`obter`, `pedir`, `confirmar`, `reabrir`, `corrigir`, `revisar` (rotas sob `/empresas-atendidas/{empresaId}/itens/{itemId}/classificacao`), e, para o `catalogo`: `atuais` (estado e resumo de cada Item da Empresa), `contagensDaConta`, `exigirCodigoLivre`, `reavaliar` e `liberarParaExclusao`. O `catalogo` e este módulo se usam um ao outro; o `catalogo` pega o serviço deste módulo por função (`() => servicos.classificacao`) para a criação dos dois não virar ciclo.

`shortcut:` o estado de cada Item da Empresa é lido por inteiro (uma linha por Item classificado) e o filtro e a ordem por estado do `catalogo` usam a lista de ids; vale até uns 60 mil Itens classificados por Empresa (limite de parâmetros do Postgres). Acima disso, mover para uma consulta unida.

O aviso de nova Versão afetando Itens confirmados (#39) é quem decide quando oferecer "Manter confirmada, revisada na Versão X" na tela: o ato já existe aqui, mas a web só o mostra com o Item marcado como afetado.

## Classificar todos (#32)

- `POST /empresas-atendidas/{empresaId}/classificacoes/classificar-todos` enfileira o job `classificar_todos` na fila `jobs.fila_job` (sem tabela nova). Resposta `202` com `tarefaId`. Um job por Empresa atendida por vez: pedido repetido com tarefa `pendente` ou `processando` devolve o mesmo id.
- O worker percorre os Itens **sem Classificação** (via `catalogo.idsSemClassificacao`) e chama `pedir` em cada um (regra e, sem resposta única, IA). O progresso (`feitos`, `sugeridos`, `aRevisar`, `semVaga`, `erros`, `pendentes`) e a eventual parada por limite do Plano ou orçamento de IA ficam no `payload` do job, atualizado a cada Item.
- `GET .../classificacoes/classificar-todos/{tarefaId}` devolve estado da fila e o progresso (padrão 7.3). Isolamento por Conta no `payload.contaId`.
- Empresa arquivada: `409 empresa_atendida_arquivada` no POST.

## Consulta avulsa (#32, Q13)

- `POST /classificacoes/avulsa` com descrição, tipo, NCM/NBS e unidade opcionais. Mesma ordem regra → IA de `pedir`, **sem gravar** em `classificacao.registro`. Consome uma Classificação do Plano e entra no orçamento de IA quando usa o modelo. Resposta no contrato `ClassificacaoAvulsa` (`salva: false`, sem histórico).

## Telas de classificar todos e da consulta avulsa (web)

Com `API_URL` as duas telas falam com a API por ações do servidor (o endereço da API não vai ao navegador); sem ela valem os protótipos.

- **I1, "Classificar todos"** (`componentes/telas/itens.tsx`, hook `componentes/itens/usar-classificar-todos.ts`): o botão (ou `Shift C`) chama `classificarTodos`; o id da tarefa fica no `sessionStorage` e o hook consulta `consultarClassificarTodos` a cada 1,5 s até a tarefa terminar. Em andamento, a `FaixaTarefa` mostra os processados (`total - pendentes`) e a Versão das tabelas da própria tarefa; quem sai da tela e volta encontra o resultado. Ao terminar, a ação revalida as telas (a lista, as contagens e o uso do Plano se atualizam), abre o `ToastTarefa` e mostra o resumo (sugeridos, a revisar, sem vaga no Plano, com erro). Parada por limite do Plano ou orçamento de IA diz quantos Itens seguem sem Classificação (com "Ver Plano" no primeiro caso). Não há "Cancelar": a API não cancela o job.
- **I6, Classificação avulsa** (`componentes/telas/classificacao-avulsa.tsx`): a ação `consultarAvulsa` chama `POST /classificacoes/avulsa` e o resultado reaproveita o `PainelDoItem` (base legal, Versão das tabelas, "a revisar", aviso de responsabilidade). A tela diz que a consulta consumiu uma Classificação do Plano (com o uso do mês) e que não ficou salva; `limite_do_plano_atingido` e `orcamento_de_ia_atingido` viram os avisos de limite. "Salvar como Item" cria o Item na Empresa escolhida (a regra da tabela o classifica se responder sozinha; senão, pede-se a Classificação no painel do Item).
- E2e: `apps/web/testes/e2e.classificar-todos.spec.ts`; o `e2e-preparar.ts` sobe também o worker (`WORKER_POLL_MS=500`) com a IA simulada.
