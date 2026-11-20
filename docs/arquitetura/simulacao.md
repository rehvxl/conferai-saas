# Módulo `simulacao`

Simulação de CBS, IBS e Imposto Seletivo com memória de cálculo, gravada na Empresa atendida ou avulsa na Conta. Código em `apps/api/src/simulacao/`. Índice: [`docs/arquitetura.md`](../arquitetura.md).

## Caminho principal

1. O módulo monta a entrada do motor a partir dos Itens do catálogo (Classificação via interface pública de `classificacao`) ou dos Itens avulsos (NCM/NBS, CST e cClassTrib informados).
2. Carrega o retrato do motor da Versão pedida ou vigente na data do fato gerador (`tabelas.tabelasDoMotor`) e chama `calcularTributos` por Item.
3. Grava entrada e resultado imutáveis quando a Simulação é criada na Empresa atendida; a avulsa não grava. Refazer cria outra Simulação com `simulacao_original_id` e devolve a comparação com a original.

## Rotas

| Rota | Uso |
| --- | --- |
| `POST /empresas-atendidas/{empresaId}/simulacoes` | Simula e grava (consome 1 Simulação do Plano) |
| `GET /empresas-atendidas/{empresaId}/simulacoes` | Lista paginada |
| `GET /empresas-atendidas/{empresaId}/simulacoes/{simulacaoId}` | Detalhe |
| `POST /empresas-atendidas/{empresaId}/simulacoes/{simulacaoId}/refazer` | Recalcula com a Versão vigente e compara |
| `POST /simulacoes/avulsas` | Simula sem gravar (consome 1 Simulação do Plano, Q13) |

Não há rota que altere uma Simulação gravada.

## Erros

- Item do catálogo sem Classificação: `409 item_sem_classificacao`.
- Versão sem retrato do motor: `409 tabelas_do_motor_indisponiveis`.
- Recusa do motor por Item: `400`/`422` com código do motor e `erros` apontando `#/itens/{indice}`.
- Limite do mês: `402 limite_do_plano_atingido`.

O campo `classificacaoNaoConfirmada` fica `true` quando algum Item do catálogo entra com Classificação sugerida ou a revisar.