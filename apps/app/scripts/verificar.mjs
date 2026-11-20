// Verificação do protótipo do app no navegador (Expo web): exporta, serve com retorno ao index (SPA),
// abre cada tela nos tamanhos de iPhone e de Android, claro e escuro, roda o axe (WCAG 2.2 AA), confere
// fluxos de teclado e toque e grava as capturas em docs/design/app-onda4/. Não substitui o Simulador
// do iOS nem o emulador do Android: ver docs/design/app-onda4.md, "O que não foi verificado".
//
//   pnpm --filter @conferai/app verificar            exporta e verifica
//   pnpm --filter @conferai/app verificar --sem-exportar
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const dist = join(raiz, "dist");
const saida = join(raiz, "..", "..", "docs", "design", "app-onda4");
const porta = 61002;
if (!process.argv.includes("--sem-exportar")) {
  execFileSync("pnpm", ["exec", "expo", "export", "--platform", "web"], {
    cwd: raiz,
    stdio: "inherit",
    env: { ...process.env, CI: "1" },
  });
}

const tipos = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".css": "text/css",
};
const servidor = createServer((req, res) => {
  const caminho = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
  let arquivo = join(dist, caminho);
  if (!arquivo.startsWith(dist) || !existsSync(arquivo) || statSync(arquivo).isDirectory())
    arquivo = join(dist, "index.html");
  res.setHeader("content-type", tipos[extname(arquivo)] ?? "application/octet-stream");
  createReadStream(arquivo).pipe(res);
}).listen(porta);

const aparelhos = [
  { id: "ios", nome: "iPhone", viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 },
  {
    id: "android",
    nome: "Android",
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
  },
];
const E = "/empresas/e_7k2m9q";
const telas = [
  ["01-entrar", "M1 Entrar", "/entrar"],
  ["02-empresas", "M2 Empresas atendidas", "/empresas"],
  ["03-empresa", "M3 Empresa atendida", E],
  ["04-itens", "M4 Itens", `${E}/itens`],
  ["04b-itens-a-revisar", "M4 Itens, a revisar", `${E}/itens?estado=a-revisar`],
  ["05-item-sugerida", "M5 Item sugerida", `${E}/itens/i_7k2045`],
  ["05b-item-confirmada-afetada", "M5 Item confirmada, afetada", `${E}/itens/i_7k2001`],
  ["05c-item-a-revisar", "M5 Item a revisar", `${E}/itens/i_7k2039`],
  ["06-simulacao", "M6 Simulação", "/simulacao"],
  [
    "06b-simulacao-resultado",
    "M6 Resultado",
    "/simulacao/resultado?opcao=i_7k2004&valor=100000&uf=SP",
  ],
  ["06c-simulacao-sem-internet", "M6 Simulação sem internet", "/simulacao?simular=offline"],
  ["07-tabelas", "M7 Tabelas", "/tabelas"],
  ["07b-codigo", "M7 Código", "/tabelas/900001?tabela=cclasstrib"],
  ["08-avisos", "M8 Avisos", "/avisos"],
  [
    "08b-avisos-sem-notificacoes",
    "M8 Avisos, notificações desligadas",
    "/avisos?simular=sem-notificacoes",
  ],
  ["08c-aviso", "M8 Aviso", "/avisos/a_1"],
  ["09-conta", "M9 Conta e Plano", "/conta"],
];
const mexe = (url, p) => `${url}${url.includes("?") ? "&" : "?"}plataforma=${p}`;

mkdirSync(join(saida, "capturas"), { recursive: true });
const navegador = await chromium.launch();
const falhas = [];
const aguardar = async (page) => {
  await page.waitForFunction(() => document.fonts.status === "loaded");
  await page.getByRole("heading").first().waitFor();
  await page.waitForTimeout(150);
};

for (const a of aparelhos) {
  for (const [esquema, colorScheme] of [
    ["claro", "light"],
    ["escuro", "dark"],
  ]) {
    const ctx = await navegador.newContext({
      viewport: a.viewport,
      deviceScaleFactor: esquema === "claro" ? a.deviceScaleFactor : 1,
      colorScheme,
      locale: "pt-BR",
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    for (const [arquivo, titulo, url] of telas) {
      await page.goto(`http://localhost:${porta}${mexe(url, a.id)}`, { waitUntil: "load" });
      await aguardar(page);
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const v of r.violations)
        falhas.push(
          `axe ${a.nome} ${esquema} ${titulo}: ${v.id} em ${v.nodes
            .map((n) => n.target.join(" "))
            .slice(0, 2)
            .join("; ")}`,
        );
      // Capturas: as duas plataformas no claro; o escuro só no iPhone, para o diff caber no PR.
      if (esquema === "claro" || a.id === "ios")
        await page.screenshot({
          path: join(saida, "capturas", `${arquivo}-${a.id}-${esquema}.png`),
          fullPage: false,
        });
    }
    if (erros.length) falhas.push(`erro de página ${a.nome} ${esquema}: ${erros[0]}`);
    await ctx.close();
  }
}

// Fluxos: confirmar, reabrir, corrigir, filtros, Simulação, avisos e entrar, nos dois aparelhos.
const confere = async (nome, f) => {
  try {
    await f();
  } catch (e) {
    falhas.push(`fluxo ${nome}: ${String(e.message).split("\n")[0]}`);
  }
};
const esperar = async (cond, ms = 4000) => {
  const fim = Date.now() + ms;
  while (Date.now() < fim) if (await cond()) return;
  throw new Error("tempo esgotado");
};
for (const a of aparelhos) {
  const ctx = await navegador.newContext({
    viewport: a.viewport,
    locale: "pt-BR",
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  const abre = async (url) => {
    await page.goto(`http://localhost:${porta}${mexe(url, a.id)}`, { waitUntil: "load" });
    await aguardar(page);
  };
  await confere(`${a.nome}, Apple só no iPhone`, async () => {
    await abre("/entrar");
    const apple = await page.getByRole("button", { name: "Entrar com a Apple" }).count();
    if (apple !== (a.id === "ios" ? 1 : 0)) throw new Error(`botão da Apple: ${apple}`);
  });
  await confere(`${a.nome}, o rótulo do botão primário não some no fundo`, async () => {
    for (const tema of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: tema });
      await abre("/entrar");
      const [texto, fundo] = await page
        .getByRole("button", { name: "Entrar", exact: true })
        .evaluate((el) => [
          getComputedStyle(el.querySelector("div[dir], span, div") ?? el).color,
          getComputedStyle(el).backgroundColor,
        ]);
      if (texto === fundo) throw new Error(`${tema}: texto ${texto} igual ao fundo`);
    }
    await page.emulateMedia({ colorScheme: "light" });
  });
  await confere(`${a.nome}, o tema escuro segue o sistema e a escolha em Conta`, async () => {
    const fundo = () =>
      page
        .locator(".bg-papel")
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    // Papel claro #f6f2e9 e escuro #1b1714, de `@conferai/ui-tokens`.
    await page.emulateMedia({ colorScheme: "dark" });
    await abre("/conta");
    if ((await fundo()) !== "rgb(27, 23, 20)") throw new Error(`sistema escuro: ${await fundo()}`);
    await page.getByRole("radio", { name: "Claro" }).click();
    if ((await fundo()) !== "rgb(246, 242, 233)")
      throw new Error(`escolha Claro: ${await fundo()}`);
    await page.emulateMedia({ colorScheme: "light" });
  });
  await confere(`${a.nome}, entrar pede e-mail e senha e leva a Empresas`, async () => {
    await abre("/entrar");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.getByText("Informe o e-mail da sua Conta.").waitFor();
    await page.getByLabel("E-mail").fill("contador@exemplo.com.br");
    await page.getByLabel("Senha", { exact: true }).fill("segredo");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.getByRole("heading", { name: "Empresas atendidas" }).waitFor();
  });
  await confere(
    `${a.nome}, confirmar só no Item aberto, com base legal e Versão na tela`,
    async () => {
      await abre(`${E}/itens`);
      // Na lista não existe botão de confirmar: só abrir o Item (D9 e Q7).
      if ((await page.getByRole("button", { name: "Confirmar Classificação" }).count()) !== 0)
        throw new Error("a lista tem botão de confirmar");
      await page.getByRole("link", { name: /Embalagem plástica para alimentos/ }).click();
      await page.getByLabel("Rastreabilidade do resultado").waitFor();
      await page.getByRole("button", { name: "Confirmar Classificação" }).click();
      await page.getByText("Classificação confirmada por Você.").waitFor();
      await page.getByRole("button", { name: "Reabrir a Classificação" }).waitFor();
    },
  );
  await confere(`${a.nome}, o estado persiste na lista`, async () => {
    await page.getByRole("link", { name: /Voltar para Itens/ }).click();
    await page.getByRole("radio", { name: /Confirmadas.*5/ }).waitFor();
  });
  await confere(`${a.nome}, corrigir volta a sugerida`, async () => {
    await abre(`${E}/itens/i_7k2046`);
    await page.getByRole("button", { name: "Corrigir" }).click();
    await page.getByRole("button", { name: /Usar o cClassTrib 900002/ }).click();
    await page.getByText(/Corrigida para o cClassTrib 900002/).waitFor();
    await page.getByRole("button", { name: "Confirmar Classificação" }).waitFor();
  });
  await confere(`${a.nome}, Item afetado pede manter confirmada ou reabrir`, async () => {
    await abre(`${E}/itens/i_7k2001`);
    await page
      .getByRole("button", { name: /Manter confirmada, revisada na Versão T-0043/ })
      .click();
    await page.getByText(/Mantida confirmada/).waitFor();
  });
  await confere(`${a.nome}, filtro a revisar`, async () => {
    await abre(`${E}/itens`);
    await page.getByRole("radio", { name: /A revisar.*2/ }).click();
    await page.getByText("Material de limpeza para uso industrial").waitFor();
  });
  await confere(`${a.nome}, Simulação offline e valor inválido`, async () => {
    await abre("/simulacao?simular=offline");
    await page.getByText("Sem internet").first().waitFor();
    await page.getByLabel("Valor do Item").fill("abc");
    await page.getByRole("button", { name: "Simular" }).click();
    await page.getByText("Informe um valor, como 1.000,00.").waitFor();
    await page.getByLabel("Valor do Item").fill("1.000,00");
    await page.getByRole("button", { name: "Simular" }).click();
    await page.getByRole("heading", { name: "Resultado" }).waitFor();
    await page.getByText("A Simulação fica neste aparelho").waitFor();
    await page.getByText("R$ 270,00").first().waitFor();
  });
  await confere(`${a.nome}, sem venda de Assinatura`, async () => {
    for (const u of ["/conta", "/entrar", "/avisos"]) {
      await abre(u);
      const texto = (await page.locator("body").textContent()).toLowerCase();
      for (const proibido of ["assinar", "comprar", "preço", "r$ 99", "upgrade", "pagamento"])
        if (texto.includes(proibido)) throw new Error(`${u} contém "${proibido}"`);
    }
  });
  await confere(`${a.nome}, aviso lido e notificações`, async () => {
    await abre("/avisos?simular=sem-notificacoes");
    await page.getByRole("button", { name: "Ativar notificações" }).click();
    await page.getByRole("button", { name: "Ativar notificações" }).waitFor({ state: "detached" });
  });
  await confere(`${a.nome}, tabelas buscam por código`, async () => {
    await abre("/tabelas");
    await page.getByLabel("Buscar").fill("900");
    await page.getByRole("radio", { name: "cClassTrib" }).click();
    await page.getByLabel("Buscar").fill("900003");
    await esperar(
      async () => (await page.getByText("Classificação tributária de exemplo 03").count()) === 1,
    );
  });
  await ctx.close();
}

await navegador.close();
servidor.close();
if (falhas.length) {
  console.error(`${falhas.length} falha(s):\n${falhas.join("\n")}`);
  process.exit(1);
}
console.log(`ok: ${telas.length} telas, 2 aparelhos, 2 temas, axe e fluxos sem falha`);
