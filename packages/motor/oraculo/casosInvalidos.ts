import type { TabelasCbsIbs } from "../src/index.ts";
import type { Caso } from "./comparar.ts";
import type { Nomenclaturas } from "./tabelas.ts";

const entre = (v: { inicioVigencia: string; fimVigencia: string | null }, d: string) =>
  v.inicioVigencia <= d && (v.fimVigencia === null || v.fimVigencia >= d);

/**
 * Casos que o JAR recusa antes de calcular. Poucos, um por motivo, para a bateria conferir
 * que o motor recusa os mesmos com a mesma mensagem. Não usa o PRNG dos casos válidos.
 */
export function casosInvalidos(t: TabelasCbsIbs, n: Nomenclaturas): Caso[] {
  const data = "2026-06-15";
  const data2027 = "2027-03-10";
  const casos: Caso[] = [];
  const push = (id: string, entrada: Caso["entrada"]) => casos.push({ id, entrada });

  const situacaoDe = (id: number) => t.situacoes.find((s) => s.id === id);
  const tratamentoDe = (classificacaoId: number, quando: string) => {
    const vinculo = t.tratamentosClassificacoes.find(
      (v) => v.classificacaoId === classificacaoId && entre(v, quando),
    );
    return t.tratamentos.find((x) => x.id === vinculo?.tratamentoId);
  };
  const base = (c: TabelasCbsIbs["classificacoes"][number], quando: string) => {
    const situacao = situacaoDe(c.situacaoId);
    const tr = tratamentoDe(c.id, quando);
    return situacao && entre(c, quando) && entre(situacao, quando) && tr
      ? { situacao, tr }
      : undefined;
  };

  const padrao = t.classificacoes.find((c) => {
    const d = base(c, data);
    return d && c.tipoAliquota === "Padrão" && !d.tr.exigeGrupoDesoneracao && !d.tr.possuiAjuste;
  });
  if (!padrao) return casos;
  const dPadrao = base(padrao, data);
  if (!dPadrao) return casos;

  const ncmOk = n.ncms.find((x) => entre(x, data) && !n.ncmComImpostoSeletivo.includes(x.codigo));
  const nbsOk = n.nbs.find((x) => entre(x, data));
  const entrada = (extra: Partial<Caso["entrada"]> = {}): Caso["entrada"] => ({
    cst: dPadrao.situacao.codigo,
    cClassTrib: padrao.codigo,
    data,
    baseCalculo: "100.00",
    ncm: ncmOk?.codigo,
    ...extra,
  });

  if (ncmOk && nbsOk) {
    push("invalido-ncm-e-nbs", entrada({ nbs: nbsOk.codigo }));
  }
  push("invalido-ncm-inexistente", entrada({ ncm: "00000000" }));
  push("invalido-nbs-inexistente", entrada({ ncm: undefined, nbs: "000000000" }));
  push("invalido-cst", entrada({ cst: "999" }));
  push(
    "invalido-nominais-antes-2027",
    entrada({
      aliquotasNominais: { cbs: "1", ibsEstadual: "1", ibsMunicipal: "1" },
    }),
  );
  push("invalido-sem-base", entrada({ baseCalculo: undefined }));
  push("invalido-classificacao", entrada({ cClassTrib: "999999" }));
  if (ncmOk) {
    const outra = t.situacoes.find(
      (s) =>
        s.codigo !== dPadrao.situacao.codigo &&
        entre(s, data) &&
        t.tributosSituacoes.some(
          (ts) => ts.situacaoId === s.id && ts.tributoId === 2 && entre(ts, data),
        ),
    );
    if (outra) push("invalido-cst-da-classificacao", entrada({ cst: outra.codigo }));
  }

  const comGrupo = t.classificacoes.find((c) => {
    const d = base(c, data2027);
    return d?.situacao.inGrupoIbsCbs && c.tipoAliquota === "Padrão" && !d.tr.possuiAjuste;
  });
  if (comGrupo) {
    const d = base(comGrupo, data2027);
    if (d) {
      push("invalido-nominais-2027", {
        cst: d.situacao.codigo,
        cClassTrib: comGrupo.codigo,
        data: data2027,
        baseCalculo: "100.00",
        ncm: ncmOk?.codigo,
      });
      push("invalido-nominais-parciais", {
        cst: d.situacao.codigo,
        cClassTrib: comGrupo.codigo,
        data: data2027,
        baseCalculo: "100.00",
        ncm: ncmOk?.codigo,
        aliquotasNominais: { cbs: "8.8" },
      });
    }
  }

  const suspensao = t.classificacoes.find((c) => tratamentoDe(c.id, data)?.exigeGrupoDesoneracao);
  if (suspensao) {
    const d = base(suspensao, data);
    if (d) {
      push("invalido-suspensao-sem-regular", {
        cst: d.situacao.codigo,
        cClassTrib: suspensao.codigo,
        data,
        baseCalculo: "100.00",
        ncm: ncmOk?.codigo,
      });
      const incompativel = t.classificacoes.find((c) => {
        const tr = tratamentoDe(c.id, data);
        const s = situacaoDe(c.situacaoId);
        return tr?.incompativelComSuspensao && s && entre(c, data);
      });
      if (incompativel) {
        const s = situacaoDe(incompativel.situacaoId);
        if (s) {
          push("invalido-suspensao-incompativel", {
            cst: d.situacao.codigo,
            cClassTrib: suspensao.codigo,
            data,
            baseCalculo: "100.00",
            ncm: ncmOk?.codigo,
            tributacaoRegular: { cst: s.codigo, cClassTrib: incompativel.codigo },
          });
        }
      }
    }
  }

  const comAnexo = t.classificacoes.find((c) => {
    const d = base(c, data);
    return (
      d &&
      !d.tr.possuiAjuste &&
      !d.tr.exigeGrupoDesoneracao &&
      n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data))
    );
  });
  if (comAnexo && ncmOk) {
    const d = base(comAnexo, data);
    const linhas = n.ncmAplicavel.filter(
      (a) => a.classificacaoId === comAnexo.id && entre(a, data),
    );
    const fora = n.ncms.find(
      (x) =>
        entre(x, data) &&
        !n.ncmComImpostoSeletivo.includes(x.codigo) &&
        !linhas.some((a) => x.codigo.startsWith(a.ncm)),
    );
    const curto =
      n.ncms.find((x) => entre(x, data) && x.codigo.length < 8) ??
      // a lista do gerador só tem NCM de 8 dígitos; o curto vem das vigências do motor
      t.ncmVigencias?.find((x) => entre(x, data) && x.codigo.length > 0 && x.codigo.length < 8);
    if (d && fora) {
      push("invalido-ncm-nao-vinculada", {
        cst: d.situacao.codigo,
        cClassTrib: comAnexo.codigo,
        data,
        baseCalculo: "100.00",
        ncm: fora.codigo,
      });
    }
    if (d && curto && "codigo" in curto) {
      push("invalido-ncm-incompleto", {
        cst: d.situacao.codigo,
        cClassTrib: comAnexo.codigo,
        data,
        baseCalculo: "100.00",
        ncm: curto.codigo,
      });
    }
  }

  const isNcm = n.ncmComImpostoSeletivo.find((codigo) =>
    n.ncms.some((x) => x.codigo === codigo && entre(x, data2027)),
  );
  if (isNcm && comGrupo) {
    const d = base(comGrupo, data2027);
    if (d?.situacao.inGrupoIbsCbs) {
      push("invalido-is-obrigatorio", {
        cst: d.situacao.codigo,
        cClassTrib: comGrupo.codigo,
        data: data2027,
        baseCalculo: "100.00",
        ncm: isNcm,
        aliquotasNominais: { cbs: "8.8", ibsEstadual: "1", ibsMunicipal: "1" },
      });
    }
  }

  push(
    "invalido-base-menor-que-is",
    entrada({
      impostoSeletivo: {
        cst: dPadrao.situacao.codigo,
        cClassTrib: padrao.codigo,
        baseCalculo: "80.00",
      },
      baseCalculo: "10.00",
    }),
  );
  push(
    "invalido-base-inconsistente",
    entrada({
      impostoSeletivo: {
        cst: dPadrao.situacao.codigo,
        cClassTrib: padrao.codigo,
        baseCalculo: "80.00",
        impostoInformado: "5.00",
      },
      baseCalculo: "100.00",
    }),
  );
  push(
    "invalido-componentes",
    entrada({
      tpDoc: 55,
      componentesBaseCalculo: { vProd: "100.00" },
      baseCalculo: "90.00",
    }),
  );
  push(
    "invalido-componentes-negativos",
    entrada({
      tpDoc: 55,
      componentesBaseCalculo: { vProd: "10.00", vDesc: "40.00" },
      baseCalculo: "0.00",
    }),
  );
  push(
    "invalido-componentes-sem-tpdoc",
    entrada({
      componentesBaseCalculo: { vProd: "100.00" },
    }),
  );

  const ate = <T>(itens: T[], nItens: number) => itens.slice(0, nItens);
  const ncmsReais = n.ncms.filter((x) => entre(x, data)).map((x) => x.codigo);
  const nbsReais = n.nbs
    .filter((x) => entre(x, data) && x.codigo.length === 9)
    .map((x) => x.codigo);
  const inexistentes = (codigos: string[], reais: string[]) =>
    codigos.filter((c) => !reais.includes(c));

  if (ncmOk && nbsOk) {
    ate(ncmsReais, 6).forEach((codigoNcm, i) => {
      const codigoNbs = nbsReais[i];
      if (!codigoNbs) return;
      push(`invalido-ncm-e-nbs-${i}`, entrada({ ncm: codigoNcm, nbs: codigoNbs }));
      push(
        `invalido-ncm-e-nbs-2027-${i}`,
        entrada({
          data: data2027,
          ncm: codigoNcm,
          nbs: codigoNbs,
          aliquotasNominais: { cbs: "8.8", ibsEstadual: "0.1", ibsMunicipal: "0.05" },
        }),
      );
    });
  }
  for (const codigo of inexistentes(
    [
      "00000000",
      "99999999",
      "12345678",
      "11111111",
      "01010101",
      "88888888",
      "12121212",
      "31415926",
    ],
    ncmsReais,
  )) {
    push(`invalido-ncm-inexistente-${codigo}`, entrada({ ncm: codigo }));
  }
  for (const codigo of inexistentes(
    ["000000000", "999999999", "123456789", "111111111", "101010101", "888888888"],
    nbsReais,
  )) {
    push(`invalido-nbs-inexistente-${codigo}`, entrada({ ncm: undefined, nbs: codigo }));
  }
  for (const cst of ["999", "001", "123", "555", "888", "777", "666", "444"]) {
    if (t.situacoes.some((s) => s.codigo === cst && entre(s, data))) continue;
    push(`invalido-cst-${cst}`, entrada({ cst }));
  }
  const nominaisParciais: Caso["entrada"]["aliquotasNominais"][] = [
    { cbs: "1" },
    { ibsEstadual: "1" },
    { ibsMunicipal: "1" },
    { cbs: "1", ibsEstadual: "1" },
    { impostoSeletivo: { adValorem: "1" } },
    { impostoSeletivo: { adRem: "1" } },
    { cbs: "0", ibsEstadual: "0", ibsMunicipal: "0" },
    { cbs: "8.8", ibsEstadual: "0.1", ibsMunicipal: "0.05" },
  ];
  nominaisParciais.forEach((aliquotasNominais, i) => {
    push(`invalido-nominais-antes-2027-${i}`, entrada({ aliquotasNominais }));
    push(
      `invalido-nominais-antes-2027-fim-${i}`,
      entrada({ data: "2026-12-31", aliquotasNominais }),
    );
  });
  for (const codigo of ["999999", "000000", "123456", "111111", "888888", "010101"]) {
    push(`invalido-classificacao-${codigo}`, entrada({ cClassTrib: codigo }));
  }
  ate(
    t.classificacoes.filter((c) => {
      const d = base(c, data);
      return d && !d.tr.possuiAjuste && !d.tr.exigeGrupoDesoneracao;
    }),
    8,
  ).forEach((c) => {
    push(`invalido-sem-base-${c.codigo}`, {
      cst: situacaoDe(c.situacaoId)?.codigo ?? dPadrao.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      ncm: ncmOk?.codigo,
    });
  });

  const outrasSituacoes = t.situacoes.filter(
    (s) =>
      s.codigo !== dPadrao.situacao.codigo &&
      entre(s, data) &&
      t.tributosSituacoes.some(
        (ts) => ts.situacaoId === s.id && ts.tributoId === 2 && entre(ts, data),
      ),
  );
  ate(
    t.classificacoes.filter((c) => {
      const d = base(c, data);
      return d && !d.tr.possuiAjuste && n.ncmAplicavel.every((a) => a.classificacaoId !== c.id);
    }),
    8,
  ).forEach((c, i) => {
    const outra = outrasSituacoes[i % Math.max(outrasSituacoes.length, 1)];
    const d = base(c, data);
    if (!outra || !d) return;
    push(`invalido-cst-da-classificacao-${c.codigo}`, {
      cst: outra.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: ncmOk?.codigo,
    });
  });

  const datasNominais = ["2027-01-01", "2027-03-10", "2029-07-01", "2033-01-01"];
  for (const quando of datasNominais) {
    const c = t.classificacoes.find((item) => {
      const d = base(item, quando);
      return d?.situacao.inGrupoIbsCbs && item.tipoAliquota === "Padrão" && !d.tr.possuiAjuste;
    });
    const d = c && base(c, quando);
    if (!c || !d) continue;
    const comum = {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data: quando,
      baseCalculo: "100.00",
      ncm: ncmOk?.codigo,
    };
    push(`invalido-nominais-ausentes-${quando}`, comum);
    push(`invalido-nominais-so-cbs-${quando}`, {
      ...comum,
      aliquotasNominais: { cbs: "8.8" },
    });
    push(`invalido-nominais-sem-municipal-${quando}`, {
      ...comum,
      aliquotasNominais: { cbs: "8.8", ibsEstadual: "0.1" },
    });
    push(`invalido-nominais-sem-estadual-${quando}`, {
      ...comum,
      aliquotasNominais: { cbs: "8.8", ibsMunicipal: "0.05" },
    });
  }

  ate(
    t.classificacoes.filter(
      (c) => tratamentoDe(c.id, data)?.exigeGrupoDesoneracao && base(c, data),
    ),
    12,
  ).forEach((c) => {
    const d = base(c, data);
    if (!d) return;
    push(`invalido-suspensao-sem-regular-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: ncmOk?.codigo,
    });
  });
  const incompativeis = t.classificacoes.filter((c) => {
    const tr = tratamentoDe(c.id, data);
    const s = situacaoDe(c.situacaoId);
    return tr?.incompativelComSuspensao && s && entre(c, data) && entre(s, data);
  });
  const suspensoes = t.classificacoes.filter(
    (c) => tratamentoDe(c.id, data)?.exigeGrupoDesoneracao && base(c, data),
  );
  suspensoes.slice(0, 6).forEach((c, i) => {
    const d = base(c, data);
    const incompativel = incompativeis[i % Math.max(incompativeis.length, 1)];
    const s = incompativel && situacaoDe(incompativel.situacaoId);
    if (!d || !incompativel || !s) return;
    push(`invalido-suspensao-incompativel-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: ncmOk?.codigo,
      tributacaoRegular: { cst: s.codigo, cClassTrib: incompativel.codigo },
    });
    push(`invalido-suspensao-regular-inexistente-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: ncmOk?.codigo,
      tributacaoRegular: { cst: d.situacao.codigo, cClassTrib: "999999" },
    });
    if (padrao) {
      push(`invalido-suspensao-cst-regular-${c.codigo}`, {
        cst: d.situacao.codigo,
        cClassTrib: c.codigo,
        data,
        baseCalculo: "100.00",
        ncm: ncmOk?.codigo,
        tributacaoRegular: { cst: "999", cClassTrib: padrao.codigo },
      });
    }
  });

  const comAnexos = t.classificacoes.filter((c) => {
    const d = base(c, data);
    return (
      d &&
      !d.tr.possuiAjuste &&
      !d.tr.exigeGrupoDesoneracao &&
      n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data))
    );
  });
  ate(comAnexos, 8).forEach((c) => {
    const d = base(c, data);
    const linhas = n.ncmAplicavel.filter((a) => a.classificacaoId === c.id && entre(a, data));
    const fora = ncmsReais.find(
      (codigo) =>
        !n.ncmComImpostoSeletivo.includes(codigo) && !linhas.some((a) => codigo.startsWith(a.ncm)),
    );
    if (!d || !fora) return;
    push(`invalido-ncm-nao-vinculada-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: fora,
    });
  });
  const curtos = (t.ncmVigencias ?? [])
    .filter((x) => entre(x, data) && x.codigo.length > 0 && x.codigo.length < 8)
    .map((x) => x.codigo);
  ate(comAnexos, 6).forEach((c, i) => {
    const d = base(c, data);
    const curto = curtos[i % Math.max(curtos.length, 1)];
    if (!d || !curto) return;
    push(`invalido-ncm-incompleto-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: curto,
    });
  });
  let excecoesEmitidas = 0;
  for (const c of comAnexos) {
    if (excecoesEmitidas >= 8) break;
    const d = base(c, data);
    const linhas = n.ncmAplicavel.filter((a) => a.classificacaoId === c.id);
    const excecoes = n.excecoesNcm.filter(
      (e) => linhas.some((l) => l.id === e.ncmAplicavelId) && entre(e, data),
    );
    if (!d || excecoes.length === 0) continue;
    const codigo = ncmsReais.find((item) => {
      const vigentes = linhas.filter((l) => entre(l, data) && item.startsWith(l.ncm));
      const cobreExcecao = (linhaId: number) =>
        excecoes.some((e) => e.ncmAplicavelId === linhaId && item.startsWith(e.ncm));
      const atingido = linhas.some((l) => item.startsWith(l.ncm) && cobreExcecao(l.id));
      const livre = vigentes.some((l) => !cobreExcecao(l.id));
      return vigentes.length > 0 && atingido && !livre;
    });
    if (!codigo) continue;
    excecoesEmitidas += 1;
    push(`invalido-ncm-excecao-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      ncm: codigo,
    });
  }

  const comAnexoNbs = t.classificacoes.filter((c) => {
    const d = base(c, data);
    return (
      d &&
      !d.tr.possuiAjuste &&
      !d.tr.exigeGrupoDesoneracao &&
      n.nbsAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data))
    );
  });
  ate(comAnexoNbs, 6).forEach((c) => {
    const d = base(c, data);
    const linhas = n.nbsAplicavel.filter((a) => a.classificacaoId === c.id && entre(a, data));
    const fora = nbsReais.find((codigo) => !linhas.some((a) => codigo.startsWith(a.nbs)));
    if (!d || !fora) return;
    push(`invalido-nbs-nao-vinculada-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      nbs: fora,
    });
  });
  const nbsCurtos = (t.nbsVigencias ?? [])
    .filter((x) => entre(x, data) && x.codigo.length > 0 && x.codigo.length < 9)
    .map((x) => x.codigo);
  ate(comAnexoNbs, 6).forEach((c, i) => {
    const d = base(c, data);
    const curto = nbsCurtos[i % Math.max(nbsCurtos.length, 1)];
    if (!d || !curto) return;
    push(`invalido-nbs-incompleto-${c.codigo}`, {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "100.00",
      nbs: curto,
    });
  });

  const ncmsIs = n.ncmComImpostoSeletivo.filter((codigo) =>
    n.ncms.some((x) => x.codigo === codigo && entre(x, data2027) && codigo.length === 8),
  );
  if (comGrupo) {
    const d = base(comGrupo, data2027);
    if (d?.situacao.inGrupoIbsCbs) {
      const isParaAliquota = t.classificacoes.find((c) => {
        const s = situacaoDe(c.situacaoId);
        return (
          s &&
          entre(c, data2027) &&
          entre(s, data2027) &&
          t.tributosSituacoes.some(
            (ts) => ts.situacaoId === s.id && ts.tributoId === 1 && entre(ts, data2027),
          )
        );
      });
      const situacaoAliquota = isParaAliquota && situacaoDe(isParaAliquota.situacaoId);
      ate(ncmsIs, 6).forEach((codigo) => {
        const comum = {
          cst: d.situacao.codigo,
          cClassTrib: comGrupo.codigo,
          data: data2027,
          baseCalculo: "100.00",
          ncm: codigo,
          aliquotasNominais: { cbs: "8.8", ibsEstadual: "0.1", ibsMunicipal: "0.05" },
        };
        push(`invalido-is-obrigatorio-${codigo}`, comum);
        if (isParaAliquota && situacaoAliquota) {
          push(`invalido-is-aliquota-${codigo}`, {
            ...comum,
            impostoSeletivo: {
              cst: situacaoAliquota.codigo,
              cClassTrib: isParaAliquota.codigo,
              baseCalculo: "100.00",
            },
          });
        }
      });
    }
  }

  const basesMenores = [
    ["10.00", "80.00"],
    ["0.01", "0.02"],
    ["50.00", "50.01"],
    ["1.00", "1000.00"],
    ["99.99", "100.00"],
  ];
  for (const [baseCbs, baseIs] of basesMenores) {
    push(`invalido-base-menor-que-is-${baseCbs}`, {
      ...entrada(),
      baseCalculo: baseCbs,
      impostoSeletivo: {
        cst: dPadrao.situacao.codigo,
        cClassTrib: padrao.codigo,
        baseCalculo: baseIs,
      },
    });
  }
  const inconsistentes = [
    ["100.00", "80.00", "5.00"],
    ["10.00", "1.00", "1.00"],
    ["0.00", "10.00", "1.00"],
    ["200.00", "100.00", "50.00"],
    ["90.00", "80.00", "0.01"],
  ];
  for (const [baseCbs, baseIs, informado] of inconsistentes) {
    push(`invalido-base-inconsistente-${baseCbs}`, {
      ...entrada(),
      baseCalculo: baseCbs,
      impostoSeletivo: {
        cst: dPadrao.situacao.codigo,
        cClassTrib: padrao.codigo,
        baseCalculo: baseIs,
        impostoInformado: informado,
      },
    });
  }
  const somas = [
    ["100.00", "90.00"],
    ["10.50", "10.00"],
    ["0.01", "0.00"],
    ["1000.00", "999.99"],
    ["50.00", "25.00"],
  ];
  for (const [prod, declarada] of somas) {
    push(
      `invalido-componentes-${prod}`,
      entrada({
        tpDoc: 55,
        componentesBaseCalculo: { vProd: prod },
        baseCalculo: declarada,
      }),
    );
    push(
      `invalido-componentes-nfce-${prod}`,
      entrada({
        tpDoc: 65,
        componentesBaseCalculo: { vProd: prod },
        baseCalculo: declarada,
      }),
    );
  }
  push(
    "invalido-componentes-negativos-frete",
    entrada({
      tpDoc: 55,
      componentesBaseCalculo: { vProd: "10.00", vFrete: "5.00", vDesc: "20.00" },
    }),
  );
  push(
    "invalido-componentes-negativos-zero",
    entrada({ tpDoc: 65, componentesBaseCalculo: { vDesc: "0.01" } }),
  );
  for (const tpDoc of [57, 62, 91]) {
    push(
      `invalido-componentes-tpdoc-${tpDoc}`,
      entrada({ tpDoc, componentesBaseCalculo: { vProd: "100.00" } }),
    );
  }
  push(
    "invalido-componentes-sem-tpdoc-frete",
    entrada({ componentesBaseCalculo: { vFrete: "10.00" } }),
  );

  const isClass = t.classificacoes.find((c) => {
    const s = situacaoDe(c.situacaoId);
    return (
      s &&
      entre(c, data2027) &&
      t.tributosSituacoes.some(
        (ts) => ts.situacaoId === s.id && ts.tributoId === 1 && entre(ts, data2027),
      )
    );
  });
  const situacaoIs = isClass && situacaoDe(isClass.situacaoId);
  if (isClass && situacaoIs && comGrupo) {
    const d = base(comGrupo, data2027);
    if (d) {
      const item = {
        cst: d.situacao.codigo,
        cClassTrib: comGrupo.codigo,
        data: data2027,
        baseCalculo: "100.00",
        ncm: ncmOk?.codigo,
        aliquotasNominais: {
          cbs: "8.8",
          ibsEstadual: "0.1",
          ibsMunicipal: "0.05",
          impostoSeletivo: { adValorem: "10" },
        },
      };
      push("invalido-is-cst", {
        ...item,
        impostoSeletivo: { cst: "999", cClassTrib: isClass.codigo, baseCalculo: "100.00" },
      });
      push("invalido-is-classificacao", {
        ...item,
        impostoSeletivo: { cst: situacaoIs.codigo, cClassTrib: "999999", baseCalculo: "100.00" },
      });
      const outraIs = t.situacoes.find(
        (s) =>
          s.codigo !== situacaoIs.codigo &&
          entre(s, data2027) &&
          t.tributosSituacoes.some(
            (ts) => ts.situacaoId === s.id && ts.tributoId === 1 && entre(ts, data2027),
          ),
      );
      if (outraIs) {
        push("invalido-is-cst-da-classificacao", {
          ...item,
          impostoSeletivo: {
            cst: outraIs.codigo,
            cClassTrib: isClass.codigo,
            baseCalculo: "100.00",
          },
        });
      }
      push("invalido-quantidade-item", {
        ...item,
        quantidade: "0",
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: isClass.codigo,
          baseCalculo: "100.00",
        },
      });
      push("invalido-quantidade-item-negativa", {
        ...item,
        quantidade: "-1",
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: isClass.codigo,
          baseCalculo: "100.00",
        },
      });
      push("invalido-is-quantidade-ausente", {
        ...item,
        aliquotasNominais: {
          cbs: "8.8",
          ibsEstadual: "0.1",
          ibsMunicipal: "0.05",
          impostoSeletivo: { adRem: "0.125" },
        },
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: isClass.codigo,
          baseCalculo: "100.00",
          unidade: "UN",
        },
      });
      push("invalido-is-quantidade-zero", {
        ...item,
        aliquotasNominais: {
          cbs: "8.8",
          ibsEstadual: "0.1",
          ibsMunicipal: "0.05",
          impostoSeletivo: { adRem: "0.125" },
        },
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: isClass.codigo,
          baseCalculo: "100.00",
          quantidade: "0",
          unidade: "UN",
        },
      });
      push("invalido-is-unidade-ausente", {
        ...item,
        aliquotasNominais: {
          cbs: "8.8",
          ibsEstadual: "0.1",
          ibsMunicipal: "0.05",
          impostoSeletivo: { adRem: "0.125" },
        },
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: isClass.codigo,
          baseCalculo: "100.00",
          quantidade: "1",
        },
      });
    }
  }

  return casos;
}
