# Better Auth atrás de rotas próprias, com sessão por cookie

A autenticação usa o Better Auth sobre o Postgres (Drizzle), mas **não** montamos o handler HTTP dele: as rotas de `/contas/*` são nossas, declaradas com `@hono/zod-openapi` e contratos Zod, e chamam `auth.api.*` por dentro. Assim todo endpoint tem contrato, OpenAPI gerado e erros RFC 9457 como o resto da API (a lib devolveria o formato dela). A sessão é um cookie `HttpOnly`, `SameSite=Lax` (`Secure` quando a API roda em HTTPS), com o token guardado em `contas.sessao`; o `contaId` de todo o resto da API vem dela (`exigirConta`), nunca do corpo ou da URL.

Consequências que valem registrar:

- **CSRF é nosso**: o Better Auth só checa origem quando recebe a `Request`, e passá-la muda o retorno da lib para `Response`. Por isso um middleware global (`exigirOrigemConfiavel`) recusa com 403 qualquer requisição que muda estado, traz cookie e não vem da origem da web.
- **Sem enumeração de e-mails**: cadastro, reenvio e "esqueci a senha" respondem 202 igual exista a Conta ou não; login errado é sempre `credenciais_invalidas`. E-mails saem em segundo plano para o tempo de resposta também não revelar nada.
- **Aceite dos termos** é gravado com a data (`termosAceitosEm`) e a versão vigente de cada documento (`termosUsoVersaoAceita`, `politicaPrivacidadeVersaoAceita`) quando o cadastro por e-mail cria a Conta. Conta criada por provedor social nasce sem aceite; o #21 registra o aceite no fluxo dele. Versão nova exige novo aceite (`POST /contas/aceitar-termos`; `termosPendentes` em `GET /contas/eu`).
- **Login com Google (#21)** entra como `provedoresSociais` em `criarAuth` e monta o handler do Better Auth sob `basePath` (`/contas/auth`) só para o callback OAuth. A vinculação automática a uma Conta existente só acontece quando o provedor garante o e-mail verificado (`accountLinking` sem provedores confiáveis).
- **Limite de tentativas** do Better Auth só vale no handler dele, que não usamos. Login, cadastro, confirmação e redefinição usam limitador nosso no Postgres (janela deslizante por IP e e-mail), com resposta RFC 9457 `429` e cabeçalho `Retry-After`.

## Considered Options

- **Handler do Better Auth montado direto**: menos código, mas rotas sem contrato Zod/OpenAPI e erros em outro formato, contra `CODING_STANDARDS.md`.
- **Auth próprio (argon2 + tabelas)**: controle total, mas reimplementa confirmação, redefinição, sessões e vinculação social, que são justamente onde se erra.
