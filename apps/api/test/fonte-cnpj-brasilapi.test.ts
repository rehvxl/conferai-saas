import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Writable } from "node:stream";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarFonteCnpjBrasilApi } from "../src/empresas-atendidas/index.ts";
import { criarLogger } from "../src/logs.ts";

const CNPJ = "11222333000181";
const resposta = (extra: Record<string, unknown> = {}) => ({
  razao_social: "COMERCIO DE EMBALAGENS LTDA",
  nome_fantasia: null,
  cnae_fiscal: 1721400,
  municipio: "CAMPINAS",
  uf: "SP",
  descricao_situacao_cadastral: "ATIVA",
  opcao_pelo_simples: false,
  ...extra,
});

// BrasilAPI simulada por um servidor local: o teste escolhe status e corpo de cada CNPJ.
let servidor: Server;
let url: string;
let proxima: { status: number; corpo: unknown } = { status: 200, corpo: resposta() };
const linhasDeLog: string[] = [];
const log = criarLogger(
  "info",
  new Writable({
    write(chunk, _enc, cb) {
      linhasDeLog.push(String(chunk));
      cb();
    },
  }),
);

beforeAll(async () => {
  servidor = createServer((req, res) => {
    expect(req.url).toBe(`/api/cnpj/v1/${CNPJ}`);
    res.writeHead(proxima.status, { "content-type": "application/json" });
    res.end(JSON.stringify(proxima.corpo));
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((ok) => servidor.close(ok)));

const consultar = (u = url) => criarFonteCnpjBrasilApi({ url: u, log }).consultar(CNPJ);

describe("fonte de CNPJ na BrasilAPI", () => {
  it("mapeia os dados cadastrais, formata o CNAE e deixa o regime em aberto fora do Simples", async () => {
    proxima = { status: 200, corpo: resposta({ nome_fantasia: "EMBALAGENS" }) };

    expect(await consultar()).toEqual({
      razaoSocial: "COMERCIO DE EMBALAGENS LTDA",
      nomeFantasia: "EMBALAGENS",
      cnae: "1721-4/00",
      municipio: "CAMPINAS",
      uf: "SP",
      regime: null,
      situacaoCadastral: "ativa",
    });
  });

  it("indica o Simples Nacional e a situação cadastral", async () => {
    proxima = {
      status: 200,
      corpo: resposta({ opcao_pelo_simples: true, descricao_situacao_cadastral: "BAIXADA" }),
    };

    expect(await consultar()).toMatchObject({
      regime: "Simples Nacional",
      situacaoCadastral: "baixada",
    });
    proxima = { status: 200, corpo: resposta({ descricao_situacao_cadastral: "INAPTA" }) };
    expect(await consultar()).toMatchObject({ situacaoCadastral: "inapta" });
  });

  it("devolve null quando a fonte não conhece o CNPJ", async () => {
    proxima = { status: 404, corpo: { message: "CNPJ não encontrado" } };

    expect(await consultar()).toBeNull();
  });

  it("lança indisponível em erro do servidor, limite de uso, resposta fora do formato e rede", async () => {
    for (const p of [
      { status: 500, corpo: {} },
      { status: 429, corpo: {} },
      { status: 200, corpo: { razao_social: "só isto" } },
    ]) {
      proxima = p;
      await expect(consultar()).rejects.toMatchObject({ codigo: "fonte_de_cnpj_indisponivel" });
    }
    await expect(consultar("http://127.0.0.1:1")).rejects.toMatchObject({
      codigo: "fonte_de_cnpj_indisponivel",
    });
  });

  it("não deixa o CNPJ nos logs das falhas", () => {
    expect(linhasDeLog.length).toBeGreaterThan(0);
    expect(linhasDeLog.join("")).not.toContain(CNPJ);
  });
});
