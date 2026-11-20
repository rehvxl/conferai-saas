# Módulo `catalogo`

Itens por Empresa atendida. Código em `apps/api/src/catalogo/`.

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

**Itens.** O módulo `catalogo` (schema Postgres `catalogo`, tabela `item`) guarda o catálogo de cada Empresa atendida: descrição (até 500 caracteres), tipo (mercadoria ou serviço), NCM (8 dígitos) ou NBS (9 dígitos) **opcional** e unidade. O código é aceito com ou sem máscara e gravado só com dígitos; o tamanho é conferido contra o tipo (mudar só o tipo reconfere o código gravado), e vazio vira "sem código". As rotas ficam sob a Empresa (`/empresas-atendidas/{empresaId}/itens`, com `POST`, `GET`, `GET /{id}`, `PATCH /{id}` e `DELETE /{id}`); os ids são opacos. Excluir é definitivo na API (sem lixeira). A web segue o padrão 7.5 da arquitetura de informação (desfazer por alguns segundos, sem diálogo): a exclusão só é enviada depois de 8 s, `Desfazer` a cancela, sair da tela dentro da janela a confirma, e fechar a aba dentro dela a perde (o Item fica). Depois de excluir, o foco volta à lista.

**Isolamento.** Toda consulta leva `contaId` (da sessão) **e** `empresaId`: Item de outra Conta, de outra Empresa atendida ou inexistente é `404` (`item_nao_encontrado`), e a Empresa atendida é conferida pela interface pública do `empresasAtendidas` (`obter`), nunca lendo a tabela dela. Empresa arquivada é só leitura: criar, editar e excluir Item respondem `409` (`empresa_atendida_arquivada`), como as demais escritas. A descrição do Item não vai a log: só ids.

**Lista, busca e filtro.** `GET /empresas-atendidas/{empresaId}/itens` pagina (20 por página, máximo 100), busca por parte da descrição (sem acento e sem diferença de caixa) ou pelo início do NCM/NBS (2+ dígitos), filtra por `estado` (`sem-classificacao`, `sugerida`, `a-revisar`, `confirmada`; `sugerida` traz também as a revisar, D5) e ordena por `descricao`, `codigo` ou `estado` (prefixo `-` inverte; Item sem código fica no fim). A resposta traz sempre as `contagens` por estado de **todos** os Itens da Empresa, sem o filtro, para os botões de filtro da tela.

**Contagens por Empresa atendida.** `GET /itens/contagens` devolve, numa chamada, as contagens de todas as Empresas atendidas da Conta; a web as junta à Empresa nas listas e no cabeçalho (total de Itens e pendências). O `empresasAtendidas` e o `catalogo` não se leem: a junção é da web.

**Estado da Classificação (provisório, #30).** O estado real virá do módulo `classificacao`. Até lá todo Item está **sem Classificação**: `estado` é sempre `sem-classificacao`, filtrar por `sugerida`, `a-revisar` ou `confirmada` devolve lista vazia, e só `semClassificacao` conta. Os pontos a trocar na #30 estão marcados em `servico.ts` (`ESTADO_ATUAL`, `contagemDe`, `noEstado`). Na web, com a API ligada, a lista, a busca, os filtros, o cadastro, a edição e a exclusão são reais; o estado, a base legal e as ações de Classificação (sugerir, confirmar, corrigir) continuam ilustrativos, com um aviso na tela, até a #30.

**Importação de planilha (#29).** Mora no módulo `importacao` ([`importacao.md`](importacao.md)), que cria os Itens por `cadastrarEmLote(contaId, empresaId, itens)`: o catálogo confere a Empresa arquivada e a duplicidade (mesma descrição, sem acento nem caixa, e mesmo código), grava tudo numa transação e devolve um resultado por entrada. Itens importados nascem sem Classificação.

**Fora deste módulo (por ora).** Limite de Itens por Plano (não existe) e a Classificação (#30).
