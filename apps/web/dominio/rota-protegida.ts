// Cabeçalho que o `proxy.ts` põe na requisição do painel (menos as Tabelas, consulta pública) para o
// layout saber que ali a sessão é obrigatória.
export const ROTA_PROTEGIDA = "x-rota-protegida";
