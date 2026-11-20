// Portas de todos os servidores que o e2e sobe, num lugar só: uma nova entra aqui e a conferência abaixo
// derruba a suíte se repetir outra. Sem importações, para qualquer arquivo do e2e poder usá-lo. O Postgres
// (Testcontainers) usa porta aleatória, e o SMTP da API aponta para uma porta fechada de propósito (o e-mail
// não é entregue no e2e). As faixas são: 61000 catálogo, 61001 protótipos e 61002 API falsa deles (literais
// nas configs e em `api-falsa.mjs`); 61003 a 61008 o e2e de acesso (abaixo); 62012 a 62016 o e2e da pilha
// real. As configs de e2e rodam uma depois da outra no job `e2e` do CI, que descobre `playwright.*.config.ts` sozinho; nenhuma porta se repete.
export const PORTA_DA_API = 62012;
export const PORTA_DA_WEB = 62013;
export const PORTA_DA_WEB_SEM_API = 62014;
export const PORTA_DO_STRIPE = 62015;
export const PORTA_DA_FONTE_CNPJ = 62016;

// E2e de acesso (`playwright.acesso.config.ts`): duas pilhas, com e sem login com Google, e a dos provedores simulados.
export const COM_GOOGLE = { web: 61003, api: 61004 };
export const SEM_GOOGLE = { web: 61005, api: 61006 };
export const SIMULADA = { web: 61007, api: 61008 };

const todas = [
  COM_GOOGLE.web,
  COM_GOOGLE.api,
  SEM_GOOGLE.web,
  SEM_GOOGLE.api,
  SIMULADA.web,
  SIMULADA.api,
  PORTA_DA_API,
  PORTA_DA_WEB,
  PORTA_DA_WEB_SEM_API,
  PORTA_DO_STRIPE,
  PORTA_DA_FONTE_CNPJ,
];
if (new Set(todas).size !== todas.length) throw new Error("e2e-portas: porta repetida");
