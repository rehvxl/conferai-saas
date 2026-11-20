import {
  type Aliq,
  type AliquotasItem,
  type AtividadeItem,
  type AvaliacaoIss,
  type Coletor,
  type Contexto,
  type Escolha,
  type Linha,
  type Par,
  ZERO_ALIQ,
} from "./interno.ts";
import type {
  Atividade,
  RegraAliquota,
  TabelasSimples,
  TipoAliquota,
  VocabularioRegime,
} from "./tabelas.ts";

import type { ItemSimples, MotivoResolucao } from "./tipos.ts";
import { informado, inteiro } from "./util.ts";

export function resolverAliquotas(
  item: ItemSimples,
  numero: number | null,
  atividade: AtividadeItem,
  cbsExigida: boolean,
  ibsExigida: boolean,
  ctx: Contexto,
  coletor: Coletor,
): AliquotasItem {
  const linha = ctx.linha;
  if (!linha) throw new Error("Linha de alíquotas ausente em regime que calcula tributos");
  const cAtivSN = atividade.cAtivSN;
  const semPar = (motivo: MotivoResolucao): AliquotasItem => ({
    pIBSSN: null,
    pCBSSN: null,
    naoCalcular: false,
    resolucao: {
      numero,
      cAtivSN,
      anexoAplicado: null,
      tipoAliquota: null,
      regraAliquota: null,
      pIBSSN: null,
      pCBSSN: null,
      motivo,
      avisos: [],
    },
  });
  if (atividade.atividade === null) return semPar("ATIVIDADE_DESCONHECIDA");

  const avisos: string[] = [];
  const fatos = new Map(ctx.fatosDaOperacao);
  if (atividade.admissivel) {
    const iss = avaliarCamposIss(ctx.vocabulario, atividade.atividade, item, coletor);
    avisos.push(...iss.avisos);
    if (iss.tribISSQN !== null) fatos.set("tribISSQN", iss.tribISSQN);
    if (iss.tpRetISSQN !== null) fatos.set("tpRetISSQN", iss.tpRetISSQN);
    if (iss.tpBM !== null) fatos.set("tpBM", iss.tpBM);
  }
  const escolha = escolher(atividade.atividade, atividade.admissivel, linha, fatos, ctx.situacoes);
  if (escolha.motivo === "FATOR_R_AUSENTE") {
    coletor.noPonteiro(
      "FATOR_R_AUSENTE",
      "#/aliquotasEfetivas/fatorR",
      `O fatorR é exigido: a atividade ${cAtivSN} é sujeita ao fator "r" (Anexo III ou V).`,
    );
  }
  if (escolha.parSemRedistribuicaoAusente) {
    avisos.push(
      `Par sem redistribuição do ISS ausente no anexo ${escolha.anexo}; aplicado o par com redistribuição, igual quando o ISS não passa do teto.`,
    );
  }
  const pCbs = escolha.par?.pCBSSN ?? null;
  const pIbs = escolha.par?.pIBSSN ?? null;
  if (escolha.caminhoPar !== null) {
    const exigir = (
      exigida: boolean,
      aliquota: Aliq | null,
      codigo: "ALIQUOTA_CBS_AUSENTE" | "ALIQUOTA_IBS_AUSENTE",
      campo: string,
    ): void => {
      if (!exigida || aliquota !== null) return;
      const par =
        escolha.tipoAliquota === "SEM_REDISTRIBUICAO" && !escolha.parSemRedistribuicaoAusente
          ? "sem"
          : "com";
      const detalhe =
        escolha.tipoAliquota === "PAR_UNICO"
          ? `A alíquota ${campo} do anexo ${escolha.anexo} é exigida para o cálculo do item e não está na linha de alíquotas.`
          : `A alíquota ${campo} do anexo ${escolha.anexo} (par ${par} redistribuição do ISS, regra ${escolha.regra}) é exigida para o cálculo do item e não está na linha de alíquotas.`;
      coletor.noPonteiro(codigo, `#/aliquotasEfetivas/${escolha.caminhoPar}/${campo}`, detalhe);
    };
    exigir(cbsExigida, pCbs, "ALIQUOTA_CBS_AUSENTE", "pCBSSN");
    exigir(ibsExigida, pIbs, "ALIQUOTA_IBS_AUSENTE", "pIBSSN");
  }
  return {
    pIBSSN: pIbs,
    pCBSSN: pCbs,
    naoCalcular: false,
    resolucao: {
      numero,
      cAtivSN,
      anexoAplicado: escolha.anexo,
      tipoAliquota: escolha.tipoAliquota,
      regraAliquota: escolha.regra,
      pIBSSN: pIbs?.texto ?? null,
      pCBSSN: pCbs?.texto ?? null,
      motivo: escolha.motivo,
      avisos,
    },
  };
}

export function avaliarCamposIss(
  vocabulario: VocabularioRegime,
  atividade: Atividade,
  campos: ItemSimples,
  coletor: Coletor,
): AvaliacaoIss {
  const avisos: string[] = [];
  const tribInformado = informado(campos.tribISSQN);
  const retInformado = informado(campos.tpRetISSQN);
  const bmInformado = informado(campos.tpBM);
  if (vocabulario !== "NFSE") {
    const desconsiderados = [
      tribInformado ? "tribISSQN" : null,
      retInformado ? "tpRetISSQN" : null,
      bmInformado ? "tpBM" : null,
    ].filter((c): c is string => c !== null);
    if (desconsiderados.length > 0) {
      avisos.push(
        `${desconsiderados.join(", ")} desconsiderado(s): os campos do ISS só valem na NFS-e.`,
      );
    }
    return { tribISSQN: null, tpRetISSQN: null, tpBM: null, avisos };
  }
  const issNoSimples = atividade.issNoSimples;
  const cAtivSN = atividade.cAtivSN;

  let tribISSQN = inteiro(campos.tribISSQN);
  if (tribInformado && (tribISSQN === null || ![1, 2, 3, 4].includes(tribISSQN))) {
    coletor.erro(
      "TRIBISSQN_INVALIDO",
      "tribISSQN",
      `A tributação do ISSQN (tribISSQN) deve ser 1, 2, 3 ou 4, recebido: '${campos.tribISSQN}'.`,
    );
    tribISSQN = null;
  } else if (!tribInformado && issNoSimples) {
    coletor.erro(
      "TRIBISSQN_INVALIDO",
      "tribISSQN",
      `A tributação do ISSQN (tribISSQN) é obrigatória para a atividade ${cAtivSN}, que tem ISS no Simples Nacional.`,
    );
  }

  let tpRetISSQN: number | null = null;
  if (retInformado && tribISSQN !== null && tribISSQN !== 1) {
    avisos.push(
      `tpRetISSQN desconsiderado: não há retenção do ISS com tribISSQN ${tribISSQN} (a NFS-e recusaria a combinação: regra E0580).`,
    );
  } else if (retInformado) {
    tpRetISSQN = inteiro(campos.tpRetISSQN);
    if (tpRetISSQN === null || ![1, 2, 3].includes(tpRetISSQN)) {
      coletor.erro(
        "TPRETISSQN_INVALIDO",
        "tpRetISSQN",
        `O tipo de retenção do ISSQN (tpRetISSQN) deve ser 1, 2 ou 3, recebido: '${campos.tpRetISSQN}'.`,
      );
      tpRetISSQN = null;
    }
  } else if (issNoSimples && tribISSQN === 1) {
    coletor.erro(
      "TPRETISSQN_INVALIDO",
      "tpRetISSQN",
      `O tipo de retenção do ISSQN (tpRetISSQN) é obrigatório com tribISSQN = 1 na atividade ${cAtivSN}, que tem ISS no Simples Nacional.`,
    );
  }

  let tpBM: number | null = null;
  if (bmInformado && !atividade.admiteBeneficioMunicipal) {
    avisos.push(
      `tpBM desconsiderado: a atividade ${cAtivSN} não admite benefício municipal do ISS (regra E0536 da NFS-e: só os subitens 7.02 e 7.05, atividades 12 e 13).`,
    );
  } else if (bmInformado) {
    tpBM = inteiro(campos.tpBM);
    if (tpBM === null || ![1, 2, 3, 4].includes(tpBM)) {
      coletor.erro(
        "TPBM_INVALIDO",
        "tpBM",
        `O tipo de benefício municipal (tpBM) deve ser 1, 2, 3 ou 4, recebido: '${campos.tpBM}'.`,
      );
      tpBM = null;
    }
  }
  if (tpBM === 1 && tpRetISSQN !== null && (tpRetISSQN === 2 || tpRetISSQN === 3)) {
    avisos.push(
      `tpBM 1 (isenção) com tpRetISSQN ${tpRetISSQN}: combinação recusada pela NFS-e (regra E0594); vale a isenção municipal (par sem redistribuição).`,
    );
  }
  return { tribISSQN, tpRetISSQN, tpBM, avisos };
}

export function escolher(
  atividade: Atividade,
  admissivel: boolean,
  linha: Linha,
  fatos: Map<string, number>,
  situacoes: TabelasSimples["situacoesIssParAliquota"],
): Escolha {
  const sem = (e: Partial<Escolha> & Pick<Escolha, "motivo">): Escolha => ({
    anexo: null,
    tipoAliquota: null,
    regra: null,
    par: null,
    parSemRedistribuicaoAusente: false,
    caminhoPar: null,
    ...e,
  });
  // Regra 1 — DOCUMENTO.
  if (!admissivel)
    return sem({ regra: "DOCUMENTO", motivo: "ATIVIDADE_INADMISSIVEL_NO_DOCUMENTO" });
  // Regra 2 — ATIVIDADE_NAO_TRIBUTADA: atividade sem anexo (código 90).
  const { anexoComFatorR, anexoSemFatorR } = atividade;
  if (anexoComFatorR === null && anexoSemFatorR === null) {
    return sem({
      tipoAliquota: "SEM_ALIQUOTA",
      regra: "ATIVIDADE_NAO_TRIBUTADA",
      par: { pCBSSN: ZERO_ALIQ, pIBSSN: ZERO_ALIQ },
      motivo: "ATIVIDADE_SEM_ANEXO",
    });
  }
  let anexo = anexoSemFatorR as string;
  if (anexoComFatorR !== null) {
    if (linha.fatorR === null) return sem({ motivo: "FATOR_R_AUSENTE" });
    anexo = linha.fatorR ? anexoComFatorR : (anexoSemFatorR as string);
  }
  const doAnexo = linha.anexos[anexo] ?? null;
  const parDoAnexo = doAnexo?.par ?? null;
  const caminho = `anexo${anexo}`;
  const escolhido = (
    tipo: TipoAliquota,
    regra: RegraAliquota,
    par: Par | null,
    semAusente: boolean,
    caminhoPar: string,
  ): Escolha => ({
    anexo,
    tipoAliquota: tipo,
    regra,
    par,
    parSemRedistribuicaoAusente: semAusente,
    caminhoPar,
    motivo: par === null || par.pCBSSN === null ? "ANEXO_SEM_ALIQUOTA" : "RESOLVIDA",
  });
  // Regra 3 — ANEXO_SEM_ISS: anexos I e II têm um só par.
  if (!["III", "IV", "V"].includes(anexo))
    return escolhido("PAR_UNICO", "ANEXO_SEM_ISS", parDoAnexo, false, caminho);

  // Regras 4 a 9: anexos III, IV e V.
  const situacao = (regra: RegraAliquota) =>
    situacoes.find((s) => s.regra === regra && fatos.get(s.campo) === s.valor);
  let regra: RegraAliquota = "PADRAO";
  let tipo: TipoAliquota = "COM_REDISTRIBUICAO";
  const foraDoSimples = situacao("ISS_FORA_DO_SIMPLES");
  if (linha.impedimentoSublimite) {
    regra = "ISS_FORA_DO_SIMPLES";
    tipo = "SEM_REDISTRIBUICAO";
  } else if (foraDoSimples) {
    regra = foraDoSimples.regra;
    tipo = foraDoSimples.tipoAliquota;
  } else if (!atividade.issNoSimples) {
    regra = "ATIVIDADE_SEM_ISS";
    tipo = "SEM_REDISTRIBUICAO";
  } else {
    for (const candidata of ["ISS_NAO_INCIDE", "ISENCAO_MUNICIPAL", "ISS_RETIDO"] as const) {
      const s = situacao(candidata);
      if (s) {
        regra = s.regra;
        tipo = s.tipoAliquota;
        break;
      }
    }
  }
  if (tipo !== "SEM_REDISTRIBUICAO") return escolhido(tipo, regra, parDoAnexo, false, caminho);
  const semRedistribuicao = doAnexo?.sem ?? null;
  if (semRedistribuicao === null) return escolhido(tipo, regra, parDoAnexo, true, caminho);
  return escolhido(tipo, regra, semRedistribuicao, false, `${caminho}/semRedistribuicaoISS`);
}
