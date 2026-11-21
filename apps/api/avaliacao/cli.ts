import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import postgres from "postgres";
import { aplicarMigracoes } from "../src/banco/migrar.ts";
import { carregarConfig } from "../src/config.ts";
import { criarLogger } from "../src/logs.ts";
import type { Dependencias } from "../src/modulo.ts";
import { montarContexto } from "../src/modulo.ts";
import { modulos } from "../src/modulos.ts";
import { estimarCustoUsd } from "../src/sugestao-ia/custo.ts";
import { avaliarCasos } from "./executar.ts";
import { carregarGabaritoCsv } from "./gabarito-csv.ts";
import { gerarGabaritoDasTabelas } from "./gabarito-tabelas.ts";
import { calcularMetricas, tabelaResumoTerminal } from "./metricas.ts";
import { gravarRelatorio, relatorioMarkdown } from "./relatorio.ts";

type ProvedorArg = "simulado" | "anthropic";

const ajuda = () => {
  console.log(`Uso: pnpm --filter @conferai/api avaliar-classificacao [opções]

Opções:
  --gabarito tabelas          Gabarito das tabelas vigentes e corpus LC 214 (padrão)
  --gabarito <arquivo.csv>    Gabarito externo (descrição, NCM/NBS, cClassTrib, CST)
  --provedor simulado|anthropic   Padrão: simulado
  --limite <n>                Máximo de casos a rodar
  --sim                       Confirma execução com provedor anthropic (custo)
  -h, --help                  Esta ajuda`);
};

const parseArgs = (argv: string[]) => {
  let gabarito = "tabelas";
  let provedor: ProvedorArg = "simulado";
  let limite: number | undefined;
  let confirmado = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return { ajuda: true as const };
    if (a === "--gabarito") {
      gabarito = argv[++i] ?? "tabelas";
      continue;
    }
    if (a === "--provedor") {
      const p = argv[++i];
      if (p !== "simulado" && p !== "anthropic") throw new Error(`Provedor inválido: ${p}`);
      provedor = p;
      continue;
    }
    if (a === "--limite") {
      limite = Number(argv[++i]);
      continue;
    }
    if (a === "--sim") {
      confirmado = true;
      continue;
    }
    throw new Error(`Argumento desconhecido: ${a}`);
  }

  return { ajuda: false as const, gabarito, provedor, limite, confirmado };
};

const prepararAmbiente = (provedor: ProvedorArg) => {
  if (provedor === "anthropic") {
    process.env.PROVEDORES_SIMULADOS = "false";
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("ANTHROPIC_API_KEY ausente. Defina no .env ou no ambiente.");
      process.exit(1);
    }
  } else {
    process.env.PROVEDORES_SIMULADOS = "true";
    delete process.env.ANTHROPIC_API_KEY;
  }
};

const main = async () => {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.ajuda) {
    ajuda();
    return;
  }

  prepararAmbiente(parsed.provedor);
  const config = carregarConfig(process.env);
  const log = criarLogger("warn");
  const portas = Object.assign({}, ...modulos.map((m) => m.portas?.(config, { log })));
  const dependenciasDosModulos = Object.assign(
    {},
    ...modulos.map((m) => m.dependencias?.(config, { log, nucleo: config })),
  );
  const sql = postgres(config.DATABASE_URL, { max: 4 });
  await aplicarMigracoes(sql);

  const contexto = montarContexto(
    { sql, log, portas, ...dependenciasDosModulos } as Dependencias,
    modulos,
  );
  const { classificacao, tabelas } = contexto.servicos;

  const casos =
    parsed.gabarito === "tabelas"
      ? await gerarGabaritoDasTabelas(sql, tabelas)
      : (() => {
          const caminho = resolve(parsed.gabarito);
          if (!existsSync(caminho)) throw new Error(`Gabarito não encontrado: ${caminho}`);
          return carregarGabaritoCsv(caminho);
        })();

  const casosIa = casos.filter((c) => c.caminhoEsperado === "ia").length;
  const custoPrevisto = estimarCustoUsd(3000, 280, 1500) * (parsed.limite ?? casosIa);

  if (parsed.provedor === "anthropic") {
    console.log(
      `Estimativa: ~US$ ${custoPrevisto.toFixed(4)} para até ${parsed.limite ?? casos.length} caso(s) (${casosIa} com IA).`,
    );
    if (!parsed.confirmado) {
      console.error("Reexecute com --sim para confirmar o custo antes de chamar a Anthropic.");
      process.exit(2);
    }
  }

  console.log(
    `Gabarito: ${parsed.gabarito} (${casos.length} caso(s), provedor ${parsed.provedor})`,
  );

  const { rotulo } = await tabelas.resolverVersao({});
  const data = new Date().toISOString().slice(0, 10);

  const resultados = await avaliarCasos(classificacao, casos, {
    limite: parsed.limite,
    aoProgresso: (feitos, total) => {
      if (feitos % 50 === 0 || feitos === total)
        process.stderr.write(`\r${feitos}/${total} casos...`);
    },
  });
  process.stderr.write("\n");

  const resumo = calcularMetricas(resultados, {
    provedor: parsed.provedor,
    versaoRotulo: rotulo,
    data,
  });

  for (const linha of tabelaResumoTerminal(resumo)) console.log(linha);

  const raiz = resolve(join(import.meta.dirname, "..", "..", ".."));
  const diretorio = join(raiz, "docs", "avaliacao");
  const nomeArquivo = `${data}-${parsed.provedor}.md`;
  const caminho = gravarRelatorio(diretorio, nomeArquivo, relatorioMarkdown(resumo, resultados));
  console.log(`\nRelatório: ${caminho}`);

  await sql.end();
};

await main();
