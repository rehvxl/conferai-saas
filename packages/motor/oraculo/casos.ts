import type { EnteGovernamental, TabelasCbsIbs } from "../src/index.ts";
import type { Caso } from "./comparar.ts";
import type { Nomenclaturas } from "./tabelas.ts";

// Datas que cobrem as duas regras do JAR: antes de 2027 vale a alíquota de referência das tabelas;
// de 2027 em diante o chamador precisa informar as alíquotas nominais.
const DATAS = [
  "2026-01-01",
  "2026-06-15",
  "2026-12-31",
  "2027-01-01",
  "2027-03-10",
  "2029-07-01",
  "2033-01-01",
];
const BASES_FIXAS = ["0.01", "1.00", "100.00", "1234.56", "99999999.99"];
const QUANTIDADES = ["1", "20", "3.5"];
// Datas da compra governamental: a redistribuição entre os entes muda a cada ano de 2029 a 2033
// (percentual de transferência da CBS) e só vale de 2027 em diante.
const DATAS_COMPRA_GOV = [
  "2026-06-15",
  "2027-03-10",
  "2028-12-31",
  "2029-07-01",
  "2030-06-01",
  "2031-06-01",
  "2032-06-01",
  "2033-01-01",
];
const ENTES: EnteGovernamental[] = [
  "UNIAO",
  "ESTADO",
  "DISTRITO_FEDERAL",
  "MUNICIPIO",
  "CONSORCIO_PUBLICO",
  "COMITE_GESTOR_IBS",
];
const TIPOS_SUPORTADOS = [
  "Padrão",
  "Uniforme nacional (referência)",
  "Uniforme setorial",
  "Fixa",
  "Sem alíquota",
];
const TIPOS_ADVALOREM = ["Fixa", "Uniforme setorial"];

/** PRNG determinístico (mulberry32): a mesma semente gera sempre a mesma bateria. */
function prng(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const entre = (v: { inicioVigencia: string; fimVigencia: string | null }, d: string) =>
  v.inicioVigencia <= d && (v.fimVigencia === null || v.fimVigencia >= d);

/**
 * Gera os casos a partir das classificações das tabelas oficiais. O filtro de escopo é escrito aqui
 * de forma independente do motor: se os dois discordarem, o teste acusa.
 */
export function gerarCasos(t: TabelasCbsIbs, n: Nomenclaturas, semente = 1): Caso[] {
  const rnd = prng(semente);
  const casos: Caso[] = [];
  const base = () => {
    const inteiro = Math.floor(rnd() ** 3 * 10 ** (1 + Math.floor(rnd() * 9)));
    return `${inteiro}.${String(Math.floor(rnd() * 100)).padStart(2, "0")}`;
  };
  // Até 4 casas, o limite do JAR (3 inteiros e 4 decimais).
  const aliquota = (max: number) => (rnd() * max).toFixed(Math.floor(rnd() * 5));

  const comIS = new Set(n.ncmComImpostoSeletivo);
  // Nomenclaturas que o JAR aceita para a classificação na data. Sem anexo, qualquer uma serve (ou nenhuma).
  const nomenclaturas = (
    classificacaoId: number,
    data: string,
  ): { ncm?: string; nbs?: string }[] => {
    const linhas = n.ncmAplicavel.filter(
      (a) => a.classificacaoId === classificacaoId && entre(a, data),
    );
    if (linhas.length > 0) {
      // Mesma regra do NcmAplicavelService: precisa de um vínculo que cubra o NCM e, se alguma exceção
      // (de qualquer vínculo que o cubra) o atinge, de outro vínculo que cubra sem exceção vigente.
      const ncms = new Set<string>();
      const excecoesDe = (id: number) =>
        n.excecoesNcm.filter((e) => e.ncmAplicavelId === id && entre(e, data));
      for (const x of n.ncms) {
        if (!entre(x, data) || comIS.has(x.codigo)) continue;
        const cobrem = linhas.filter((a) => x.codigo.startsWith(a.ncm));
        if (cobrem.length === 0) continue;
        const atingido = cobrem.some((a) =>
          excecoesDe(a.id).some((e) => x.codigo.startsWith(e.ncm)),
        );
        if (!atingido || cobrem.some((a) => excecoesDe(a.id).length === 0)) ncms.add(x.codigo);
      }
      const lista = [...ncms];
      return [lista[0], lista[Math.floor(rnd() * lista.length)]]
        .filter((x): x is string => !!x)
        .map((ncm) => ({ ncm }));
    }
    const nbsLinhas = n.nbsAplicavel.filter(
      (a) => a.classificacaoId === classificacaoId && entre(a, data),
    );
    if (nbsLinhas.length > 0) {
      const lista = n.nbs
        .filter((x) => entre(x, data) && nbsLinhas.some((a) => x.codigo.startsWith(a.nbs)))
        .map((x) => x.codigo);
      return [lista[0], lista[Math.floor(rnd() * lista.length)]]
        .filter((x): x is string => !!x)
        .map((nbs) => ({ nbs }));
    }
    return [{}];
  };

  for (const c of t.classificacoes) {
    if (!TIPOS_SUPORTADOS.includes(c.tipoAliquota)) continue;
    if (
      c.inGrupoMonofasiaPadrao ||
      c.inGrupoMonofasiaReten ||
      c.inGrupoMonofasiaRet ||
      c.inGrupoMonofasiaDiferimento
    )
      continue;
    const situacao = t.situacoes.find((s) => s.id === c.situacaoId);
    if (!situacao) continue;
    for (const data of new Set([...DATAS, ...DATAS_COMPRA_GOV])) {
      if (!entre(c, data) || !entre(situacao, data)) continue;
      const vinculo = t.tratamentosClassificacoes.find(
        (v) => v.classificacaoId === c.id && entre(v, data),
      );
      const tr = t.tratamentos.find((x) => x.id === vinculo?.tratamentoId);
      if (!tr || tr.possuiAjuste || tr.possuiMonofasia || tr.exigeGrupoDesoneracao) continue;
      if (tr.expressaoPercentualDiferimento && tr.expressaoValorDiferimento) continue;
      const tributosOk = [2, 3, 4].every(
        (id) =>
          t.tributos.some((x) => x.id === id && entre(x, data)) &&
          t.tributosSituacoes.some(
            (x) => x.situacaoId === situacao.id && x.tributoId === id && entre(x, data),
          ) &&
          (!tr.possuiPercentualReducao ||
            t.percentuaisReducao.some(
              (p) => p.classificacaoId === c.id && p.tributoId === id && entre(p, data),
            )) &&
          (data >= "2027-01-01" ||
            c.tipoAliquota === "Sem alíquota" ||
            (TIPOS_ADVALOREM.includes(c.tipoAliquota)
              ? t.aliquotasAdValorem.some(
                  (a) =>
                    a.classificacaoId === c.id &&
                    a.tributoId === id &&
                    a.valor !== null &&
                    entre(a, data),
                )
              : t.aliquotasReferencia.some((a) => a.tributoId === id && entre(a, data)))),
      );
      if (!tributosOk) continue;

      const nomes = nomenclaturas(c.id, data);
      if (nomes.length === 0) continue;
      const nominais = (fixas: boolean) =>
        data < "2027-01-01"
          ? undefined
          : fixas
            ? { cbs: "8.8", ibsEstadual: "10", ibsMunicipal: "7.7" }
            : { cbs: aliquota(30), ibsEstadual: aliquota(30), ibsMunicipal: aliquota(10) };
      if (DATAS.includes(data)) {
        const bases = [...BASES_FIXAS, base(), base(), base()];
        bases.forEach((baseCalculo, i) => {
          casos.push({
            id: `${c.codigo}-${data}-${i}`,
            entrada: {
              ...nomes[i % nomes.length],
              cst: situacao.codigo,
              cClassTrib: c.codigo,
              data,
              baseCalculo,
              quantidade: QUANTIDADES[i % QUANTIDADES.length],
              aliquotasNominais:
                data >= "2027-01-01"
                  ? i < 2
                    ? {
                        cbs: i === 0 ? "8.8" : "0",
                        ibsEstadual: i === 0 ? "0.05" : "0",
                        ibsMunicipal: i === 0 ? "0.05" : "0",
                      }
                    : nominais(false)
                  : undefined,
            },
          });
        });
      }
      // Sem grupo de IBS/CBS não há o que redistribuir: um caso por data basta (o dos ENTES seria repetição).
      if (DATAS_COMPRA_GOV.includes(data) && situacao.inGrupoIbsCbs) {
        for (const enteGovernamental of ENTES) {
          ["1234.56", base()].forEach((baseCalculo, j) => {
            casos.push({
              id: `${c.codigo}-${data}-gov-${enteGovernamental}-${j}`,
              entrada: {
                ...nomes[j % nomes.length],
                cst: situacao.codigo,
                cClassTrib: c.codigo,
                data,
                baseCalculo,
                enteGovernamental,
                aliquotasNominais: nominais(j === 0),
              },
            });
          });
        }
      }
    }
  }
  return casos;
}
