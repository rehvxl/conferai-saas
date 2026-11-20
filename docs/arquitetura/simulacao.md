# Módulo `simulacao`

Simulação com memória de cálculo; Simulador da Reforma. Índice: [`docs/arquitetura.md`](../arquitetura.md).

## Caminho principal

1. `simulacao` monta a operação a partir dos Itens e suas Classificações.
2. Chama o `motor` com a operação e a Versão das tabelas. O motor devolve o resultado, a memória de cálculo e o identificador da versão que usou.
3. Grava entrada, resultado, memória de cálculo e versão; marca se usou Classificação não confirmada.

## Exportação (issue #37)

Rotas de leitura, com sessão; o `contaId` vem da sessão e a Simulação é buscada só dentro da Conta (`404` se não existir ou for de outra Conta). Só Simulações **gravadas** numa Empresa atendida exportam (Simulação avulsa não tem arquivo).

| Método | Caminho | Resposta |
|--------|---------|----------|
| `GET` | `/simulacoes/{simulacaoId}/exportar.pdf` | PDF em papel claro, Literata/Atkinson/JetBrains Mono embutidas, algarismos tabulares nos números |
| `GET` | `/simulacoes/{simulacaoId}/exportar.xlsx` | Planilha com abas **Itens** e **Memória de cálculo** |
| `GET` | `/simulacoes/{simulacaoId}/exportar.csv` | Mesmas colunas da aba Itens, UTF-8 com BOM, separador `;` |

Os arquivos são gerados **a partir do que está salvo**; não recalculam tributos.

### PDF

- Cabeçalho em todas as páginas: nome da Conta (escritório), campo **CRC** reservado (`previsto, não informado` até existir armazenamento), Empresa atendida e data da operação.
- Corpo: tabela de Itens (CBS, IBS estadual, IBS municipal, IBS, Imposto Seletivo) e totais; depois a memória de cálculo por Item.
- Rodapé de rastreabilidade em **todas** as páginas (`DESIGN.md`, direção A): Versão das tabelas, data da Simulação, base legal quando houver, aviso se há Classificação não confirmada e a frase de responsabilidade do profissional.

### Planilha

- Cabeçalho com Versão das tabelas, identificação do escritório e da Empresa.
- Valores monetários como número decimal com 2 casas, a partir das strings publicadas pelo motor (via `decimal.js`).
- CSV: somente a aba de Itens, com o mesmo cabeçalho textual.

Implementação: `apps/api/src/simulacao/exportacao/` (`pdf.ts`, `planilha.ts`, `contexto.ts`, `fontes.ts`). Caso de uso exposto em `Simulacoes.contextoExportacao`.