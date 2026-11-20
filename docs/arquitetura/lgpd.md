# LGPD: exportação e exclusão da Conta

Histórias 8 e 9 (issue #38). Rotas em `/contas/eu/exportacao` e `/contas/eu/exclusao`; o módulo `lgpd` orquestra, mas **não guarda dado de negócio** da Conta (só o ZIP pendente em `lgpd.exportacao_arquivo`).

## Ganchos no descritor do módulo

Em `apps/api/src/modulo.ts`, cada módulo pode declarar:

- `exportarDadosDaConta(contaId, db)` — objeto JSON serializável com os dados daquele módulo.
- `excluirDadosDaConta(contaId, tx)` — apaga dentro da **mesma** transação da exclusão.

Implementações ficam em `apps/api/src/lgpd/dados-conta.ts`; o descritor de cada módulo espalha o par correspondente de `apps/api/src/lgpd/ganchos.ts`.

**Módulos com gancho hoje:** `contas`, `planos`, `assinaturas`, `empresasAtendidas`, `catalogo`, `importacao`, `classificacao`, `sugestaoIa`, `simulacao`, `avisos`.

Módulos sem `contaId` (ex.: `tabelas`, `email`, `simulados`) não participam.

### Registrar um módulo novo (ex.: `avisos`, issue #33)

1. Se o módulo tiver tabelas com `conta_id`, crie `exportarDados…` e `excluirDados…` em `dados-conta.ts` (ou num `lgpd-conta.ts` do módulo, se a lógica for grande).
2. Exporte um objeto `ganchosLgpdAvisos` em `ganchos.ts` (ou no `ganchos.ts` do módulo importado por `ganchos.ts` central).
3. No `modulo.ts` do módulo: `...ganchosLgpdAvisos`.
4. Se a exclusão tiver dependência de FK, acrescente o nome do módulo na constante `ORDEM_EXCLUSAO` em `orquestrador.ts`.
5. Atualize `LEIA-ME.txt` (`leia-me.ts`) e este arquivo.

Não é preciso editar `app.ts`, `config.ts` nem o worker além de registrar o módulo em `modulos.ts`.

O `sugestaoIa` exporta, em `sugestao-ia.json`, chamadas, orçamento mensal e o histórico de ajuste de limite (`evento_orcamento`).

## Exportação

1. `POST /contas/eu/exportacao` — cria linha `pendente` e enfileira job `lgpd.exportacao`.
2. O worker monta um ZIP (`LEIA-ME.txt` + `<modulo>.json` por gancho).
3. `GET /contas/eu/exportacao/{id}` — estado; `GET …/arquivo` — download autenticado até `expiraEm` (24 h).

Nenhum conteúdo exportado vai para log.

## Exclusão

1. Confirmação: texto `excluir minha conta`; senha atual **ou** sessão atualizada nos últimos 15 min (Conta só com Google).
2. **Cancela a Assinatura no Stripe** (`cancelarAssinatura` na porta; simulado dispara webhook `deleted`). Falha bloqueia a exclusão.
3. Uma transação chama `excluirDadosDaConta` na ordem de `ORDEM_EXCLUSAO` (histórico de Classificação é apagado por inteiro — ver `classificacao.md`).
4. E-mail de confirmação (sem dado fiscal no log).

## Código principal

| Caminho | Papel |
|---|---|
| `apps/api/src/lgpd/servico.ts` | Casos de uso HTTP |
| `apps/api/src/lgpd/orquestrador.ts` | Ordem e agregação |
| `apps/api/src/lgpd/job-exportacao.ts` | Worker |
| `packages/contratos/src/lgpd.ts` | Contratos Zod/OpenAPI |

## Telas e páginas do web (issue #38)

- **C3** `/conta/dados` e **C4** `/conta/dados/excluir` (`apps/web/componentes/telas/conta.tsx`) chamam as rotas acima pelo navegador, via `/contas/*` (o `proxy.ts` as encaminha à API com o cookie). Cliente em `apps/web/dominio/lgpd.ts`. A exportação é pedida, acompanhada a cada 1,5 s e baixada por link direto para `/contas/eu/exportacao/{id}/arquivo`.
- **Excluir Conta** é diálogo de confirmação destrutiva (irreversível): frase `excluir minha conta` e senha, ou, para a Conta só com Google, entrar de novo com o Google quando a sessão tem mais de 15 min (`credencial_necessaria`). O 502 (`falha_ao_cancelar_assinatura`) vira mensagem clara; nada foi apagado e a tentativa se repete na mesma tela.
- **P3** `/termos` e **P4** `/privacidade`: texto em `apps/web/dominio/legal/` (dado, não JSX), renderizado por `componentes/documento-legal.tsx` em modo Read. A versão mostrada é `TERMOS_USO_VERSAO` / `POLITICA_PRIVACIDADE_VERSAO` (as mesmas variáveis da API, padrão `1`; defina-as no ambiente da web também). Mudou o texto: suba a versão e `VIGENTE_DESDE` em `dominio/legal/versoes.ts`. `[razão social]`, `[CNPJ/CPF]`, `[contato]` e `[foro]` aparecem destacados e precisam ser preenchidos, e o texto passa por advogado antes do lançamento.
- Rodapé da landing e do painel com os links de Termos e Privacidade.
- E2e: `apps/web/testes/e2e.lgpd.spec.ts` (o e2e sobe também o worker; o Stripe de mentira recusa o cancelamento sob comando).
