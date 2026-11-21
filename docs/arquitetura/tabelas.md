# Módulo `tabelas`

Versões das tabelas (retrato imutável), carga inicial do oráculo 1.7.2, consulta web (NCM, NBS, CST, cClassTrib) por Versão ou por data, sincronização, diferenças entre Versões e histórico de um código. Código em `apps/api/src/tabelas/`; o job e o agendamento diário rodam no worker (`apps/api/src/worker/`).

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

**Interface pública.** Os outros módulos pedem as tabelas de uma Versão ao serviço `servicos.tabelas` (`resolverVersao` e `tabelasDoSimples`), nunca ao schema `tabelas`. O retrato guardado em `versao.retrato_motor` traz, além das tabelas do regime regular, a chave `simples` com as do Simples Nacional (módulo [`simplesNacional`](simplesNacional.md)); a carga que encontra a Versão já gravada sem essa chave a acrescenta, sem criar outra Versão.

**Exceção à imutabilidade.** É a única alteração que se faz numa Versão gravada: acrescentar a chave `simples` ao `retrato_motor` quando ela está **ausente** e a carga é da **mesma origem** (`chave_origem`, ou seja, mesma tag, commit e versão do banco da Receita). O `UPDATE` é condicionado a `not (retrato_motor ? 'simples')` e a `chave_origem` igual, e usa `||` (só acrescenta a chave): nada que já estava gravado é sobrescrito, e Versão com `simples` presente nunca é alterada, qualquer que seja o conteúdo da nova carga. Rodar a carga de novo não muda o retrato (`apps/api/test/simples-nacional.test.ts`).

## Caminhos principais

**Sincronização das tabelas** (diária, no worker)

1. Consulta `dados-abertos/versao` e, se a versão mudou, baixa o pacote offline público (`download/url`).
2. Se mudou, grava nova Versão das tabelas imutável e calcula o diff entre a vigente anterior e a nova.
3. Enfileira o job `nova_versao_afeta_itens` do módulo `avisos` (`enfileirarAvisosNovaVersao`); a carga que grava Versão nova fora da sincronização faz o mesmo (`carregar-inicial.ts`).
4. Registra alerta operacional para o dono em falha ou formato inesperado; nova versão também gera alerta até existir AD3.

**Consulta por data, diferenças e histórico** (módulo `tabelas`, leitura pública por ora)

- **Por data:** `em=AAAA-MM-DD` nas consultas resolve a Versão vigente na data (a de `data_publicacao` mais recente até ela; antes da primeira, `404 versao_tabelas_inexistente_para_data`). No detalhe de um código, `em` também escolhe a linha de vigência que cobre a data; sem linha que cubra, vale a mais recente.
- **Diferenças:** `GET /tabelas/diferencas?de=&para=` lista, por tabela (NCM, NBS, CST, cClassTrib), os códigos acrescentados, removidos e alterados entre duas Versões quaisquer, com o antes e o depois de cada campo alterado (descrição, vigência, fundamentação legal, CST, tipo de alíquota, alíquotas, cClassTrib vinculados). Cada tabela lista no máximo 500 mudanças (`truncado`); os totais são completos. O par que a sincronização acabou de calcular (a anterior e a nova) vem de `tabelas.diff_versao`, onde o resumo completo é gravado; qualquer outro par, ou linha em formato antigo, é calculado na hora (as Versões são imutáveis, então o resultado não muda).
- **Histórico:** `GET /tabelas/{ncm|nbs|c-class-trib}/{codigo}/historico` devolve as Versões em que o código muda em relação à Versão guardada logo antes dela, da mais nova para a mais antiga; a primeira Versão guardada é só ponto de partida.
- **Estado da sincronização:** `GET /tabelas/sincronizacao` devolve a última sincronização bem-sucedida (sem nenhuma, a carga da Versão mais recente), a falha mais recente ainda sem sucesso depois dela (só o instante, nunca a mensagem) e `desatualizada`: mais de 48 horas sem sucesso (padrão 7.7 da arquitetura de informação). É o que a web usa para a faixa "as tabelas podem estar desatualizadas".
