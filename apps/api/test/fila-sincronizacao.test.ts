import { Writable } from "node:stream";
import type { extrairTabelas } from "@conferai/motor/oraculo/extracao";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processarProximoJob } from "../src/fila/executar.ts";
import { enfileirar, haJobPendente, reservarProximo } from "../src/fila/fila.ts";
import { criarLogger } from "../src/logs.ts";
import type { Portas } from "../src/portas.ts";
import { gravarVersaoDeConsulta } from "../src/tabelas/carregar-inicial.ts";
import type { PortaReceita, VersaoReceita } from "../src/tabelas/porta-receita.ts";
import { criarEmailFake } from "./harness/email-fake.ts";
import { criarHarness } from "./harness/harness.ts";

const consultaMinima = {
  ncms: [
    {
      codigo: "01012100",
      descricao: "Reprodutores",
      inicioVigencia: "2026-01-01",
      fimVigencia: null,
    },
  ],
  nbs: [],
  situacoesTributarias: [
    { codigo: "000", descricao: "Integral", inicioVigencia: "2026-01-01", fimVigencia: null },
  ],
  classificacoesTributarias: [
    {
      codigo: "000001",
      descricao: "Integral",
      situacaoCodigo: "000",
      tipoAliquota: "Padrão",
      fundamentacaoLegal: "LC 214/2025",
      inicioVigencia: "2026-01-01",
      fimVigencia: null,
    },
  ],
  vinculosNcmClassificacao: [{ ncm: "01012100", classificacaoCodigo: "000001" }],
  vinculosNbsClassificacao: [],
};

const retratoMotorMinimo = {
  versaoBanco: "V0000",
  tributos: [],
  situacoes: [],
  tributosSituacoes: [],
  classificacoes: [],
  aliquotasAdValorem: [],
  aliquotasAdRem: [],
  aliquotasSetoriais: [],
  aliquotasReferencia: [],
  anexosNcm: [],
  anexosNbs: [],
  anexosNbsLc116: [],
  anexosClassificacao: [],
  linksAnexoClassificacao: [],
  indicadoresOperacao: [],
} as unknown as ReturnType<typeof extrairTabelas>;

const criarFakeReceita = (opcoes: {
  versao: VersaoReceita;
  obterDados?: PortaReceita["obterDadosNovaVersao"];
  obterVersao?: () => Promise<VersaoReceita>;
}): PortaReceita => ({
  obterVersao: opcoes.obterVersao ?? (async () => opcoes.versao),
  obterDadosNovaVersao:
    opcoes.obterDados ??
    (async (versao) => ({
      versao,
      consulta: consultaMinima,
      retratoMotor: retratoMotorMinimo,
      origem: { tagOrigem: "1.7.2", commitOrigem: "teste" },
    })),
});

describe("fila de jobs e sincronização das tabelas", () => {
  const h = {} as Awaited<ReturnType<typeof criarHarness>>;
  const linhasDeLog: string[] = [];
  let log: ReturnType<typeof criarLogger>;

  beforeAll(async () => {
    Object.assign(h, await criarHarness());
    const destino = new Writable({
      write(chunk, _enc, cb) {
        linhasDeLog.push(String(chunk));
        cb();
      },
    });
    log = criarLogger("info", destino, "worker");

    await gravarVersaoDeConsulta(h.sql, consultaMinima, retratoMotorMinimo, {
      codigoReceita: "V0073",
      dataPublicacao: "2026-11-09",
      tagOrigem: "1.7.2",
      commitOrigem: "abc",
      chaveOrigem: "rtc:1.7.2:abc:V0073",
    });
  });

  afterAll(() => h.encerrar());

  it("reserva jobs com SKIP LOCKED", async () => {
    const id = await enfileirar(h.sql, { tipo: "job_teste", payload: { teste: true } });
    expect(id).toBeTruthy();
    expect(await haJobPendente(h.sql, "job_teste")).toBe(true);
    const reservado = await reservarProximo(h.sql, "teste-worker");
    expect(reservado?.id).toBe(id);
  });

  it("não recria versão quando o código da Receita não mudou", async () => {
    const email = criarEmailFake();
    const portas: Portas = {
      email: email.porta,
      receita: criarFakeReceita({
        versao: {
          versaoApp: "1.7.2-abc",
          versaoDb: "V0073",
          dataVersaoDb: "2026-11-09",
        },
      }),
    };
    await enfileirar(h.sql, { tipo: "sincronizar_tabelas" });
    await processarProximoJob(h.sql, log, portas, "teste-worker");
    const versoes = await h.sql<{ n: number }[]>`select count(*)::int as n from tabelas.versao`;
    expect(versoes[0]?.n).toBe(1);
    const [estado] = await h.sql<{ codigo_receita_consultado: string | null }[]>`
      select codigo_receita_consultado from tabelas.sincronizacao_estado where id = 1
    `;
    expect(estado?.codigo_receita_consultado).toBe("V0073");
  });

  it("cria nova versão, persiste diff e registra alerta quando a Receita mudou", async () => {
    const consultaNova = {
      ...consultaMinima,
      ncms: [
        ...consultaMinima.ncms,
        {
          codigo: "01012900",
          descricao: "Outros",
          inicioVigencia: "2026-01-01",
          fimVigencia: null,
        },
      ],
    };
    const email = criarEmailFake();
    const portas: Portas = {
      email: email.porta,
      receita: criarFakeReceita({
        versao: {
          versaoApp: "1.7.3-def",
          versaoDb: "V0074",
          dataVersaoDb: "2026-12-01",
        },
        obterDados: async () => ({
          versao: {
            versaoApp: "1.7.3-def",
            versaoDb: "V0074",
            dataVersaoDb: "2026-12-01",
          },
          consulta: consultaNova,
          retratoMotor: retratoMotorMinimo,
          origem: { tagOrigem: "1.7.3", commitOrigem: "def" },
        }),
      }),
    };

    await enfileirar(h.sql, { tipo: "sincronizar_tabelas" });
    await processarProximoJob(h.sql, log, portas, "teste-worker");

    const versoes = await h.sql<{ codigo_receita: string; vigente: boolean }[]>`
      select codigo_receita, vigente from tabelas.versao order by sequencia
    `;
    expect(versoes.map((v) => v.codigo_receita)).toEqual(["V0073", "V0074"]);
    expect(versoes.at(-1)?.vigente).toBe(true);

    const [diff] = await h.sql<{ n: number }[]>`
      select count(*)::int as n from tabelas.diff_versao
    `;
    expect(diff?.n).toBe(1);
    const [guardado] = await h.sql<{ resumo: { totais: unknown } }[]>`
      select resumo from tabelas.diff_versao
    `;
    expect(guardado?.resumo.totais).toEqual({ acrescentados: 1, removidos: 0, alterados: 0 });

    const [alerta] = await h.sql<{ tipo: string }[]>`
      select tipo from tabelas.alerta_operacional where tipo = 'nova_versao_tabelas' limit 1
    `;
    expect(alerta?.tipo).toBe("nova_versao_tabelas");
  });

  it("registra alerta em formato inesperado da Receita", async () => {
    while (await processarProximoJob(h.sql, log, {} as Portas, "teste-worker")) {
      // Esvazia jobs enfileirados pela sincronização (ex.: avisos de nova Versão).
    }
    const email = criarEmailFake();
    const portas: Portas = {
      email: email.porta,
      receita: criarFakeReceita({
        versao: {
          versaoApp: "1.7.2-abc",
          versaoDb: "V0073",
          dataVersaoDb: "2026-11-09",
        },
        obterVersao: async () => ({
          versaoApp: "",
          versaoDb: "",
          dataVersaoDb: "data-invalida",
        }),
      }),
    };
    await enfileirar(h.sql, { tipo: "sincronizar_tabelas" });
    await processarProximoJob(h.sql, log, portas, "teste-worker");
    const [alerta] = await h.sql<{ tipo: string }[]>`
      select tipo from tabelas.alerta_operacional where tipo = 'formato_inesperado_receita' order by criado_em desc limit 1
    `;
    expect(alerta?.tipo).toBe("formato_inesperado_receita");
  });
});
