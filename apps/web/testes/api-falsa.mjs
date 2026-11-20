// API de Contas falsa, só para os testes dos protótipos (`playwright.prototipos.config.ts`): eles
// conferem acessibilidade, teclado e visual das telas sem Postgres nem API de verdade. O comportamento
// real (cadastro, e-mail, sessão) é do `e2e.*.spec.ts`, contra a API de verdade.
import { createServer } from "node:http";

const PORTA = Number(process.env.PORTA_API_FALSA ?? 61002);
const SESSAO = "conferai.session_token=teste";
const conta = {
  id: "c_teste",
  nome: "Conta de exemplo",
  email: "contador@exemplo.com.br",
  emailConfirmado: true,
  administrador: false,
  termosAceitosEm: "2026-10-14T12:00:00.000Z",
  termosUsoVersaoAceita: "1",
  politicaPrivacidadeVersaoAceita: "1",
  termosPendentes: false,
  entradas: ["senha"],
};

const lerCorpo = (req) =>
  new Promise((resolve) => {
    let texto = "";
    req.on("data", (pedaco) => {
      texto += pedaco;
    });
    req.on("end", () => resolve(texto ? JSON.parse(texto) : {}));
  });

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://api-falsa");
  const corpo = req.method === "POST" ? await lerCorpo(req) : {};
  const json = (status, dados, cabecalhos = {}) => {
    res.writeHead(status, {
      "content-type": status >= 400 ? "application/problem+json" : "application/json",
      ...cabecalhos,
    });
    res.end(dados === undefined ? undefined : JSON.stringify(dados));
  };
  const problema = (status, codigo) =>
    json(status, { type: `urn:conferai:problema:${codigo}`, title: codigo, status, codigo });
  const tokenValido = corpo.token === "valido";

  if (req.method === "GET" && pathname === "/contas/provedores")
    return json(200, { google: true, simulado: false });
  if (req.method === "GET" && pathname === "/contas/eu")
    return (req.headers.cookie ?? "").includes(SESSAO)
      ? json(200, conta)
      : problema(401, "nao_autenticado");
  if (req.method !== "POST") return problema(404, "rota_nao_encontrada");

  switch (pathname) {
    case "/contas/cadastro":
    case "/contas/reenviar-confirmacao":
    case "/contas/esqueci-a-senha":
      return json(202, { email: corpo.email });
    case "/contas/confirmar-email":
    case "/contas/redefinir-senha":
      return tokenValido ? json(204) : problema(400, "token_invalido");
    case "/contas/entrar":
      if (corpo.senha === "senha-errada") return problema(401, "credenciais_invalidas");
      if (String(corpo.email).startsWith("nao-confirmado"))
        return problema(403, "email_nao_confirmado");
      return json(200, conta, { "set-cookie": `${SESSAO}; Path=/` });
    case "/contas/aceitar-termos":
      return json(200, conta);
    case "/contas/google":
      return json(200, { url: "/entrar?error=access_denied" });
    case "/contas/sair":
    case "/contas/sair-de-todos-os-dispositivos":
      return json(204);
    default:
      return problema(404, "rota_nao_encontrada");
  }
}).listen(PORTA, () => console.log(`API falsa em ${PORTA}`));
