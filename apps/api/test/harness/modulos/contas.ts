import { LIMITES_PADRAO } from "../../../src/contas/limite-tentativas.ts";
import { EMAIL_DO_DONO, URL_WEB } from "../constantes.ts";
import type { CriarFake } from "../fake.ts";
import { criarGoogleFake } from "../google-fake.ts";

declare module "../fake.ts" {
  interface FakesDosModulos {
    // O fake do login com Google existe só com `{ google: true }`.
    contas: { google: ReturnType<typeof criarGoogleFake> | undefined };
  }
}

const CONFIG_CONTAS_PADRAO = {
  segredo: "s".repeat(32),
  termosUsoVersao: "1",
  politicaPrivacidadeVersao: "1",
  proxyConfiavel: false,
  administradores: [EMAIL_DO_DONO],
};

// A suíte de Conta cria muitas Contas no mesmo IP; não exercitamos o limite a menos que o teste peça.
const LIMITES_TESTE = Object.fromEntries(
  Object.entries(LIMITES_PADRAO).map(([acao, limite]) => [acao, { ...limite, maximo: 10_000 }]),
) as typeof LIMITES_PADRAO;

const fake: CriarFake<{ google: ReturnType<typeof criarGoogleFake> | undefined }> = ({
  urlApi = "http://api.teste",
  contas = {},
  limitesTentativas = LIMITES_TESTE,
  google = false,
}) => {
  const googleFake = google ? criarGoogleFake() : undefined;
  return {
    dependencias: {
      contas: { ...CONFIG_CONTAS_PADRAO, ...contas, urlApi, urlWeb: URL_WEB },
      limitesTentativas,
      provedoresSociais: google
        ? { google: { clientId: "id-de-teste", clientSecret: "segredo-de-teste" } }
        : undefined,
    },
    expor: { google: googleFake },
    encerrar: () => googleFake?.restaurar(),
  };
};
export default fake;
