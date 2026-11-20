# Módulo `simulacao`

Simulação com memória de cálculo; Simulador da Reforma. Ainda não implementado (ondas 1 e 2). Índice: [`docs/arquitetura.md`](../arquitetura.md).

## Caminho principal

1. `simulacao` monta a operação a partir dos Itens e suas Classificações.
2. Chama o `motor` com a operação e a Versão das tabelas. O motor devolve o resultado, a memória de cálculo e o identificador da versão que usou.
3. Grava entrada, resultado, memória de cálculo e versão; marca se usou Classificação não confirmada.
