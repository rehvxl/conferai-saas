# Módulo `classificacao`

Regra → Haiku → validação; sugerida e confirmada; histórico. Ainda não implementado (onda 1). Índice: [`docs/arquitetura.md`](../arquitetura.md).

## Caminho principal

1. `classificacao` busca a Versão das tabelas vigente em `tabelas`.
2. Se o NCM tem cClassTrib único, a regra responde; senão, o Haiku sugere com a base legal recuperada (RAG).
3. A sugestão é validada contra a Versão das tabelas; inválida ou de baixa confiança fica "a revisar".
4. Grava como **sugerida**, com a Versão das tabelas; só a Conta a torna **confirmada**.
