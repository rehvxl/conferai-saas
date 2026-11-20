# Módulo `contas`

Conta, login (e-mail e senha, Google; Apple na onda 4) e aceite dos termos. Código em `apps/api/src/contas/`.

Índice e convenções: [`docs/arquitetura.md`](../arquitetura.md). Termos em [`GLOSSARY.md`](../../GLOSSARY.md).

O `contas` expõe `exigirConta`, que entrega o `contaId` da sessão aos demais módulos, e `exigirAdministrador` (404 para quem não é o dono do produto, ver `ADMIN_EMAILS`); `exigirConta` também recusa com 403 a Conta que ainda não aceitou os termos (a do Google, antes da tela A2).

O navegador só fala com a origem da web: o `proxy.ts` do Next encaminha `/contas/*` à API e protege as rotas do painel. O cookie de sessão fica na origem da web, e o servidor do Next o usa para perguntar à API quem é a Conta (guarda do painel em `dominio/sessao.ts`).
