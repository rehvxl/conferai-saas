import { type ChildProcess, execFileSync, spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { EnteGovernamental } from "../src/index.ts";
import { type Caso, type Esperado, RECUSA_NAO_IMPLEMENTADO } from "./comparar.ts";

/** Código de `TipoEnteGovernamental` no JAR (1 = União ... 6 = Comitê Gestor do IBS). */
const CODIGO_ENTE: Record<EnteGovernamental, number> = {
  UNIAO: 1,
  ESTADO: 2,
  DISTRITO_FEDERAL: 3,
  MUNICIPIO: 4,
  CONSORCIO_PUBLICO: 5,
  COMITE_GESTOR_IBS: 6,
};

const RAIZ = resolve(import.meta.dirname, "..");
const RTC = resolve(RAIZ, ".oraculo/rtc");
const PORTA = Number(process.env.ORACULO_PORTA ?? 18080);
const URL_CALCULO = `http://localhost:${PORTA}/api/calculadora/regime-geral`;

const versaoJava =
  readFileSync(resolve(RAIZ, "oraculo/versao.env"), "utf8").match(/^RTC_JAVA=(\d+)/m)?.[1] ?? "25";
const OPCOES_JVM = ["-Xmx512m", "-XX:+UseSerialGC", "-Dspring.profiles.active=offline"];

function javaLocalServe(): boolean {
  // `java -version` escreve em stderr.
  const r = spawnSync("java", ["-version"], { encoding: "utf8" });
  return Number(r.stderr?.match(/version "(\d+)/)?.[1] ?? 0) >= Number(versaoJava);
}

/** Sobe o JAR oficial (Java local da versão exigida ou container) e devolve como pará-lo. */
export async function iniciarJar(): Promise<() => void> {
  let proc: ChildProcess;
  let parar = (): void => {
    proc.kill();
  };
  if (javaLocalServe()) {
    proc = spawn(
      "java",
      [...OPCOES_JVM, `-Dserver.port=${PORTA}`, "-jar", "target/api-regime-geral.jar"],
      {
        cwd: RTC, // o caminho do banco SQLite é relativo à raiz do repositório oficial
        stdio: ["ignore", "ignore", "inherit"],
      },
    );
  } else {
    const nome = `conferai-oraculo-${process.pid}`;
    proc = spawn(
      "docker",
      [
        "run",
        "--rm",
        "--name",
        nome,
        "-p",
        `${PORTA}:8080`,
        "-v",
        `${RTC}:/rtc`,
        "-w",
        "/rtc",
        `eclipse-temurin:${versaoJava}-jre`,
        "java",
        ...OPCOES_JVM,
        "-jar",
        "target/api-regime-geral.jar",
      ],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    parar = () => {
      execFileSync("docker", ["rm", "-f", nome], { stdio: "ignore" });
    };
  }
  const falhou = new Promise<never>((_, rej) =>
    proc.once("exit", (c) => rej(new Error(`JAR encerrou com código ${c}`))),
  );
  const pronto = (async () => {
    for (let i = 0; i < 240; i++) {
      try {
        await fetch(URL_CALCULO, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    throw new Error("JAR não respondeu em 120 s");
  })();
  try {
    await Promise.race([pronto, falhou]);
  } catch (e) {
    parar();
    throw e;
  }
  return parar;
}

const corpo = (c: Caso, n: number): string => {
  const e = c.entrada;
  const isNom = e.aliquotasNominais?.impostoSeletivo;
  const taxasIs = [
    isNom?.adValorem !== undefined ? `"adValorem":${isNom.adValorem}` : "",
    isNom?.adRem !== undefined ? `"adRem":${isNom.adRem}` : "",
  ].filter(Boolean);
  const nominais = e.aliquotasNominais
    ? `,"aliquotasNominais":{"cbs":${e.aliquotasNominais.cbs},"ibsEstadual":${e.aliquotasNominais.ibsEstadual},"ibsMunicipal":${e.aliquotasNominais.ibsMunicipal}${taxasIs.length ? `,"impostoSeletivo":{${taxasIs.join(",")}}` : ""}}`
    : "";
  const is = e.impostoSeletivo;
  const grupoIs = is
    ? `,"impostoSeletivo":{"cst":"${is.cst}","cClassTrib":"${is.cClassTrib}","baseCalculo":${is.baseCalculo}${is.quantidade !== undefined ? `,"quantidade":${is.quantidade}` : ""}${is.unidade ? `,"unidade":"${is.unidade}"` : ""}${is.impostoInformado !== undefined ? `,"impostoInformado":${is.impostoInformado}` : ""}}`
    : "";
  // Números como texto cru: JSON.stringify perderia a escala (100.00 → 100) e passaria por double.
  return `{"id":"${n.toString(16).padStart(32, "0")}","versao":"1.0.0","dhFatoGerador":"${e.data}T12:00:00-03:00","municipio":4314902,"uf":"RS",${e.enteGovernamental ? `"gCompraGov":{"tpEnteGov":${CODIGO_ENTE[e.enteGovernamental]}},` : ""}"itens":[{"numero":1,${e.ncm ? `"ncm":"${e.ncm}",` : ""}${e.nbs ? `"nbs":"${e.nbs}",` : ""}"cst":"${e.cst}","cClassTrib":"${e.cClassTrib}","baseCalculo":${e.baseCalculo},"quantidade":${e.quantidade ?? 1},"unidade":"UN"${nominais}${e.tributacaoRegular ? `,"tributacaoRegular":{"cst":"${e.tributacaoRegular.cst}","cClassTrib":"${e.tributacaoRegular.cClassTrib}"}` : ""}${grupoIs}}]}`;
};

interface Dif {
  pDif: string;
  vDif: string;
}
interface Red {
  pRedAliq: string;
  pAliqEfet: string;
}
interface Grupo {
  vBC: string;
  vIBS: string;
  gCBS: { pCBS: string; gRed?: Red; gDif?: Dif; vCBS: string };
  gIBSUF: { pIBSUF: string; gRed?: Red; gDif?: Dif; vIBSUF: string };
  gIBSMun: { pIBSMun: string; gRed?: Red; gDif?: Dif; vIBSMun: string };
  gTribRegular?: {
    CSTReg: string;
    cClassTribReg: string;
    pAliqEfetRegCBS: string;
    vTribRegCBS: string;
    pAliqEfetRegIBSUF: string;
    vTribRegIBSUF: string;
    pAliqEfetRegIBSMun: string;
    vTribRegIBSMun: string;
  };
  gTribCompraGov?: {
    pAliqCBS: string;
    vTribCBS: string;
    pAliqIBSUF: string;
    vTribIBSUF: string;
    pAliqIBSMun: string;
    vTribIBSMun: string;
  };
}

/** Pergunta ao JAR. Uma resposta de erro é bug do gerador (caso inválido) e falha mostrando o caso. */
export async function consultarJar(
  c: Caso,
  n: number,
): Promise<Esperado | null | typeof RECUSA_NAO_IMPLEMENTADO> {
  const r = await fetch(URL_CALCULO, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: corpo(c, n),
  });
  const texto = await r.text();
  // Ajuste e monofasia: o JAR 1.7.2 recusa com esta mensagem; o motor tem de recusar igual.
  if (r.status === 422 && texto.includes("ainda não possui tratamento tributário implementado"))
    return RECUSA_NAO_IMPLEMENTADO;
  if (!r.ok)
    throw new Error(
      `JAR recusou o caso ${c.id} (HTTP ${r.status}): ${texto.slice(0, 400)}\nentrada: ${JSON.stringify(c.entrada)}`,
    );
  const trib = (
    JSON.parse(texto) as {
      objetos: { tribCalc: { IS?: IsJson; IBSCBS: { gIBSCBS?: Grupo } } }[];
    }
  ).objetos[0]?.tribCalc;
  const g = trib?.IBSCBS.gIBSCBS;
  if (!g) return null;
  const is = trib?.IS;
  const cg = g.gTribCompraGov;
  const tr = g.gTribRegular;
  return {
    vBC: g.vBC,
    vIBS: g.vIBS,
    cbs: {
      aliquota: g.gCBS.pCBS,
      pRedAliq: g.gCBS.gRed?.pRedAliq ?? null,
      pAliqEfet: g.gCBS.gRed?.pAliqEfet ?? null,
      dif: g.gCBS.gDif ? { pDif: g.gCBS.gDif.pDif, vDif: g.gCBS.gDif.vDif } : null,
      valor: g.gCBS.vCBS,
    },
    ibsEstadual: {
      aliquota: g.gIBSUF.pIBSUF,
      pRedAliq: g.gIBSUF.gRed?.pRedAliq ?? null,
      pAliqEfet: g.gIBSUF.gRed?.pAliqEfet ?? null,
      dif: g.gIBSUF.gDif ? { pDif: g.gIBSUF.gDif.pDif, vDif: g.gIBSUF.gDif.vDif } : null,
      valor: g.gIBSUF.vIBSUF,
    },
    ibsMunicipal: {
      aliquota: g.gIBSMun.pIBSMun,
      pRedAliq: g.gIBSMun.gRed?.pRedAliq ?? null,
      pAliqEfet: g.gIBSMun.gRed?.pAliqEfet ?? null,
      dif: g.gIBSMun.gDif ? { pDif: g.gIBSMun.gDif.pDif, vDif: g.gIBSMun.gDif.vDif } : null,
      valor: g.gIBSMun.vIBSMun,
    },
    compraGov: cg
      ? {
          cbs: { aliquota: cg.pAliqCBS, valor: cg.vTribCBS },
          ibsEstadual: { aliquota: cg.pAliqIBSUF, valor: cg.vTribIBSUF },
          ibsMunicipal: { aliquota: cg.pAliqIBSMun, valor: cg.vTribIBSMun },
        }
      : null,
    tribRegular: tr
      ? {
          cst: tr.CSTReg,
          cClassTrib: tr.cClassTribReg,
          cbs: { pAliqEfet: tr.pAliqEfetRegCBS, valor: tr.vTribRegCBS },
          ibsEstadual: { pAliqEfet: tr.pAliqEfetRegIBSUF, valor: tr.vTribRegIBSUF },
          ibsMunicipal: { pAliqEfet: tr.pAliqEfetRegIBSMun, valor: tr.vTribRegIBSMun },
        }
      : null,
    impostoSeletivo: is
      ? {
          cst: is.CSTIS,
          cClassTrib: is.cClassTribIS,
          vBC: is.vBCIS,
          pIS: is.pIS ?? null,
          pISEspec: is.pISEspec ?? null,
          adRem: is.adRemIS ?? null,
          uTrib: is.uTrib ?? null,
          qTrib: is.qTrib ?? null,
          vIS: is.vIS ?? null,
        }
      : null,
  };
}

interface IsJson {
  CSTIS: string;
  cClassTribIS: string;
  vBCIS: string;
  pIS?: string;
  pISEspec?: string;
  adRemIS?: string;
  uTrib?: string;
  qTrib?: string;
  vIS?: string;
}
