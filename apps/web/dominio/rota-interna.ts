// Só rota interna volta depois do login (arquitetura de informação, 5.1, regra 6): nunca URL externa.
export const rotaInterna = (p?: string) =>
  p?.startsWith("/") && !p.startsWith("//") ? p : "/empresas";
