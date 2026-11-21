import type { Cadastro, Conta, Problema } from "@conferai/contratos";

// Cliente da API de Contas para o navegador. Chama a própria origem (`/contas/*`), que o `proxy.ts`
// encaminha à API, com o cookie de sessão. Os tipos vêm dos contratos Zod, a fonte única da verdade.
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly problema?: Problema,
  ) {
    super(problema?.title ?? `Erro ${status}`);
  }
  get codigo() {
    return this.problema?.codigo;
  }
  // Mensagem do contrato para um campo do corpo (RFC 9457, extensão `campos`).
  campo(caminho: string) {
    return this.problema?.campos?.find((c) => c.caminho === caminho)?.mensagem;
  }
}

export const chamar = async <T = undefined>(
  caminho: string,
  { metodo = "POST", corpo }: { metodo?: "GET" | "POST"; corpo?: unknown } = {},
): Promise<T> => {
  const resposta = await fetch(caminho, {
    method: metodo,
    credentials: "same-origin",
    headers: corpo === undefined ? undefined : { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!resposta.ok)
    throw new ErroDaApi(resposta.status, await resposta.json().catch(() => undefined));
  return (resposta.status === 204 ? undefined : await resposta.json()) as T;
};

export const cadastrar = (dados: Cadastro) => chamar("/contas/cadastro", { corpo: dados });
export const confirmarEmail = (token: string) =>
  chamar("/contas/confirmar-email", { corpo: { token } });
export const reenviarConfirmacao = (email: string) =>
  chamar("/contas/reenviar-confirmacao", { corpo: { email } });
export const entrar = (email: string, senha: string) =>
  chamar<Conta>("/contas/entrar", { corpo: { email, senha } });
export const sair = () => chamar("/contas/sair");
export const sairDeTodosOsDispositivos = () => chamar("/contas/sair-de-todos-os-dispositivos");
export const esqueciASenha = (email: string) =>
  chamar("/contas/esqueci-a-senha", { corpo: { email } });
export const redefinirSenha = (token: string, novaSenha: string) =>
  chamar("/contas/redefinir-senha", { corpo: { token, novaSenha } });
export const aceitarTermos = () =>
  chamar<Conta>("/contas/aceitar-termos", { corpo: { aceiteTermos: true } });
// Devolve a URL do Google; quem chama navega até ela.
export const iniciarGoogle = (proximo?: string) =>
  chamar<{ url: string }>("/contas/google", { corpo: { proximo } });
