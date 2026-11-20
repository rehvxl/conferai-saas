export type PerfilGoogle = {
  email: string;
  emailVerificado: boolean;
  nome?: string;
  // Identificador estável da pessoa no Google (`sub`); padrão derivado do e-mail.
  sub?: string;
};

// O Better Auth só liga o Google se houver credenciais; no modo simulado entram estas, que nunca saem daqui.
export const CREDENCIAIS_SIMULADAS = {
  clientId: "simulado.apps.googleusercontent.com",
  clientSecret: "simulado",
};

const base64url = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

// Google simulado: só o endpoint de troca de código (`oauth2.googleapis.com/token`) é interceptado e devolve
// um ID token com o perfil combinado, sem rede. O resto do `fetch` segue real. O Better Auth não confere a
// assinatura do token nessa troca (ele o recebe direto do Google por TLS), então o fluxo é o do provedor real.
// Serve aos testes da API e ao modo `PROVEDORES_SIMULADOS` (a tela de consentimento simulada autoriza o perfil).
export const criarGoogleSimulado = () => {
  const perfis = new Map<string, PerfilGoogle>();
  let sequencia = 0;
  const fetchReal = globalThis.fetch;
  const interceptar = async (entrada: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
    if (url.hostname !== "oauth2.googleapis.com") return fetchReal(entrada, init);
    const corpo = entrada instanceof Request ? await entrada.text() : String(init?.body);
    const codigo = new URLSearchParams(corpo).get("code") ?? "";
    const perfil = perfis.get(codigo);
    // Código de uso único, como o do Google.
    perfis.delete(codigo);
    if (!perfil) return Response.json({ error: "invalid_grant" }, { status: 400 });
    return Response.json({
      access_token: "token-de-acesso-falso",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: `${base64url({ alg: "none" })}.${base64url({
        iss: "https://accounts.google.com",
        sub: perfil.sub ?? `google-${perfil.email}`,
        email: perfil.email,
        email_verified: perfil.emailVerificado,
        name: perfil.nome ?? "Pessoa do Google",
      })}.sem-assinatura`,
    });
  };
  return {
    // Código de autorização que o "Google" devolveria ao callback para este perfil.
    autorizar: (perfil: PerfilGoogle) => {
      const codigo = `codigo-${++sequencia}-${crypto.randomUUID()}`;
      perfis.set(codigo, perfil);
      return codigo;
    },
    // Passa a interceptar o `fetch` global; devolve quem o desfaz.
    instalar: () => {
      globalThis.fetch = interceptar as typeof fetch;
      return () => {
        globalThis.fetch = fetchReal;
      };
    },
  };
};

export type GoogleSimulado = ReturnType<typeof criarGoogleSimulado>;

// A URL de autorização do Google vira a tela de consentimento simulada da web, com os mesmos parâmetros
// (`state`, `redirect_uri`...).
export const urlDoConsentimentoSimulado = (urlDoGoogle: string, urlWeb: string) => {
  const consentimento = new URL("/simulado/google", urlWeb);
  consentimento.search = new URL(urlDoGoogle).search;
  return consentimento.toString();
};
