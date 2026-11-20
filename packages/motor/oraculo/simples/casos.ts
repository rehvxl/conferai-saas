import type { ItemSimples, OperacaoSimples, TabelasSimples } from "../../src/index.ts";

/** Um caso da bateria: ou um cálculo, ou uma consulta de atividades. O JAR responde a ambos. */
export type CasoSimples =
  | { tipo: "calculo"; operacao: OperacaoSimples }
  | {
      tipo: "atividades";
      data: string;
      anexos?: string[];
      tpDoc?: string;
      cClassTrib?: string;
      /** Com código, a consulta é `/atividades/{codigo}`. */
      codigo?: string;
    };

export interface RespostaJar {
  status: number;
  corpo: unknown;
}
export type CasoComResposta = CasoSimples & { resposta: RespostaJar };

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

// Datas: antes das vigências do Simples (todas começam em 2027-01-01), o primeiro dia, e cada degrau da
// transição da compra governamental (fator de 2029 a 2033).
const DATAS = [
  "2026-12-31",
  "2027-01-01",
  "2027-06-15",
  "2028-12-31",
  "2029-01-01",
  "2030-05-05",
  "2031-01-01",
  "2032-12-31",
  "2033-01-01",
  "2035-03-03",
];
const DATAS_CURTAS = ["2026-12-31", "2027-06-15", "2029-01-01", "2033-01-01"];
const BASES = ["0", "0.01", "1.00", "100.00", "1000", "1234.56", "99999.99", "9999999999999.99"];
const BASES_INVALIDAS = [
  "-1.00",
  "1e3",
  "12.345",
  "abc",
  "10000000000000.00",
  "",
  " ",
  "1,5",
  "+5",
];
const ALIQUOTAS = [
  "0",
  "0.0000",
  "0.0129",
  "0.0260",
  "1.1612",
  "2.3591",
  "3.5",
  "12.5",
  "100",
  "1.6839379378389463610262954",
  "0.01867380622521988789135487",
  "007.5",
  "0.1234567890123456789012345678901234",
];
const ALIQUOTAS_INVALIDAS = [
  "-1",
  "1e3",
  "1,5",
  "abc",
  "1234.5",
  ".5",
  "5.",
  "-0",
  "0.12345678901234567890123456789012345",
  "",
];
const IS_VALORES = ["0.00", "0", "15.00", "1234.56", "-5.00", "abc", "", "12.345"];
const ANEXOS = ["I", "II", "III", "IV", "V"] as const;

export function gerarCasosSimples(t: TabelasSimples, semente = 1): CasoSimples[] {
  const rnd = prng(semente);
  const pick = <T>(l: readonly T[]): T => {
    if (l.length === 0) throw new Error("lista vazia");
    return l[Math.floor(rnd() * l.length)] as T;
  };
  const chance = (p: number): boolean => rnd() < p;
  const casos: CasoSimples[] = [];
  let seq = 0;
  const op = (campos: Partial<OperacaoSimples>, itens: (ItemSimples | null)[]): void => {
    casos.push({
      tipo: "calculo",
      operacao: { id: `op-${++seq}`, versao: "1.0.0", ...campos, itens },
    });
  };

  // ── Tabelas do gerador ────────────────────────────────────────────────────
  const tpDocsTabela = [...new Set(t.tiposDfe.map((d) => d.tipo))];
  const calculam = [
    ...new Set(t.tiposDfeCalculo.map((c) => t.tiposDfe.find((d) => d.id === c.tipoDfeId)?.tipo)),
  ].filter((n): n is number => n !== undefined);
  const vocabularioDe = (tpDoc: number) =>
    t.tiposDfeCalculo.find((c) => t.tiposDfe.find((d) => d.id === c.tipoDfeId)?.tipo === tpDoc)
      ?.vocabulario;
  const doGrupoCbs = (situacaoId: number) =>
    t.tributosSituacoes.some((s) => s.situacaoId === situacaoId && s.tributoId === 2);
  const classesCbs = t.classificacoes.filter((c) => doGrupoCbs(c.situacaoId));
  const codigosCbs = [...new Set(classesCbs.map((c) => c.codigo))];
  const porTpRbsn = new Map<number | null, string[]>();
  for (const c of classesCbs) {
    const l = porTpRbsn.get(c.tpRBSN) ?? [];
    if (!l.includes(c.codigo)) l.push(c.codigo);
    porTpRbsn.set(c.tpRBSN, l);
  }
  const ncms = t.ncmVigencias.filter((n) => n.codigo.length === 8);
  const nbss = t.nbsVigencias.filter((n) => n.codigo.length === 9);
  const completar = (
    prefixo: string,
    lista: { codigo: string; inicioVigencia: string }[],
  ): string | undefined => lista.find((n) => n.codigo.startsWith(prefixo))?.codigo;
  const idsDoCodigo = (codigo: string): number[] =>
    classesCbs.filter((c) => c.codigo === codigo).map((c) => c.id);
  const ncmDe = (codigo: string): string[] =>
    t.ncmAplicavel
      .filter((a) => idsDoCodigo(codigo).includes(a.classificacaoId))
      .flatMap((a) => completar(a.ncm, ncms) ?? []);
  const nbsDe = (codigo: string): string[] =>
    t.nbsAplicavel
      .filter((a) => idsDoCodigo(codigo).includes(a.classificacaoId))
      .flatMap((a) => completar(a.nbs, nbss) ?? []);
  // NCM que uma exceção vigente tira do anexo (a crítica tem de recusar).
  const ncmExcecao = (codigo: string): string[] =>
    t.excecoesNcmAplicavel
      .filter((e) =>
        t.ncmAplicavel.some(
          (a) => a.id === e.ncmAplicavelId && idsDoCodigo(codigo).includes(a.classificacaoId),
        ),
      )
      .flatMap((e) => completar(e.ncm, ncms) ?? []);

  // cClassTrib que cada documento admite (TIPO_DFE_CLASSIFICACAO): fora dele o item cai em VSN-022 e não calcula.
  const admissiveis = (tpDoc: number): string[] => {
    const ids = new Set(t.tiposDfe.filter((d) => d.tipo === tpDoc).map((d) => d.id));
    const cls = new Set(
      t.tiposDfeClassificacao.filter((v) => ids.has(v.tipoDfeId)).map((v) => v.classificacaoId),
    );
    return [...new Set(classesCbs.filter((c) => cls.has(c.id)).map((c) => c.codigo))];
  };
  const admissiveisPorDoc = new Map(tpDocsTabela.map((d) => [d, admissiveis(d)] as const));
  const classeDoDoc = (tpDoc: number): string => {
    const l = admissiveisPorDoc.get(tpDoc) ?? [];
    return l.length > 0 && chance(0.85) ? pick(l) : pick(codigosCbs);
  };

  const numero = (i: number) => i + 1;
  const aliquota = (): string => (chance(0.03) ? pick(ALIQUOTAS_INVALIDAS) : pick(ALIQUOTAS));
  const par = (p = 0.97) => {
    const r: { pCBSSN?: string; pIBSSN?: string } = {};
    if (chance(p)) r.pCBSSN = aliquota();
    if (chance(p)) r.pIBSSN = aliquota();
    return r;
  };
  const linhaAleatoria = (sublimite?: boolean, fatorR?: boolean | null) => {
    const anexo = (comIss: boolean) => {
      if (chance(0.08)) return undefined;
      const a: {
        pCBSSN?: string;
        pIBSSN?: string;
        semRedistribuicaoISS?: { pCBSSN?: string; pIBSSN?: string };
      } = par();
      if (comIss && chance(0.6)) a.semRedistribuicaoISS = par();
      return a;
    };
    return {
      fatorR: fatorR === undefined ? pick([true, false, null, undefined]) : fatorR,
      impedimentoSublimite:
        sublimite === undefined ? pick([true, false, undefined, null]) : sublimite,
      anexoI: anexo(false),
      anexoII: anexo(false),
      anexoIII: anexo(true),
      anexoIV: anexo(true),
      anexoV: anexo(true),
    };
  };
  /** A linha boa: todos os pares, sempre. */
  const linhaCompleta = (fatorR: boolean | null, sublimite = false) => ({
    fatorR,
    impedimentoSublimite: sublimite,
    anexoI: { pCBSSN: "1.1612", pIBSSN: "0.0129" },
    anexoII: { pCBSSN: "1.9", pIBSSN: "0.02" },
    anexoIII: {
      pCBSSN: "2.3874",
      pIBSSN: "0.0263",
      semRedistribuicaoISS: { pCBSSN: "2.1", pIBSSN: "0.0241" },
    },
    anexoIV: {
      pCBSSN: "3.0123",
      pIBSSN: "0.0331",
      semRedistribuicaoISS: { pCBSSN: "2.5", pIBSSN: "0.0277" },
    },
    anexoV: {
      pCBSSN: "4.4412",
      pIBSSN: "0.049",
      semRedistribuicaoISS: { pCBSSN: "3.9", pIBSSN: "0.0431" },
    },
  });

  /** Fatos do regime que SN_PLENO calcula (a combinação mais comum), por vocabulário. */
  const regimePleno = (tpDoc: number): Partial<OperacaoSimples> =>
    vocabularioDe(tpDoc) === "NFSE"
      ? { opSimpNac: "3", regApIBSCBSSN: "1", regApTribSN: "1" }
      : { CRT: "1" };
  const regimesValidos = (tpDoc: number): Partial<OperacaoSimples>[] => {
    if (vocabularioDe(tpDoc) === "NFSE") {
      const l: Partial<OperacaoSimples>[] = [];
      for (const o of ["1", "2", "3", "4"]) {
        for (const a of [undefined, "1", "2", "3"]) {
          for (const b of [undefined, "1", "2", "3"]) {
            l.push({ opSimpNac: o, regApIBSCBSSN: a, regApTribSN: b });
          }
        }
      }
      return l;
    }
    const l: Partial<OperacaoSimples>[] = [];
    for (const crt of ["1", "2", "3", "4"])
      for (const r of [undefined, "1", "2"]) l.push({ CRT: crt, tpRegimeIBSCBS: r });
    return l;
  };
  /** Item padrão que calcula: classificação com tpRBSN 1 (mercado interno) e uma atividade boa. */
  const classeTipo1 = porTpRbsn.get(1) ?? [];
  const itemBase = (tpDoc: number, i = 0): ItemSimples => {
    const nfse = vocabularioDe(tpDoc) === "NFSE";
    const item: ItemSimples = {
      numero: numero(i),
      cAtivSN: nfse ? "07" : "01",
      cClassTrib: "000001",
      baseCalculo: "1000.00",
      valorImpostoSeletivo: nfse ? undefined : "0.00",
    };
    if (nfse) {
      item.tribISSQN = "1";
      item.tpRetISSQN = "1";
    }
    return item;
  };

  // ── A. Regime × documento × data, um item padrão ──────────────────────────
  const docsA = [...tpDocsTabela, 999];
  for (const tpDoc of docsA) {
    for (const data of DATAS) {
      const combos = calculam.includes(tpDoc) ? regimesValidos(tpDoc) : [regimePleno(55)];
      for (const combo of combos) {
        op(
          {
            data,
            tpDoc: String(tpDoc),
            ...combo,
            aliquotasEfetivas: linhaCompleta(chance(0.5), chance(0.2)),
          },
          [itemBase(tpDoc)],
        );
      }
    }
  }
  // Documento e data mal formados.
  for (const tpDoc of [
    undefined,
    null,
    "",
    " ",
    "abc",
    "5 5",
    "055",
    "+55",
    "1.0",
    "99999999999",
  ]) {
    for (const data of [
      undefined,
      "",
      "2027-02-30",
      "27-01-01",
      "2027-1-1",
      " 2027-06-15 ",
      "2027-06-15",
      "2028-02-29",
      "2027-02-29",
      "2100-02-29",
      "2000-02-29",
      "2027-04-31",
      "2027-13-01",
      "2027-00-10",
      "2027-06-00",
    ]) {
      op({ data, tpDoc, CRT: "1", aliquotasEfetivas: linhaCompleta(null) }, [itemBase(55)]);
    }
  }
  // Campos globais ausentes ou inválidos.
  for (const base of [
    { id: undefined },
    { id: " " },
    { versao: undefined },
    { versao: "" },
  ] as Partial<OperacaoSimples>[]) {
    casos.push({
      tipo: "calculo",
      operacao: {
        id: "x",
        versao: "1",
        data: "2027-06-15",
        tpDoc: "55",
        CRT: "1",
        aliquotasEfetivas: linhaCompleta(null),
        itens: [itemBase(55)],
        ...base,
      },
    });
  }
  for (const tpEnteGov of ["0", "5", "x", "-1", " 2 ", "2.0"]) {
    op(
      {
        data: "2027-06-15",
        tpDoc: "55",
        CRT: "1",
        tpEnteGov,
        aliquotasEfetivas: linhaCompleta(null),
      },
      [itemBase(55)],
    );
  }
  op({ data: "2027-06-15", tpDoc: "55", CRT: "1", aliquotasEfetivas: linhaCompleta(null) }, []);
  casos.push({
    tipo: "calculo",
    operacao: {
      id: "n",
      versao: "1",
      data: "2027-06-15",
      tpDoc: "55",
      CRT: "1",
      aliquotasEfetivas: linhaCompleta(null),
    },
  });
  op({ data: "2027-06-15", tpDoc: "55", CRT: "1", aliquotasEfetivas: linhaCompleta(null) }, [
    null,
    itemBase(55, 1),
  ]);
  // CRT e tpRegimeIBSCBS inválidos.
  for (const CRT of [undefined, "", "0", "5", "x", " 1 ", "1.5"]) {
    for (const tpRegimeIBSCBS of [undefined, "0", "3", "x", "1", "2"]) {
      op(
        {
          data: "2027-06-15",
          tpDoc: "55",
          CRT,
          tpRegimeIBSCBS,
          aliquotasEfetivas: linhaCompleta(null),
        },
        [itemBase(55)],
      );
    }
  }
  // Campos NFS-e inválidos e campos de outro vocabulário.
  for (const opSimpNac of [undefined, "0", "5", "x", "1", "2", "3", "4"]) {
    for (const regApIBSCBSSN of [undefined, "0", "4", "1", "2", "3"]) {
      for (const regApTribSN of [undefined, "x", "1", "2", "3"]) {
        op(
          {
            data: "2027-06-15",
            tpDoc: "91",
            opSimpNac,
            regApIBSCBSSN,
            regApTribSN,
            aliquotasEfetivas: linhaCompleta(null),
          },
          [itemBase(91)],
        );
      }
    }
  }
  op(
    {
      data: "2027-06-15",
      tpDoc: "91",
      opSimpNac: "3",
      regApIBSCBSSN: "1",
      regApTribSN: "1",
      CRT: "1",
      tpRegimeIBSCBS: "2",
      aliquotasEfetivas: linhaCompleta(null),
    },
    [itemBase(91)],
  );
  op(
    {
      data: "2027-06-15",
      tpDoc: "55",
      CRT: "1",
      opSimpNac: "3",
      regApIBSCBSSN: "1",
      regApTribSN: "1",
      aliquotasEfetivas: linhaCompleta(null),
    },
    [itemBase(55)],
  );
  // Mais itens do que a NFS-e admite.
  op(
    { data: "2027-06-15", tpDoc: "91", ...regimePleno(91), aliquotasEfetivas: linhaCompleta(null) },
    [itemBase(91, 0), itemBase(91, 1)],
  );

  // ── B. Compra governamental: ente × data × regime ─────────────────────────
  for (const data of DATAS) {
    for (const tpEnteGov of [undefined, "1", "2", "3", "4"]) {
      for (const tpDoc of [55, 91]) {
        for (const combo of regimesValidos(tpDoc).filter(() => chance(0.5))) {
          op(
            {
              data,
              tpDoc: String(tpDoc),
              ...combo,
              tpEnteGov,
              aliquotasEfetivas: linhaCompleta(chance(0.5), chance(0.2)),
            },
            [itemBase(tpDoc), { ...itemBase(tpDoc, 1), cAtivSN: "09" }],
          );
        }
      }
    }
  }

  // ── C. Atividade × documento × classificação (por tpRBSN) × linha ─────────
  const atividades = [
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
    "11",
    "12",
    "13",
    "14",
    "90",
    "99",
    "7",
    "7 ",
    " 07",
    "",
    "0",
    "007",
  ];
  const classesPorTipo = (tpDoc: number): string[] => {
    const adm = new Set(admissiveisPorDoc.get(tpDoc) ?? []);
    return [...porTpRbsn.entries()].flatMap(([, cods]) => [
      ...cods.filter((c) => adm.has(c)).slice(0, 3),
      ...cods.filter((c) => !adm.has(c)).slice(0, 1),
    ]);
  };
  for (const tpDoc of calculam) {
    for (const cAtivSN of atividades) {
      for (const cClassTrib of classesPorTipo(tpDoc)) {
        for (const data of ["2027-06-15", "2029-01-01"]) {
          const nfse = vocabularioDe(tpDoc) === "NFSE";
          op(
            {
              data,
              tpDoc: String(tpDoc),
              ...regimePleno(tpDoc),
              aliquotasEfetivas: linhaCompleta(chance(0.5)),
            },
            [
              {
                numero: 1,
                cAtivSN,
                cClassTrib,
                baseCalculo: pick(BASES),
                valorImpostoSeletivo: nfse ? undefined : pick(["0.00", "0.00", "15.00"]),
                ...(nfse ? { tribISSQN: "1", tpRetISSQN: "1" } : {}),
              },
            ],
          );
        }
      }
    }
  }
  // Cada atividade × regime × tpRBSN com vocabulário completo, linha aleatória (pares ausentes e inválidos).
  for (let i = 0; i < 6000; i++) {
    const tpDoc = pick(calculam);
    const combo = pick(regimesValidos(tpDoc));
    const n = 1 + Math.floor(rnd() * 3);
    const nfse = vocabularioDe(tpDoc) === "NFSE";
    const itens = Array.from({ length: n }, (_, k): ItemSimples => {
      const item: ItemSimples = {
        numero: chance(0.03) ? null : chance(0.05) ? 1 : k + 1,
        cAtivSN: chance(0.05) ? pick(["99", "", null, "7", " 12 "]) : pick(atividades.slice(0, 15)),
        cClassTrib: chance(0.04)
          ? pick([undefined, "", "999999", " 000001 ", "abc"])
          : classeDoDoc(tpDoc),
        baseCalculo: chance(0.05) ? pick(BASES_INVALIDAS) : pick(BASES),
        valorImpostoSeletivo:
          nfse && chance(0.9) ? undefined : chance(0.06) ? pick(IS_VALORES) : "0.00",
      };
      if (nfse || chance(0.1)) {
        item.tribISSQN = chance(0.1)
          ? pick(["x", "0", "5", undefined])
          : pick(["1", "1", "2", "3", "4", undefined]);
        item.tpRetISSQN = chance(0.1) ? pick(["x", "0", "4"]) : pick(["1", "2", "3", undefined]);
        item.tpBM = chance(0.15) ? pick(["1", "2", "3", "4", "x", "0"]) : undefined;
      }
      return item;
    });
    op(
      {
        data: pick(DATAS),
        tpDoc: String(tpDoc),
        ...combo,
        tpEnteGov: chance(0.2) ? pick(["1", "2", "3", "4"]) : undefined,
        aliquotasEfetivas: chance(0.03) ? null : linhaAleatoria(),
      },
      itens,
    );
  }

  // ── D. NFS-e: o ISS decide o par de alíquotas ─────────────────────────────
  const atividadesIss = t.atividades
    .filter((a) => a.issNoSimples || a.admiteBeneficioMunicipal)
    .map((a) => a.cAtivSN);
  for (const cAtivSN of [...atividadesIss, "01", "09", "90"]) {
    for (const tribISSQN of [undefined, "1", "2", "3", "4"]) {
      for (const tpRetISSQN of [undefined, "1", "2", "3"]) {
        for (const tpBM of [undefined, "1", "2", "3", "4"]) {
          for (const regApTribSN of ["1", "2", "3"]) {
            for (const sublimite of [false, true]) {
              if (!chance(0.35)) continue;
              const linha = linhaCompleta(chance(0.5), sublimite);
              if (chance(0.3)) {
                linha.anexoIII = { pCBSSN: "2.3874", pIBSSN: "0.0263" } as typeof linha.anexoIII;
              }
              op(
                {
                  data: "2027-06-15",
                  tpDoc: "91",
                  opSimpNac: pick(["3", "4"]),
                  regApIBSCBSSN: pick(["1", "2"]),
                  regApTribSN,
                  aliquotasEfetivas: linha,
                },
                [
                  {
                    numero: 1,
                    cAtivSN,
                    cClassTrib: "000001",
                    baseCalculo: "1000.00",
                    tribISSQN,
                    tpRetISSQN,
                    tpBM,
                  },
                ],
              );
            }
          }
        }
      }
    }
  }
  // Documentos com CRT ignoram os campos do ISS, com aviso.
  for (const cAtivSN of ["07", "12", "01"]) {
    op({ data: "2027-06-15", tpDoc: "55", CRT: "1", aliquotasEfetivas: linhaCompleta(false) }, [
      {
        numero: 1,
        cAtivSN,
        cClassTrib: "000001",
        baseCalculo: "10.00",
        valorImpostoSeletivo: "0.00",
        tribISSQN: "2",
        tpRetISSQN: "2",
        tpBM: "1",
      },
    ]);
  }

  // ── E. NCM e NBS contra a classificação e o documento ─────────────────────
  const docsNomenclatura = calculam.filter((n) => [55, 65, 91, 57, 67].includes(n));
  const comNcm = codigosCbs.filter((c) => ncmDe(c).length > 0);
  const comNbs = codigosCbs.filter((c) => nbsDe(c).length > 0);
  for (const cClassTrib of codigosCbs) {
    const ncmOk = ncmDe(cClassTrib);
    const nbsOk = nbsDe(cClassTrib);
    // Código que existe mas é do anexo de outra classificação: a crítica recusa (VSN-047 e VSN-048).
    const ncmOutro = ncmDe(
      comNcm.find((c) => c !== cClassTrib && !ncmOk.includes(ncmDe(c)[0] ?? "")) ?? "",
    )[0];
    const nbsOutro = nbsDe(
      comNbs.find((c) => c !== cClassTrib && !nbsOk.includes(nbsDe(c)[0] ?? "")) ?? "",
    )[0];
    const excecao = ncmExcecao(cClassTrib);
    for (const tpDoc of docsNomenclatura) {
      // Só o documento que admite a classificação chega à crítica de NCM/NBS; um ou outro caso fora dele fica de controle.
      if (!(admissiveisPorDoc.get(tpDoc) ?? []).includes(cClassTrib) && !chance(0.1)) continue;
      const nfse = vocabularioDe(tpDoc) === "NFSE";
      const variantes: { ncm?: string; nbs?: string }[] = [
        {},
        { ncm: ncmOk[0] },
        { nbs: nbsOk[0] },
        { ncm: ncmOk[0], nbs: nbsOk[0] },
        { ncm: "22030000" },
        { nbs: "114051000" },
        { ncm: "00000000" },
        { ncm: ncmOk[ncmOk.length - 1] },
        { nbs: nbsOk[nbsOk.length - 1] },
        { ncm: excecao[0] },
        { ncm: ncmOutro },
        { nbs: nbsOutro },
        { ncm: "99999999" },
        { nbs: "999999999" },
        { ncm: "123" },
        { ncm: "2203000a" },
        { nbs: "1140510" },
        { ncm: " " },
        { ncm: "", nbs: "" },
      ];
      for (const v of variantes) {
        if (v.ncm === undefined && v.nbs === undefined && !chance(0.5)) continue;
        op(
          {
            data: pick(["2027-06-15", "2028-12-31", "2033-01-01"]),
            tpDoc: String(tpDoc),
            ...regimePleno(tpDoc),
            aliquotasEfetivas: linhaCompleta(chance(0.5)),
          },
          [
            {
              ...itemBase(tpDoc),
              cClassTrib,
              cAtivSN: nfse ? "07" : "01",
              ncm: v.ncm,
              nbs: v.nbs,
            },
          ],
        );
      }
    }
  }
  // NCM prefixos de 2 a 8 dígitos presentes no anexo, em todas as datas.
  for (const data of DATAS_CURTAS) {
    for (const cClassTrib of codigosCbs.filter(() => chance(0.5))) {
      for (const ncm of ncmDe(cClassTrib).slice(0, 3)) {
        op({ data, tpDoc: "55", CRT: "1", aliquotasEfetivas: linhaCompleta(null) }, [
          { ...itemBase(55), cClassTrib, ncm },
        ]);
      }
    }
  }

  // ── F. Linha de alíquotas: formatos, ausências e pares ────────────────────
  for (let i = 0; i < 1500; i++) {
    const tpDoc = pick([55, 65, 91]);
    op(
      {
        data: "2027-06-15",
        tpDoc: String(tpDoc),
        ...regimePleno(tpDoc),
        tpEnteGov: chance(0.3) ? pick(["1", "2", "3", "4"]) : undefined,
        aliquotasEfetivas: linhaAleatoria(),
      },
      [
        {
          ...itemBase(tpDoc),
          cAtivSN: pick(["01", "03", "05", "07", "09", "12", "13", "90"]),
          baseCalculo: pick(BASES),
        },
        {
          ...itemBase(tpDoc, 1),
          cAtivSN: pick(["02", "04", "06", "08", "09", "11", "14"]),
          baseCalculo: pick(BASES),
          cClassTrib: classeTipo1.length ? pick(classeTipo1) : "000001",
        },
      ],
    );
  }
  for (const anexo of ANEXOS) {
    for (const campo of ["pCBSSN", "pIBSSN"] as const) {
      for (const valor of ALIQUOTAS_INVALIDAS) {
        const linha: Record<string, unknown> = { ...linhaCompleta(false) };
        const base = linha[`anexo${anexo}`] as Record<string, unknown>;
        linha[`anexo${anexo}`] = {
          ...base,
          [campo]: valor,
          ...(anexo > "II" || ["III", "IV", "V"].includes(anexo)
            ? { semRedistribuicaoISS: { pCBSSN: valor, pIBSSN: valor } }
            : {}),
        };
        op({ data: "2027-06-15", tpDoc: "55", CRT: "1", aliquotasEfetivas: linha as never }, [
          itemBase(55),
        ]);
      }
    }
  }

  // ── F2. Casos de uma só regra, para a bateria não depender do sorteio ──────
  // NFS-e: o Imposto Seletivo não existe (zero e ausente passam; outro valor é VSN-035).
  for (const valorImpostoSeletivo of ["15.00", "0.00", "0", "abc", "-1", ""]) {
    op(
      {
        data: "2027-06-15",
        tpDoc: "91",
        ...regimePleno(91),
        aliquotasEfetivas: linhaCompleta(null),
      },
      [{ ...itemBase(91), valorImpostoSeletivo }],
    );
  }
  // Fator "r": a atividade 09 exige a linha dizer se é Anexo III ou V.
  for (const fatorR of [null, undefined, true, false]) {
    for (const sublimite of [false, true]) {
      op(
        {
          data: "2027-06-15",
          tpDoc: "91",
          ...regimePleno(91),
          aliquotasEfetivas: linhaCompleta(null, sublimite),
        },
        [{ ...itemBase(91), cAtivSN: "09" }],
      );
      op(
        {
          data: "2027-06-15",
          tpDoc: "91",
          ...regimePleno(91),
          aliquotasEfetivas: { ...linhaCompleta(null, sublimite), fatorR },
        },
        [{ ...itemBase(91), cAtivSN: "09" }],
      );
    }
  }
  // tpBM só vale nas atividades 12 e 13; fora do domínio é VSN-038.
  for (const cAtivSN of ["12", "13", "07"]) {
    for (const tpBM of ["x", "0", "5", "", " ", "1", "2", "3", "4"]) {
      for (const tpRetISSQN of ["1", "2", "3"]) {
        op(
          {
            data: "2027-06-15",
            tpDoc: "91",
            ...regimePleno(91),
            aliquotasEfetivas: linhaCompleta(false),
          },
          [{ ...itemBase(91), cAtivSN, tribISSQN: "1", tpRetISSQN, tpBM }],
        );
      }
    }
  }

  // ── G. Consultas de atividades ────────────────────────────────────────────
  const tpDocsConsulta = [undefined, ...tpDocsTabela.map(String), "999", "abc", "-1", " 55 ", ""];
  const classesConsulta = [
    undefined,
    ...codigosCbs.filter((_, i) => i % 6 === 0),
    "999999",
    " 000001 ",
    "",
  ];
  const anexosConsulta: (string[] | undefined)[] = [
    undefined,
    ["I"],
    ["III"],
    ["V"],
    ["I", "II"],
    ["III,V"],
    ["I,II,III,IV,V"],
    ["IV", "V"],
    ["X"],
    ["I,,II"],
    [" I"],
    [" I", " II"],
    ["I, II"],
    [""],
  ];
  for (const data of DATAS) {
    for (const anexos of anexosConsulta) casos.push({ tipo: "atividades", data, anexos });
    for (const tpDoc of tpDocsConsulta) casos.push({ tipo: "atividades", data, tpDoc });
    for (const cClassTrib of classesConsulta) {
      casos.push({
        tipo: "atividades",
        data,
        cClassTrib,
        tpDoc: pick(tpDocsConsulta),
        anexos: pick(anexosConsulta),
      });
    }
    for (const codigo of [...t.atividades.map((a) => a.cAtivSN), "99", "7"]) {
      casos.push({
        tipo: "atividades",
        data,
        codigo,
        tpDoc: pick(tpDocsConsulta),
        cClassTrib: pick(classesConsulta),
      });
    }
  }
  return casos;
}
