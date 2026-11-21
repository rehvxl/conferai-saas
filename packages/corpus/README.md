# Pacote `corpus`

Corpus legal versionado e busca full-text em português (Postgres) para o RAG da Classificação (issue #31).

## O que entra

- **LC 214/2025** (texto compilado no Planalto), segmentado por livro, título, anexo, artigo e parágrafo. Os títulos de livro, título e anexo só contam em maiúsculas (`LIVRO`, `TÍTULO`, `ANEXO`), como na lei: uma menção "Anexo I desta Lei" que a quebra de linha deixa no começo da linha não corta o artigo. Depois de mudar a segmentação, rode `pnpm --filter @conferai/api corpus:carregar` em cada ambiente.
- **Regulamento/orientação da Receita** sobre a Reforma do Consumo (página oficial gov.br).
- **Notas técnicas** com grupos IBS/CBS/IS:
  - NT 2025.002-RTC (NF-e/NFC-e), PDF oficial do CGIBS (só o texto extraído é versionado).
  - NT 004 SE/CGNFS-e (NFS-e), PDF no portal NFS-e.
  - Índice da documentação RTC no portal NFS-e.

Cada documento registra **URL**, **data de captura** e **hash SHA-256** do conteúdo bruto baixado. No git ficam `dados/manifest.json` e `dados/textos/<id>/parte-NNN.txt` (texto normalizado em partes ≤18 KiB), nunca os PDFs.

## Atualizar o corpus

```bash
# Baixa das fontes oficiais, resegmenta e regrava o manifesto
pnpm --filter @conferai/corpus ingestir

# Só um documento
pnpm --filter @conferai/corpus ingestir lc214-compilado

# Reprocessar a partir dos .txt já versionados (sem rede)
pnpm --filter @conferai/corpus ingestir --offline
```

Persistência no Postgres, busca FTS e testes com banco ficam em `apps/api/src/corpus/` (este pacote não depende da API).

Carregar no Postgres local (migrações Drizzle em `apps/api/drizzle`, esquema `corpus`):

```bash
DATABASE_URL=postgres://conferai:conferai@localhost:5432/conferai \
  pnpm --filter @conferai/api corpus:carregar
```

O script `corpus:carregar` aplica migrações e grava documentos/trechos a partir do manifesto local.

## Busca (API)

`buscarTrechosLegais` vive em `apps/api/src/corpus/busca.ts`: `to_tsvector('portuguese')` e consulta por código (`cClassTrib:200034`, `NCM:2203.00.00` ou o código nu). Os tipos `ResultadoBuscaTrecho` etc. continuam exportados daqui (`@conferai/corpus`).

## Fora do escopo nesta fatia

- Resoluções e atos do **CGIBS** ainda sem HTML estável no site (ficam para ingestão futura quando houver URL reprodutível).
- **Soluções de jurisprudência** e demais itens marcados como fora de escopo na spec (#1).
- **Embeddings** ou serviços de busca externos.
- Integração com o módulo `classificacao` da API (próximo ticket).

## Esquema de banco

Tabelas `corpus.documento` e `corpus.trecho` são definidas em `apps/api/src/corpus/schema.ts` e versionadas pelas migrações Drizzle em `apps/api/drizzle/`.