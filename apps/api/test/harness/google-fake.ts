import { vi } from "vitest";

export type PerfilGoogle = {
  email: string;
  emailVerificado: boolean;
  nome?: string;
  // Identificador estável da pessoa no Google (`sub`); padrão derivado do e-mail.
  sub?: string;
};

const base64url = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

// Fake do Google: só o endpoint de troca de código (`oauth2.googleapis.com/token`) é interceptado e
// devolve um ID token com o perfil combinado com o teste, sem rede. O resto do `fetch` segue real. A
// assinatura do token não é conferida pelo Better Auth nessa troca (ele a recebe direto do Google por TLS).
export const criarGoogleFake = () => {
  const perfis = new Map<string, PerfilGoogle>();
  const fetchReal = globalThis.fetch;
  vi.stubGlobal("fetch", async (entrada: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
    if (url.hostname !== "oauth2.googleapis.com") return fetchReal(entrada, init);
    const corpo = entrada instanceof Request ? await entrada.text() : String(init?.body);
    const perfil = perfis.get(new URLSearchParams(corpo).get("code") ?? "");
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
  });
  let sequencia = 0;
  return {
    // Código de autorização que o "Google" devolveria ao callback para este perfil.
    autorizar: (perfil: PerfilGoogle) => {
      const codigo = `codigo-${++sequencia}`;
      perfis.set(codigo, perfil);
      return codigo;
    },
    restaurar: () => vi.unstubAllGlobals(),
  };
};
