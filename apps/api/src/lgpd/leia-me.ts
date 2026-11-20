// Texto do LEIA-ME.txt dentro do ZIP de exportação (um JSON por módulo com gancho LGPD).
export const LEIA_ME_EXPORTACAO = `Exportação de dados da Conta — Conferai

Cada arquivo .json corresponde a um módulo da API. Os nomes seguem o registro em docs/arquitetura/lgpd.md.

contas.json — dados da Conta, formas de entrar (sem segredos) e metadados de sessão
planos.json — consumo mensal e histórico de concessões de Conta de teste
assinaturas.json — espelho local da Assinatura no Stripe (sem dados de cartão)
empresas-atendidas.json — Empresas atendidas cadastradas
catalogo.json — Itens do catálogo
importacao.json — resultados de importação de planilhas
classificacao.json — histórico completo de Classificações
sugestao-ia.json — chamadas de IA, orçamento mensal e ajustes de limite (sem descrições de Item)
simulacao.json — Simulações gravadas

Valores numéricos e datas estão em texto (ISO 8601 para instantes). Este arquivo expira em 24 horas após a geração.

Módulos novos (ex.: avisos) entram na exportação quando declaram exportarDadosDaConta no modulo.ts — ver docs/arquitetura/lgpd.md.
`;
