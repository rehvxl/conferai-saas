import type { EntradaImpostoSeletivo, TabelasCbsIbs } from "../src/index.ts";
import type { Caso } from "./comparar.ts";
import type { Nomenclaturas } from "./tabelas.ts";

const DATAS = ["2027-01-01", "2029-07-01", "2033-01-01"];
const NCM = "24021000";
const NOMINAIS_CBS = { cbs: "8.8", ibsEstadual: "10", ibsMunicipal: "5" };

const entre = (v: { inicioVigencia: string; fimVigencia: string | null }, d: string) =>
  v.inicioVigencia <= d && (v.fimVigencia === null || v.fimVigencia >= d);

/**
 * Casos do Imposto Seletivo, à parte da bateria de CBS/IBS (que continua pulando NCM com IS, porque
 * não manda o grupo). O NCM 24021000 tem incidência e o JAR aceita com as classificações usadas aqui.
 * As alíquotas da tabela oficial são nulas: a nominal é o que calcula, e o teste unitário cobre a busca.
 */
export function casosImpostoSeletivo(t: TabelasCbsIbs, n: Nomenclaturas): Caso[] {
  const is = classificacoesIs(t);
  const casos: Caso[] = [];
  for (const data of DATAS) {
    if (!n.ncms.some((x) => x.codigo === NCM && entre(x, data))) {
      throw new Error(
        `NCM ${NCM} não está vigente em ${data}: o gerador de IS precisa de outro código`,
      );
    }
    const cbs = exigir(t, "000001", 2, data);
    for (const c of is) {
      const situacao = situacaoIs(t, c, data);
      if (!situacao) continue;
      const base = {
        ncm: NCM,
        data,
        aliquotasNominais: NOMINAIS_CBS,
      };
      const grupo = (
        extra: Omit<EntradaImpostoSeletivo, "cst" | "cClassTrib">,
      ): EntradaImpostoSeletivo => ({
        cst: situacao.codigo,
        cClassTrib: c.codigo,
        ...extra,
      });

      casos.push({
        id: `is-${c.codigo}-${data}-av`,
        entrada: {
          ...base,
          cst: cbs.situacao.codigo,
          cClassTrib: cbs.classificacao.codigo,
          baseCalculo: "100.00",
          quantidade: "1",
          aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adValorem: "10" } },
          impostoSeletivo: grupo({ baseCalculo: "100.00" }),
        },
      });
      casos.push({
        id: `is-${c.codigo}-${data}-ar`,
        entrada: {
          ...base,
          cst: cbs.situacao.codigo,
          cClassTrib: cbs.classificacao.codigo,
          baseCalculo: "100.00",
          quantidade: "1",
          aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adRem: "0.125" } },
          impostoSeletivo: grupo({
            baseCalculo: "100.00",
            quantidade: "3.5",
            unidade: "VN",
          }),
        },
      });
      casos.push({
        id: `is-${c.codigo}-${data}-ambos`,
        entrada: {
          ...base,
          cst: cbs.situacao.codigo,
          cClassTrib: cbs.classificacao.codigo,
          baseCalculo: "110.00",
          quantidade: "1",
          aliquotasNominais: {
            ...NOMINAIS_CBS,
            impostoSeletivo: { adValorem: "1.25", adRem: "0.125" },
          },
          impostoSeletivo: grupo({
            baseCalculo: "100.00",
            quantidade: "3.5",
            unidade: "VN",
            impostoInformado: "10.00",
          }),
        },
      });
      casos.push({
        id: `is-${c.codigo}-${data}-av0`,
        entrada: {
          ...base,
          cst: cbs.situacao.codigo,
          cClassTrib: cbs.classificacao.codigo,
          baseCalculo: "80.00",
          quantidade: "1",
          aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adValorem: "0", adRem: "1" } },
          impostoSeletivo: grupo({
            baseCalculo: "50.00",
            quantidade: "2",
            unidade: "UN",
          }),
        },
      });

      if (data === "2029-07-01") {
        casos.push({
          id: `is-${c.codigo}-${data}-gov`,
          entrada: {
            ...base,
            cst: cbs.situacao.codigo,
            cClassTrib: cbs.classificacao.codigo,
            baseCalculo: "100.00",
            quantidade: "1",
            enteGovernamental: "ESTADO",
            aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adValorem: "10" } },
            impostoSeletivo: grupo({
              baseCalculo: "100.00",
              quantidade: "1",
              unidade: "UN",
            }),
          },
        });
      }
    }

    if (data === "2027-01-01") {
      const amostra = is.filter((c) => situacaoIs(t, c, data));
      const dif = exigir(t, "510001", 2, data);
      const sus = exigir(t, "550001", 2, data);
      for (const c of amostra) {
        const situacao = situacaoIs(t, c, data);
        if (!situacao) continue;
        casos.push({
          id: `is-${c.codigo}-dif`,
          entrada: {
            ncm: NCM,
            cst: dif.situacao.codigo,
            cClassTrib: dif.classificacao.codigo,
            data,
            baseCalculo: "110.00",
            quantidade: "1",
            aliquotasNominais: {
              ...NOMINAIS_CBS,
              impostoSeletivo: { adValorem: "1.25", adRem: "0.125" },
            },
            impostoSeletivo: {
              cst: situacao.codigo,
              cClassTrib: c.codigo,
              baseCalculo: "100.00",
              quantidade: "3.5",
              unidade: "VN",
              impostoInformado: "10.00",
            },
          },
        });
        casos.push({
          id: `is-${c.codigo}-sus`,
          entrada: {
            ncm: NCM,
            cst: sus.situacao.codigo,
            cClassTrib: sus.classificacao.codigo,
            data,
            baseCalculo: "100.00",
            quantidade: "1",
            aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adValorem: "10" } },
            tributacaoRegular: { cst: cbs.situacao.codigo, cClassTrib: cbs.classificacao.codigo },
            impostoSeletivo: {
              cst: situacao.codigo,
              cClassTrib: c.codigo,
              baseCalculo: "100.00",
              quantidade: "1",
              unidade: "UN",
            },
          },
        });
      }
      casos.push(
        {
          id: "is-arredondamento-advalorem",
          entrada: {
            ncm: NCM,
            cst: cbs.situacao.codigo,
            cClassTrib: cbs.classificacao.codigo,
            data,
            baseCalculo: "10.00",
            quantidade: "1",
            aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adValorem: "1.25" } },
            impostoSeletivo: { cst: "000", cClassTrib: "000001", baseCalculo: "10.00" },
          },
        },
        {
          id: "is-arredondamento-adrem",
          entrada: {
            ncm: NCM,
            cst: cbs.situacao.codigo,
            cClassTrib: cbs.classificacao.codigo,
            data,
            baseCalculo: "100.00",
            quantidade: "1",
            aliquotasNominais: { ...NOMINAIS_CBS, impostoSeletivo: { adRem: "0.005" } },
            impostoSeletivo: {
              cst: "000",
              cClassTrib: "000001",
              baseCalculo: "100.00",
              quantidade: "1",
              unidade: "UN",
            },
          },
        },
      );
    }
  }
  return casos;
}

function classificacoesIs(t: TabelasCbsIbs) {
  return t.classificacoes.filter(
    (c) =>
      c.tipoAliquota.startsWith("Alíquotas Combinadas") &&
      t.tributosSituacoes.some(
        (ts) => ts.situacaoId === c.situacaoId && ts.tributoId === 1 && entre(ts, c.inicioVigencia),
      ),
  );
}

function situacaoIs(t: TabelasCbsIbs, c: TabelasCbsIbs["classificacoes"][number], data: string) {
  if (!entre(c, data)) return;
  const s = t.situacoes.find((x) => x.id === c.situacaoId && entre(x, data));
  if (!s) return;
  const ligada = t.tributosSituacoes.some(
    (ts) => ts.situacaoId === s.id && ts.tributoId === 1 && entre(ts, data),
  );
  return ligada ? s : undefined;
}

function exigir(t: TabelasCbsIbs, codigo: string, tributoId: number, data: string) {
  const classificacao = t.classificacoes.find(
    (c) =>
      c.codigo === codigo &&
      entre(c, data) &&
      t.tributosSituacoes.some(
        (ts) => ts.situacaoId === c.situacaoId && ts.tributoId === tributoId && entre(ts, data),
      ),
  );
  const situacao = t.situacoes.find((s) => s.id === classificacao?.situacaoId && entre(s, data));
  if (!classificacao || !situacao) {
    throw new Error(`classificação ${codigo} do tributo ${tributoId} ausente em ${data}`);
  }
  return { classificacao, situacao };
}
