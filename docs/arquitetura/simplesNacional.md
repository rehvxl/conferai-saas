# Módulo `simplesNacional`

Atividades e Classificação do Simples Nacional por data e Simulação de CBS e IBS, sobre o motor (`calcularSimples`, `listarAtividades`/`buscarAtividade` e `consultarClassificacao`, ADR 0008) e as tabelas da Versão. Código em `apps/api/src/simples-nacional/`; a tela é a T7 (`/tabelas/simples-nacional`).

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

## O aviso do PGDAS-D

A **alíquota efetiva do Simples Nacional** (RBT12, faixa e dedução) não é coberta: continua no PGDAS-D, e a Simulação usa a que quem chama informa, sem conferi-la contra o contribuinte. Toda resposta do módulo, consulta ou Simulação, traz `pgdasD: { aliquotaEfetivaCoberta: false, aviso }`, e a tela exibe o `aviso` antes de qualquer número. O texto é do motor (`AVISO_PGDAS_D`): a API e a web não o reescrevem.

## Rotas

Leitura e cálculo públicos, como as tabelas (não há dado de Conta aqui, então o teste de isolamento entre Contas não se aplica). A Simulação não é gravada nem consome o limite do Plano: isso entra com o módulo `simulacao`.

| Rota | O que faz |
|---|---|
| `GET /simples-nacional/atividades` | As Atividades (`cAtivSN`) vigentes na data, com a disponibilidade para os `anexos` configurados, o `tpDoc` e o `cClassTrib` informados |
| `GET /simples-nacional/atividades/{codigo}` | Uma Atividade; `404 atividade_simples_nao_encontrada` |
| `GET /simples-nacional/classificacoes/{codigo}` | A Classificação (grupo da CBS) vigente na data, com o `tpRBSN` e o efeito dele na receita bruta; `404 classificacao_simples_nao_encontrada` |
| `POST /simples-nacional/simulacoes` | A Simulação de CBS e IBS por item, com totais e memória de cálculo. O corpo é a operação da calculadora da Receita (`id`, `versao`, `data`, `tpDoc`, `CRT`, `aliquotasEfetivas`, `itens`); a resposta repete a Versão usada |

**Versão e data.** `versaoId` escolhe a Versão; `em` resolve a Versão vigente na data (como em `tabelas`); sem nenhum dos dois vale a vigente. A data de **vigência** consultada é `data`, senão `em`, senão hoje (Brasília); na Simulação é a `data` do corpo (fato gerador). As vigências do Simples na reforma só começam em 2027-01-01 no banco da Receita: antes disso as consultas devolvem lista vazia, e a Simulação é recusada com `VSN-012`/`VSN-019`.

**Erros.** O motor recusa com a mensagem da Receita: consulta inválida (anexo ou `tpDoc` desconhecido) vira `400` com o código do motor em minúsculas (`anexo_invalido`, `tpdoc_desconhecido`); a Simulação recusada vira `422 simulacao_simples_recusada` e o corpo RFC 9457 traz `erros`, um por regra violada (`codigo` VSN, `titulo`, `caminho`, `detalhe`). Versão carregada antes das tabelas do Simples entrarem no retrato responde `409 tabelas_do_simples_indisponiveis`.

## De onde vêm as tabelas

Do mesmo banco oficial da Receita que já alimenta as Versões das tabelas, sem tabela nova: o `retrato_motor` da Versão (`jsonb`) ganhou a chave `simples` (o recorte `TabelasSimples` que o motor recebe, uns 1,5 MB por Versão). A carga inicial e a sincronização a gravam junto com o retrato do regime regular. Versão gravada antes disso a recebe na carga seguinte do mesmo banco (mesma `chave_origem`, só a chave `simples` é acrescentada; nada do que estava gravado muda). O módulo não lê o schema `tabelas`: pede ao serviço público do módulo `tabelas` (`servicos.tabelas.tabelasDoSimples`).

## Tela T7

`/tabelas/simples-nacional` (`?em=`, `?versao=`, `?q=`, `?anexo=`, `?classificacao=`, e os campos da Simulação) lê só da API: Atividades por data e anexo, Classificação na data (efeito na receita bruta, admissão na NF-e, tratamento ainda não implementado) e Simulação de exemplo de uma NF-e de um Item, com as alíquotas efetivas de CBS e IBS informadas pela pessoa. "Alíquota efetiva do PGDAS-D: Não coberto" e "Valor devido no Simples Nacional: Não calculado" ficam em todo resultado. Data antes da primeira Versão guardada mostra o intervalo e responde a Versão vigente.
