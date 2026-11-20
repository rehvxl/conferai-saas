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

  return casos;
}
