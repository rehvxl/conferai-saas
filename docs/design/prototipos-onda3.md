# Protótipos das telas da onda 3, Auditoria

Issue #18, etapa "protótipos de telas" da trilha do ADR 0006, no mesmo padrão da onda 1 (`prototipos-onda1.md`): **rotas reais** do `apps/web`, com os componentes base (`apps/web/componentes/ui`) e os tokens, dados ilustrativos e tipados, nenhum backend. Estrutura de informação, rotas e atalhos vêm de `arquitetura-informacao.md` (U1 a U3, seção 6.10, padrões 7.3 e 7.6, decisões Q6 e Q15); a forma, do `DESIGN.md`. A revisão cruzada e as decisões estão em `revisao-cruzada-prototipos-onda3.md`.

Para navegar: `pnpm --filter @conferai/web dev` e abrir `/prototipos`, grupo "Auditoria", com toda tela e o estado de região de cada uma (`?simular=`).

## Telas

| ID | Tela | Rota | Histórias |
|---|---|---|---|
| U1 | Auditorias da Empresa atendida: histórico por período e situação, evolução por mês; no Gratuito, a explicação do recurso Pro | `/empresas/:empresaId/auditorias` (`?periodo=AAAA-MM`, `?situacao=`, `?simular=gratuito`) | 76, 80 |
| U2 | Nova Auditoria: um XML, vários ou um ZIP, conferência de cada arquivo antes de enviar, o que vai acontecer, iniciar; refazer uma Auditoria | `.../auditorias/nova` (`?refazer=:auditoriaId`) | 70, 79, 80 |
| U3 | Relatório: Versões das tabelas usadas, resumo filtrável por situação, gravidade e tipo, lista de documentos, lista de divergências por item, Itens fora do catálogo, painel do documento | `.../auditorias/:auditoriaId` (`?gravidade=`, `?tipo=`, `?situacao=`, `?visao=divergencias\|itens`, `?documento=`, `?ordem=`) | 71 a 75, 77, 78, 79 |
| U4 | Prévia da exportação: PDF (duas primeiras páginas, com o bloco de rastreabilidade em cada uma) e planilha (as colunas da tela mais a aba de rastreabilidade) | `.../auditorias/:auditoriaId/exportar?formato=pdf\|planilha` | 77 |
| U5 | DANFSe de uma NFS-e | `.../auditorias/:auditoriaId/documentos/:documentoId/danfse` | 78 |

U4 e U5 não estavam no inventário da arquitetura de informação: o PDF, a planilha e o DANFSe são saídas do produto e o Douglas só aprova o que vê, então ganharam rota própria (acrescentadas à tabela de telas e à de parâmetros de URL). O Plano Gratuito vê a aba Auditorias com a marca Pro (`NavegacaoAbas recursoPro`), U1 e U2 trocam o conteúdo pela explicação e o atalho `g a`, a paleta e a rota continuam existindo.

Casos de exemplo, todos da Empresa `e_7k2m9q` (Exemplo 01 Comércio de Embalagens):

| Auditoria | O que mostra |
|---|---|
| `aud_5k8n2` (0003), 24 documentos | Duas Versões (T-0042 e T-0043, a vigente na data de cada documento), divergências de Classificação, de valores e de estrutura, arredondamento, Itens fora do catálogo, documentos não conferidos, Item afetado por Versão posterior |
| `aud_7m3p1` (0005), 24 de 60 | Em processamento: faixa de tarefa em segundo plano, parciais navegáveis, exportar desabilitado; `?simular=concluindo` mostra o aviso ao terminar |
| `aud_2h6w9` (0002) | Concluída com erros: dois documentos não processados (repetir só os que falharam) e um XML mal formado |
| `aud_8c1d5` (0001) | Documentos de data anterior à primeira Versão guardada: não conferidos, com o motivo (Q6) |
| `aud_1a3b7` (0004) | Auditoria de um documento |

## Decisões de design desta etapa

1. **Gravidade em três níveis, com critério dito.** Alta: muda o tributo devido (valor destacado diferente do esperado por mais de R$ 0,01, ou Classificação divergente com alíquota diferente) ou o XML foge do XSD. Média: Classificação divergente sem efeito no valor. Baixa: diferença de até R$ 0,01 por arredondamento. É proposta de design (suposição): o critério final é do motor.
2. **"Não conferido" é uma situação, nunca "sem divergência".** Documento sem Classificação confirmada do Item (ou Item fora do catálogo), com data anterior à primeira Versão ou com XML mal formado fica "não conferido", com o motivo, contorno tracejado e contagem própria (princípio 4). XML bem formado que viola o XSD é divergência de estrutura de gravidade alta, e a comparação de itens e valores daquele documento fica "não comparada" até o XML passar no XSD.
3. **Mestre-detalhe no relatório (D7).** A lista de documentos (ou de divergências) fica ao lado do painel do documento e cai para uma coluna só abaixo de 64 rem; `Esc` fecha e devolve o foco à linha. Ordem padrão da lista: maior gravidade primeiro.
4. **Rastreabilidade na primeira dobra.** O relatório traz a lista das Versões distintas com a contagem de documentos de cada uma (o `BlocoRastreabilidade` aceita uma lista de Versões); o painel, a prévia do PDF (em cada página), a planilha (aba Rastreabilidade) e o DANFSe repetem o bloco.
5. **Um primário por tela.** Em U3 o primário é "Adicionar ao catálogo" e só existe na visão "Itens fora do catálogo"; nas demais, as ações são secundárias (Exportar, Refazer a Auditoria). Em U1, Nova Auditoria; em U2, Iniciar; em U4 e U5, Baixar.
6. **Itens fora do catálogo entram como sugeridos** e não gastam Classificação do Plano, porque a sugestão já foi feita pela Auditoria (suposição; ver pendências). A decisão de confirmar continua do contador, em Itens, e depois ele refaz a Auditoria.
7. **Envio em duas etapas honestas.** O envio dos arquivos depende da tela aberta (a faixa pede para ficar); só depois a Auditoria segue em segundo plano e o contador pode sair (padrão 7.3). A conferência de cada arquivo (extensão, tamanho, ZIP vazio) acontece antes de iniciar e não bloqueia os arquivos bons.
8. **DANFSe mostra o que o XML destaca**, não o esperado, e avisa quando o documento tem divergência: o PDF que o contador envia ao cliente não pode esconder um valor errado.
9. **Gratuito (Q15, D8).** Aba com marca "Pro" (ícone, texto e contorno), a mesma explicação em U1 e U2, o preço dito (R$ 99 por mês, no cartão, sem plano anual e sem teste automático) e a ação para C2. Nada some e nada finge estar disponível.
10. **PDF e DANFSe em prévia que segue o tema da tela.** O arquivo real é em papel claro; a prévia usa o papel do tema para não ofuscar no escuro. Mostra duas páginas do PDF.

## Como ligar o backend sem refazer a interface

Mesmo caminho da onda 1.

1. **Uma porta de dados.** As telas só leem por `dominio/fonte.ts`, que reexporta `dominio/fonte-auditoria.ts` (`listarAuditorias`, `obterAuditoria`, `listarDocumentos`, `listarDivergencias`, `obterDocumento`). Hoje leem `dominio/ilustrativo/auditorias.ts`. Na integração cada função chama o cliente tipado dos contratos Zod, com a mesma assinatura, e `ilustrativo/auditorias.ts` sai. Toda leitura recebe a Empresa atendida e responde "não encontrada" para Auditoria de outra Empresa (há teste).
2. **Tipos e regras puras.** `dominio/auditoria.ts` tem os tipos (termos do glossário; dinheiro em texto decimal) e as regras que o motor e a API vão ter: `versaoNaData` (Q6), `resumir` (contagens por situação, gravidade, tipo e Versão), `itensDesconhecidos`. Testes em `dominio/auditoria.test.ts`.
3. **Estado na URL.** `gravidade`, `tipo`, `situacao`, `visao`, `documento`, `ordem` e `pagina` são lidos na página e passados já filtrados à tela de cliente.
4. **O que sai na integração:** `prototipo/rotas-onda3.ts`, `?simular=`, `ControlesPrototipo`, os `setTimeout` que fazem as vezes do envio, do worker, do PDF e da exportação, e a lista de exemplos de U2. O estado "Gratuito" (`?simular=gratuito`) vira o Plano da Conta.
5. **Pastas novas:** `componentes/auditoria/` (situação do documento, resultado do item, explicação do Pro, painel do documento) e `componentes/telas/` (`auditorias`, `auditoria-nova`, `auditoria`, `auditoria-exportar`, `danfse`).

## Componentes base novos ou mudados (com história no Ladle)

- `SeloGravidade` (novo): ícone, rótulo e cor; alta em magenta de divergência, média em âmbar, baixa só contorno. Em escala de cinza a forma carrega a gravidade.
- `BlocoRastreabilidade`: `versao` aceita uma lista de Versões, cada uma com a contagem de documentos opcional ("Versões das tabelas").
- `FaixaTarefa`: `unidade`, `versaoRotulo` e `podeSair` (envio de arquivos pede para ficar na tela). `ToastTarefa`: `unidade` ("documentos").
- `PainelMestreDetalhe`: `rotuloFechar` (o botão dizia "Fechar painel do Item").

Composições de tela (não são base): `SeloDaSituacao`, `ResultadoDoItem`, `ExplicacaoPro`, `PainelDoDocumento`.

## Verificação

- `pnpm --filter @conferai/web prototipos:testar`: `next build` e Playwright. O manifesto `prototipo/rotas-onda3.ts` entra em `prototipo/rotas.ts`, então o axe confere toda tela e estado da onda 3, claro e escuro, a 1280 px, e a 390 px; e a conferência de que nada passa da borda no celular.
- **Teclado** (`prototipos.teclado-auditoria.spec.ts`, 20 casos): `g a` e `n`; marca Pro no Gratuito; envio (sem arquivo, um XML, arquivos com problema, ZIP, extensão recusada); `Enter` e `Esc` no painel com devolução do foco; filtros na URL; documento não conferido; `Shift+E` e o bloco em cada página do PDF; planilha; adicionar Itens ao catálogo; DANFSe; 404 para NF-e, para outra Empresa; tarefa em segundo plano com aviso; repetir só os que falharam; período.
- **Regressão visual** (`prototipos.visual-auditoria.spec.ts`): nove telas nos dois temas a 1280 px e três a 390 px, em Linux. Imagens novas ou mudadas: `pnpm --filter @conferai/web prototipos:visual atualizar` (Docker) e revisar o diff no PR. As 21 imagens da onda 3 foram tiradas no runner do CI (Linux x64, mesma configuração) e copiadas do artefato `prototipos-resultados`, porque o Docker local travou por falta de disco; na próxima atualização, o comando acima as regrava no mesmo ambiente. O catálogo ganhou as histórias de `SeloGravidade`, `VariasVersoes`, e as variantes da faixa e do toast de tarefa.
- `pnpm --filter @conferai/web test`: `dominio/auditoria.test.ts` (Versão pela data do documento, coerência da situação com o conteúdo, não conferido fora da conta dos conformes, isolamento entre Empresas).

## Pendências e o que não foi verificado

- **Critério de gravidade**, **limites de envio** (XML até 2 MB, ZIP até 50 MB e 500 documentos, ilustrativos) e **se adicionar Item sugerido gasta Classificação do Plano**: decisões de engenharia e de produto; o protótipo diz o que assume.
- **Texto "em desenvolvimento"** da Auditoria em `/precos`, C2 e landing sai quando a onda 3 for ao ar; este PR não toca nelas.
- **E3 (Visão geral)** deveria listar as "Últimas Auditorias" (6.2, item 4); não foi tocada para não colidir com a onda 2, e entra na integração.
- **DANFSe**: o leiaute é ilustrativo; o oficial é o do padrão nacional da NFS-e e precisa ser conferido na implementação. Nome dos elementos do XML e caminhos de erro do XSD também são ilustrativos.
- **Tarefa em segundo plano, envio, PDF e exportação** são `setTimeout` e estado local; nada persiste. Em `?simular=concluindo` a lista não ganha os 36 documentos que faltam.
- **O título de `/prototipos` ainda diz "Protótipos da onda 1"**; o índice mostra o grupo "Auditoria" sem ter sido tocado.
- Dados ilustrativos: nenhum CNPJ, documento, chave de acesso, NCM, cClassTrib, norma, alíquota (9% de CBS e 18% de IBS, 17,7% nos valores divergentes) ou valor é real e nada foi conferido contra a Receita.
- Aprovação do Douglas pendente (critério de aceite da #18).
