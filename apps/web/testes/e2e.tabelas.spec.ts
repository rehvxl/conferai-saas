import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { sql } from "./e2e-apoio";
import { PORTA_DA_WEB_SEM_API } from "./e2e-portas";
import { NCM_QUE_ENTRA, NCM_QUE_SAI, NCM_REVISADO, TEXTO_REVISADO } from "./e2e-preparar";

// Telas de tabelas (T1 a T5) contra a API real, com Postgres de teste, a carga inicial da Versão oficial e
// uma segunda Versão plantada por cima (`e2e-preparar.ts`). Os dados são os da Receita: confira pelo que é
// estável (NCM de leite UHT, cClassTrib 200003), não por contagens. A Versão 01 é a vigente.
const abrir = async (page: Page, url: string, base?: string) => {
  await page.goto(base ? `${base}${url}` : url, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // O React marca os nós que hidratou: antes disso a busca na URL e os cliques não têm manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};

const semViolacoes = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    r.violations.map((v) => ({ regra: v.id, nos: v.nodes.map((n) => n.target.join(" ")) })),
  ).toEqual([]);
};

test.describe("T1 índice das tabelas", () => {
  test("mostra a Versão vigente e o total real de cada tabela", async ({ page }) => {
    await abrir(page, "/tabelas");
    await expect(page.getByRole("heading", { name: "Tabelas oficiais" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      /Versão 01, \d{2}\/\d{2}\/\d{4}/,
    );
    const ncm = page.getByRole("row", { name: /NCM/ });
    await expect(ncm).toContainText(/\d\.\d{3}/); // total real, com ponto de milhar
    await expect(page.getByRole("row", { name: /Alíquotas/ })).toContainText("Dados ilustrativos");
  });
});

test.describe("T2 busca numa tabela", () => {
  test("a busca vive na URL, mantém o foco e filtra pela descrição", async ({ page }) => {
    await abrir(page, "/tabelas/ncm");
    const busca = page.getByLabel(/Buscar/);
    await busca.fill("leite uht");
    await expect(page).toHaveURL(/[?&]q=leite(\+|%20)uht/);
    await expect(page.getByRole("link", { name: "0401.10.10" })).toBeVisible();
    await expect(page.getByText("Leite UHT (Ultra High Temperature)").first()).toBeVisible();
    await expect(busca).toBeFocused();
  });

  test("busca por código aceita pontos", async ({ page }) => {
    await abrir(page, "/tabelas/ncm?q=0401.10");
    await expect(page.getByRole("link", { name: "0401.10.10" })).toBeVisible();
    await expect(page.getByRole("link", { name: "0401.10.90" })).toBeVisible();
  });

  test("sem resultado diz que não achou e oferece limpar a busca", async ({ page }) => {
    await abrir(page, "/tabelas/ncm?q=zzzzqqqq");
    await expect(page.getByText("Nenhum código encontrado").first()).toBeVisible();
    await page.getByRole("button", { name: "Limpar a busca" }).click();
    await expect(page).not.toHaveURL(/q=/);
    await expect(page.getByRole("link", { name: /^\d{4}\.\d{2}\.\d{2}$/ }).first()).toBeVisible();
  });

  test("a página vem da URL", async ({ page }) => {
    await abrir(page, "/tabelas/nbs?pagina=2");
    await expect(page.getByRole("navigation", { name: "Paginação" })).toContainText(/Página 2 de/);
  });

  test("data fora do intervalo avisa; data com Versão resolve para ela na URL", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/ncm?em=2020-01-01");
    await expect(page.getByText("Não há Versão das tabelas em 01/01/2020").first()).toBeVisible();
    await page.goto("/tabelas/ncm?em=2099-01-01");
    await expect(page).toHaveURL(/[?&]versao=[0-9a-f-]{36}/);
    await expect(page).not.toHaveURL(/em=/);
  });

  test("CST lista os códigos sem link: não tem detalhe", async ({ page }) => {
    await abrir(page, "/tabelas/cst");
    await expect(page.getByRole("row", { name: /Tributação integral/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "000", exact: true })).toHaveCount(0);
  });
});

test.describe("T3 detalhe com fundamentação legal", () => {
  test("NCM traz as classificações vinculadas, cada uma com a sua fundamentação", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/ncm");
    await page.getByLabel(/Buscar/).fill("04011010");
    await page.getByRole("link", { name: "0401.10.10" }).click();
    await expect(page).toHaveURL(/\/tabelas\/ncm\/04011010\?versao=[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NCM 0401.10.10");
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      "Versão 01",
    );
    const vinculos = page.getByRole("region", { name: "cClassTrib vinculados" });
    await expect(vinculos).toContainText("Art. 125");
    await expect(vinculos.getByRole("link", { name: "200003" }).first()).toBeVisible();
  });

  test("cClassTrib traz fundamentação legal, CST e alíquotas", async ({ page }) => {
    await abrir(page, "/tabelas/cclasstrib/200003");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("cClassTrib 200003");
    const bloco = page.getByRole("group", { name: "Rastreabilidade do resultado" });
    await expect(bloco).toContainText("Fundamentação legal");
    // Sem data, vale a linha vigente hoje (art. 125); o art. 409, § 2º, só vigora a partir de 2027.
    await expect(bloco).toContainText("Art. 125");
    await expect(page.getByRole("region", { name: "Regras associadas" })).toContainText("CST");
    await expect(page.getByRole("link", { name: /Voltar para a tabela cClassTrib/ })).toBeVisible();
  });

  test("código que não existe na Versão cai em não encontrado", async ({ page }) => {
    await page.goto("/tabelas/ncm/99999999");
    await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  });

  test("CST não tem detalhe", async ({ page }) => {
    await page.goto("/tabelas/cst/000");
    await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  });
});

test.describe("T4 Versões das tabelas", () => {
  test("lista as Versões guardadas com a data, o código da Receita e a situação", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/versoes");
    const vigente = page.getByRole("row", { name: /Versão 01/ });
    await expect(vigente).toContainText("Vigente");
    await expect(vigente).toContainText(/\d{2}\/\d{2}\/\d{4}/);
    const anterior = page.getByRole("row", { name: /Versão 00/ });
    await expect(anterior).toContainText("Anterior");
    await expect(anterior).toContainText(/V\d{4}/);
    await expect(anterior.getByRole("link", { name: "Comparar com a anterior" })).toHaveCount(0);
    await anterior.getByRole("link", { name: /Consultar as tabelas/ }).click();
    await expect(page).toHaveURL(/\/tabelas\?versao=[0-9a-f-]{36}/);
  });

  test("cada Versão leva à comparação com a anterior", async ({ page }) => {
    await abrir(page, "/tabelas/versoes");
    await page
      .getByRole("row", { name: /Versão 01/ })
      .getByRole("link", { name: "Comparar com a anterior" })
      .click();
    await expect(page).toHaveURL(
      /\/tabelas\/versoes\/comparar\?de=[0-9a-f-]{36}&para=[0-9a-f-]{36}/,
    );
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Comparar Versões");
  });
});

const idDaVersao = (sequencia: number) =>
  sql(`select id from tabelas.versao where sequencia = ${sequencia}`);
const dataDaVersao = (sequencia: number) =>
  sql(`select data_publicacao from tabelas.versao where sequencia = ${sequencia}`);
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

test.describe("T5 comparar duas Versões", () => {
  test("por padrão compara a anterior com a vigente e agrupa por tabela", async ({ page }) => {
    await abrir(page, "/tabelas/versoes/comparar");
    await expect(
      page.getByText(/1 acrescentados, 1 removidos e 1 alterados entre/).first(),
    ).toBeVisible();
    const ncm = page.getByRole("region", { name: "Mudanças em NCM" });
    await expect(ncm.getByRole("row", { name: /9999\.99\.98/ })).toContainText("Acrescentado");
    await expect(ncm.getByRole("row", { name: /9999\.99\.97/ })).toContainText("Removido");
    const revisado = ncm.getByRole("row", { name: /0401\.10\.10/ });
    await expect(revisado).toContainText("Alterado");
    await expect(revisado).toContainText(TEXTO_REVISADO);
    await expect(page.getByRole("region", { name: "Mudanças em CST" })).toHaveCount(0);
  });

  test("o código acrescentado leva ao detalhe na Versão nova; o removido não tem link", async ({
    page,
  }) => {
    await abrir(page, "/tabelas/versoes/comparar");
    const ncm = page.getByRole("region", { name: "Mudanças em NCM" });
    await expect(ncm.getByRole("link", { name: "9999.99.97" })).toHaveCount(0);
    await ncm.getByRole("link", { name: "9999.99.98" }).click();
    await expect(page).toHaveURL(new RegExp(`/tabelas/ncm/${NCM_QUE_ENTRA}\\?versao=`));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NCM 9999.99.98");
  });

  test("a direção importa: de 01 para 00 o que entrou vira removido", async ({ page }) => {
    await abrir(page, `/tabelas/versoes/comparar?de=${idDaVersao(1)}&para=${idDaVersao(0)}`);
    const ncm = page.getByRole("region", { name: "Mudanças em NCM" });
    await expect(ncm.getByRole("row", { name: /9999\.99\.98/ })).toContainText("Removido");
    await expect(ncm.getByRole("row", { name: /9999\.99\.97/ })).toContainText("Acrescentado");
  });

  test("a mesma Versão dos dois lados pede duas diferentes", async ({ page }) => {
    await abrir(page, `/tabelas/versoes/comparar?de=${idDaVersao(0)}&para=${idDaVersao(0)}`);
    await expect(page.getByText("Escolha duas Versões diferentes").first()).toBeVisible();
  });

  test("Versão da URL que não existe vale o padrão", async ({ page }) => {
    await abrir(page, "/tabelas/versoes/comparar?de=T-0042&para=outra");
    await expect(
      page.getByText(/1 acrescentados, 1 removidos e 1 alterados entre/).first(),
    ).toBeVisible();
  });
});

test.describe("T3 consulta por data e histórico do código", () => {
  test("o código como era numa data: a Versão vigente nela e o texto de então", async ({
    page,
  }) => {
    const dia = dataDaVersao(0);
    await abrir(page, `/tabelas/ncm/${NCM_REVISADO}?em=${dia}`);
    await expect(page.getByText(`Consultado como era em ${dataBr(dia)}`).first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      "Versão 00",
    );
    const texto = "Leite UHT (Ultra High Temperature)";
    await expect(page.locator("h1 + p").first()).toHaveText(texto);
    await abrir(page, `/tabelas/ncm/${NCM_REVISADO}?em=${dataDaVersao(1)}`);
    await expect(page.getByRole("group", { name: "Rastreabilidade do resultado" })).toContainText(
      "Versão 01",
    );
    await expect(page.locator("h1 + p").first()).toHaveText(`${texto} ${TEXTO_REVISADO}`);
  });

  test("a data se escolhe no próprio detalhe", async ({ page }) => {
    const dia = dataDaVersao(0);
    await abrir(page, `/tabelas/ncm/${NCM_REVISADO}`);
    await page.getByRole("textbox", { name: "Consultar como era em" }).fill(dia);
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`em=${dia}`));
    await expect(page.getByText(`Consultado como era em ${dataBr(dia)}`).first()).toBeVisible();
  });

  test("data antes da primeira Versão diz o intervalo e deixa tentar outra", async ({ page }) => {
    await abrir(page, `/tabelas/ncm/${NCM_REVISADO}?em=2020-01-01`);
    await expect(page.getByText("Não há Versão das tabelas em 01/01/2020").first()).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Consultar como era em" })).toBeVisible();
  });

  test("lista a Versão em que o código muda, com o antes e o depois", async ({ page }) => {
    await abrir(page, `/tabelas/ncm/${NCM_REVISADO}`);
    const historico = page.getByRole("region", { name: "Versões em que este código muda" });
    await expect(historico).toContainText("Versão 01");
    await expect(historico).toContainText("Alterado");
    await expect(historico).toContainText(TEXTO_REVISADO);
    await historico.getByRole("link", { name: "Versão 01" }).click();
    await expect(page).toHaveURL(
      /\/tabelas\/versoes\/comparar\?de=[0-9a-f-]{36}&para=[0-9a-f-]{36}/,
    );
  });

  test("código acrescentado numa Versão aparece como acrescentado", async ({ page }) => {
    await abrir(page, `/tabelas/ncm/${NCM_QUE_ENTRA}`);
    await expect(
      page.getByRole("region", { name: "Versões em que este código muda" }),
    ).toContainText("Acrescentado");
  });

  test("código que nunca mudou diz isso", async ({ page }) => {
    await abrir(page, "/tabelas/cclasstrib/200003");
    await expect(
      page.getByRole("region", { name: "Versões em que este código muda" }),
    ).toContainText("não mudou em nenhuma das Versões guardadas");
  });

  test("código que saiu: só a Versão que o tinha o mostra", async ({ page }) => {
    await page.goto(`/tabelas/ncm/${NCM_QUE_SAI}`);
    await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
    await abrir(page, `/tabelas/ncm/${NCM_QUE_SAI}?versao=${idDaVersao(0)}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NCM 9999.99.97");
    await expect(
      page.getByRole("region", { name: "Versões em que este código muda" }),
    ).toContainText("Removido");
  });
});

// Mexe no estado compartilhado da sincronização: serial, e o que muda volta ao que era. Nenhum outro teste
// afirma a ausência do aviso, então ver o aviso por acaso não os afeta.
test.describe
  .serial("aviso de tabelas possivelmente desatualizadas", () => {
    const AVISO = "As tabelas podem estar desatualizadas";
    const estado = (sucessoHa: string) =>
      sql(`
      insert into tabelas.sincronizacao_estado (id, ultima_sucesso_em, ultima_tentativa_em)
      values (1, now() - interval '${sucessoHa}', now() - interval '${sucessoHa}')
      on conflict (id) do update set ultima_sucesso_em = excluded.ultima_sucesso_em,
        ultima_tentativa_em = excluded.ultima_tentativa_em, ultimo_erro = null`);
    test.afterAll(() => estado("0 seconds"));

    test("sincronização em dia: sem aviso", async ({ page }) => {
      estado("2 hours");
      for (const rota of [
        "/tabelas",
        "/tabelas/ncm",
        "/tabelas/versoes",
        "/tabelas/versoes/comparar",
      ]) {
        await abrir(page, rota);
        await expect(page.getByText(AVISO)).toHaveCount(0);
      }
    });

    test("mais de 48 horas sem sincronizar: a faixa diz desde quando e com que Versão", async ({
      page,
    }) => {
      estado("72 hours");
      const desde = sql(
        "select to_char((now() - interval '72 hours') at time zone 'America/Sao_Paulo', 'DD/MM/YYYY')",
      );
      for (const rota of [
        "/tabelas",
        "/tabelas/ncm",
        `/tabelas/ncm/${NCM_REVISADO}`,
        "/tabelas/versoes",
        "/tabelas/versoes/comparar",
      ]) {
        await abrir(page, rota);
        const faixa = page.getByRole("status").filter({ hasText: AVISO });
        await expect(faixa).toContainText(`A última sincronização bem-sucedida foi em ${desde}`);
        await expect(faixa).toContainText("Versão 01");
      }
      await semViolacoes(page);
    });

    test("a faixa não bloqueia: os códigos continuam consultáveis", async ({ page }) => {
      estado("72 hours");
      await abrir(page, "/tabelas/ncm?q=leite");
      await expect(page.getByText(AVISO).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "0401.10.10" })).toBeVisible();
    });
  });

test.describe("erro de verdade: a API não responde", () => {
  const base = `http://localhost:${PORTA_DA_WEB_SEM_API}`;
  for (const [rota, titulo] of [
    ["/tabelas", "Não foi possível carregar as tabelas"],
    ["/tabelas/ncm", "Não foi possível carregar os códigos"],
    ["/tabelas/ncm/04011010", "Não foi possível carregar o código"],
    ["/tabelas/versoes", "Não foi possível carregar as Versões"],
    ["/tabelas/versoes/comparar", "Não foi possível comparar as Versões"],
  ] as const) {
    test(`${rota} diz o que houve e oferece tentar de novo`, async ({ page }) => {
      await abrir(page, rota, base);
      await expect(page.getByText(titulo)).toBeVisible();
      await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
      await semViolacoes(page);
    });
  }
});

// axe nas telas com dados reais (texto longo, tabelas largas), nos dois temas e no celular.
for (const [tema, colorScheme] of [
  ["claro", "light"],
  ["escuro", "dark"],
] as const) {
  test.describe(`axe, ${tema}`, () => {
    test.use({ colorScheme });
    for (const rota of [
      "/tabelas",
      "/tabelas/ncm?q=leite",
      "/tabelas/ncm?q=zzzzqqqq",
      "/tabelas/ncm/04011010",
      "/tabelas/cclasstrib/200003",
      "/tabelas/versoes",
      "/tabelas/versoes/comparar",
      `/tabelas/ncm/${NCM_REVISADO}?em=${dataDaVersao(0)}`,
    ]) {
      test(rota, async ({ page }) => {
        await abrir(page, rota);
        await semViolacoes(page);
      });
    }
    test("celular: /tabelas/ncm/04011010", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await abrir(page, "/tabelas/ncm/04011010");
      await semViolacoes(page);
    });
  });
}
