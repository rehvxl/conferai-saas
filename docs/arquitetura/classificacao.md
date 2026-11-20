# Módulo `classificacao`

Regra → Haiku → validação; sugerida e confirmada; histórico. A **regra** (resposta única da tabela), os estados, os atos (confirmar, corrigir, reabrir, revisar) e o histórico estão implementados (#30); a **IA** (Haiku, base legal por RAG e a marca "a revisar" por validação ou baixa confiança) tem o backend no módulo [`sugestaoIa`](sugestao-ia.md) (#31), que **ainda não é chamado daqui**: a Classificação com origem IA entra num ticket seguinte. O modelo já deixa pronta a origem `ia` e a marca "a revisar". Código em `apps/api/src/classificacao/`. Índice: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

## Caminho principal

1. `classificacao` pede a Versão das tabelas vigente à interface pública de `tabelas` (`candidatosDoCodigo`), nunca ao schema dela.
2. Se o NCM (mercadoria) ou NBS (serviço) do Item tem **um único** cClassTrib vinculado na Versão, a regra responde, sem IA; senão, o Haiku sugere com a base legal recuperada (RAG, #31).
3. A sugestão é validada contra a Versão das tabelas; inválida ou de baixa confiança fica "a revisar" (#31).
4. Grava como **sugerida**, com a Versão das tabelas; só a Conta a torna **confirmada**.

A regra não considera vigência do cClassTrib: a Classificação não tem data de operação, vale o retrato da Versão. Cada sugestão gerada consome uma Classificação do Plano (`planos.registrarConsumo`); confirmar, corrigir, reabrir e revisar não consomem.

## Quando a Classificação nasce

- **Ao cadastrar o Item** com NCM ou NBS: o `catalogo` chama `reavaliar`. Com resposta única, nasce sugerida com origem "regra". Sem ela, sem código, sem Versão das tabelas carregada ou sem vaga no Plano, o Item é criado mesmo assim, **sem Classificação** (ler e editar nunca dependem do limite).
- **Ao pedir** (`POST .../classificacao`): o mesmo caminho, mas com erro explicado: `item_sem_codigo` (409), `sem_resposta_unica_da_tabela` (409), `item_ja_classificado` (409) ou `limite_do_plano_atingido` (402).
- **Ao mudar o NCM ou NBS** do Item: se a Classificação está **confirmada**, a mudança é recusada (`classificacao_confirmada_bloqueia_codigo`, 409): reabra antes. Se está sugerida, a regra roda de novo: resposta única substitui a sugestão (registro novo); sem resposta única (ou sem vaga no Plano, ou código removido) a sugestão fica **marcada "a revisar"**, com o motivo. Confirmar ou corrigir tira a marca.

## Histórico só de acréscimo

A tabela `classificacao.registro` guarda um registro por ato, com a foto completa do resultado (NCM/NBS, CST, cClassTrib, base legal, a checagem `vinculada`, origem, a Versão das tabelas com rótulo e data). A Classificação atual de um Item é o registro mais recente dele; **nenhum registro é atualizado**. Atos: `sugerida`, `a-revisar` (marca), `corrigida`, `confirmada`, `reaberta`, `revisada` ("manter confirmada, revisada na Versão X": a Versão vigente é registrada e o estado segue confirmado; só vale se a vigente difere da do último registro e o cClassTrib ainda existe nela).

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

## Interface pública

`obter`, `pedir`, `confirmar`, `reabrir`, `corrigir`, `revisar` (rotas sob `/empresas-atendidas/{empresaId}/itens/{itemId}/classificacao`), e, para o `catalogo`: `atuais` (estado e resumo de cada Item da Empresa), `contagensDaConta`, `exigirCodigoLivre`, `reavaliar` e `liberarParaExclusao`. O `catalogo` e este módulo se usam um ao outro; o `catalogo` pega o serviço deste módulo por função (`() => servicos.classificacao`) para a criação dos dois não virar ciclo.

`shortcut:` o estado de cada Item da Empresa é lido por inteiro (uma linha por Item classificado) e o filtro e a ordem por estado do `catalogo` usam a lista de ids; vale até uns 60 mil Itens classificados por Empresa (limite de parâmetros do Postgres). Acima disso, mover para uma consulta unida.

O aviso de nova Versão afetando Itens confirmados (#39) é quem decide quando oferecer "Manter confirmada, revisada na Versão X" na tela: o ato já existe aqui, mas a web só o mostra com o Item marcado como afetado.
