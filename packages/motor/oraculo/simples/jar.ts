import { type ChildProcess, execFileSync, spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { CasoSimples, RespostaJar } from "./casos.ts";

const RAIZ = resolve(import.meta.dirname, "../..");
const FONTE = resolve(
  process.env.ORACULO_SIMPLES_SAIDA ?? resolve(RAIZ, ".oraculo/simples"),
  "fonte",
);
const PORTA = Number(process.env.ORACULO_PORTA_SIMPLES ?? 18082);
const BASE = `http://localhost:${PORTA}/api`;

const versaoJava =
  readFileSync(resolve(RAIZ, "oraculo/simples/versao.env"), "utf8").match(
    /^SIMPLES_JAVA=(\d+)/m,
  )?.[1] ?? "25";
const OPCOES_JVM = ["-Xmx512m", "-XX:+UseSerialGC", "-Dspring.profiles.active=offline"];

function javaLocalServe(): boolean {
  // `java -version` escreve em stderr.
  const r = spawnSync("java", ["-version"], { encoding: "utf8" });
  return Number(r.stderr?.match(/version "(\d+)/)?.[1] ?? 0) >= Number(versaoJava);
}

/** Sobe o JAR do Simples (Java local da versão exigida ou container) e devolve como pará-lo. */
export async function iniciarJarSimples(): Promise<() => void> {
  let proc: ChildProcess;
  let parar = (): void => {
    proc.kill();
  };
  if (javaLocalServe()) {
    proc = spawn(
      "java",
      [...OPCOES_JVM, `-Dserver.port=${PORTA}`, "-jar", "target/api-simples-nacional.jar"],
      {
        cwd: FONTE, // o caminho do banco SQLite é relativo à raiz do projeto
        stdio: ["ignore", "ignore", "inherit"],
      },
    );
  } else {
    const nome = `conferai-oraculo-simples-${process.pid}`;
    proc = spawn(
      "docker",
      [
        "run",
        "--rm",
        "--name",
        nome,
        "-p",
        `${PORTA}:8082`,
        "-v",
        `${FONTE}:/simples`,
        "-w",
        "/simples",
        `eclipse-temurin:${versaoJava}-jre`,
        "java",
        ...OPCOES_JVM,
        "-Dserver.port=8082",
        "-jar",
        "target/api-simples-nacional.jar",
      ],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    parar = () => {
      execFileSync("docker", ["rm", "-f", nome], { stdio: "ignore" });
    };
  }
  const falhou = new Promise<never>((_, rej) =>
    proc.once("exit", (c) => rej(new Error(`JAR do Simples encerrou com código ${c}`))),
  );
  const pronto = (async () => {
    for (let i = 0; i < 240; i++) {
      try {
        const r = await fetch(`${BASE}/versao`);
        if (r.ok) return;
      } catch {
        // ainda subindo
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error("JAR do Simples não respondeu em 120 s");
  })();
  try {
    await Promise.race([pronto, falhou]);
  } catch (e) {
    parar();
    throw e;
  }
  return parar;
}

/** Pergunta um caso ao JAR. Qualquer status é resposta: o comparador decide o que é recusa esperada. */
export async function consultarJarSimples(caso: CasoSimples): Promise<RespostaJar> {
  let r: Response;
  if (caso.tipo === "calculo") {
    r = await fetch(`${BASE}/calculadora/observabilidade/simples-nacional/nao-assistido`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(caso.operacao),
    });
  } else {
    const q = new URLSearchParams({ data: caso.data });
    for (const a of caso.anexos ?? []) q.append("anexos", a);
    if (caso.tpDoc !== undefined) q.set("tpDoc", caso.tpDoc);
    if (caso.cClassTrib !== undefined) q.set("cClassTrib", caso.cClassTrib);
    const caminho = caso.codigo === undefined ? "" : `/${encodeURIComponent(caso.codigo)}`;
    r = await fetch(`${BASE}/calculadora/simples-nacional/atividades${caminho}?${q}`);
  }
  const texto = await r.text();
  return { status: r.status, corpo: texto === "" ? null : (JSON.parse(texto) as unknown) };
}
