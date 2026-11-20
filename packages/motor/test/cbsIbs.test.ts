import { describe, expect, it } from "vitest";
import { paraSaida } from "../oraculo/comparar.ts";
import { decimal } from "../src/decimal.ts";
import { avaliar } from "../src/expressao.ts";
import {
  CalculoForaDoEscopo,
  calcularCbsIbs,
  EntradaRecusada,
  RegistroNaoEncontrado,
  type TabelasCbsIbs,
} from "../src/index.ts";

const vig = { inicioVigencia: "2026-01-01", fimVigencia: null };
const tratamento = {
  id: 1,
  expressaoAliquota: "aliquota",
  expressaoAliquotaEfetiva: "aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)",
  expressaoBaseCalculo: "baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado",
  expressaoTributoCalculado: "baseCalculo*aliquotaEfetiva",
  expressaoTributoDevido: "tributoCalculado",
  expressaoPercentualDiferimento: null,
  expressaoValorDiferimento: null,
  exigeGrupoDesoneracao: false,
  incompativelComSuspensao: false,
  possuiPercentualReducao: true,
  possuiAjuste: false,
  possuiMonofasia: false,
};

// Classificações: 200003 (redução de 60%), 200099 (tratamento com ajuste, o JAR também recusa), 221001
// (alíquota fixa, sem grupo de redução), 999001 (alíquotas combinadas, fora do escopo), 400001 (sem
// grupo), 510001 (diferimento de 50%, sintético: o oficial é sempre 100%), 550001 (suspensão),
// 200050 (incompatível com suspensão) e 200060 (monofasia, que o JAR também recusa).
const tabelas: TabelasCbsIbs = {
  tributos: [2, 3, 4].map((id) => ({ id, ...vig })),
  situacoes: [
    { id: 4, codigo: "200", inGrupoIbsCbs: true, inGrupoReducao: true, ...vig },
    { id: 5, codigo: "220", inGrupoIbsCbs: true, inGrupoReducao: false, ...vig },
    { id: 6, codigo: "400", inGrupoIbsCbs: false, inGrupoReducao: false, ...vig },
    { id: 7, codigo: "510", inGrupoIbsCbs: true, inGrupoReducao: false, ...vig },
    { id: 8, codigo: "550", inGrupoIbsCbs: true, inGrupoReducao: false, ...vig },
  ],
  tributosSituacoes: [4, 5, 6, 7, 8].flatMap((situacaoId) =>
    [2, 3, 4].map((tributoId) => ({ situacaoId, tributoId, ...vig })),
  ),
  classificacoes: [
    ["200003", 4, "Padrão"],
    ["200099", 4, "Padrão"],
    ["221001", 5, "Fixa"],
    ["999001", 4, "Alíquotas Combinadas (Ad Valorem e Ad Rem)"],
    ["400001", 6, "Sem alíquota"],
    ["510001", 7, "Padrão"],
    ["550001", 8, "Sem alíquota"],
    ["200050", 4, "Padrão"],
    ["200060", 4, "Padrão"],
  ].map(([codigo, situacaoId, tipoAliquota], i) => ({
    id: i + 1,
    codigo: String(codigo),
    situacaoId: Number(situacaoId),
    tipoAliquota: String(tipoAliquota),
    inGrupoMonofasiaPadrao: codigo === "200060",
    inGrupoMonofasiaReten: false,
    inGrupoMonofasiaRet: false,
    inGrupoMonofasiaDiferimento: false,
    ...vig,
  })),
  tratamentosClassificacoes: [
    { classificacaoId: 1, tratamentoId: 1, ...vig },
    { classificacaoId: 2, tratamentoId: 2, ...vig },
    { classificacaoId: 3, tratamentoId: 3, ...vig },
    { classificacaoId: 4, tratamentoId: 3, ...vig },
    { classificacaoId: 5, tratamentoId: 3, ...vig },
    { classificacaoId: 6, tratamentoId: 4, ...vig },
    { classificacaoId: 7, tratamentoId: 5, ...vig },
    { classificacaoId: 8, tratamentoId: 6, ...vig },
    { classificacaoId: 9, tratamentoId: 3, ...vig },
  ],
  tratamentos: [
    tratamento,
    { ...tratamento, id: 2, possuiAjuste: true },
    { ...tratamento, id: 3, possuiPercentualReducao: false },
    {
      ...tratamento,
      id: 4,
      possuiPercentualReducao: false,
      expressaoPercentualDiferimento: "0.5",
      expressaoValorDiferimento: "tributoCalculado*percentualDiferimento",
    },
    {
      ...tratamento,
      id: 5,
      possuiPercentualReducao: false,
      expressaoAliquota: "0",
      exigeGrupoDesoneracao: true,
    },
    { ...tratamento, id: 6, incompativelComSuspensao: true },
  ],
  percentuaisReducao: [2, 3, 4].map((tributoId) => ({
    classificacaoId: 1,
    tributoId,
    valor: "60.0",
    ...vig,
  })),
  aliquotasReferencia: [
    { tributoId: 2, valor: "0.9", ...vig },
    { tributoId: 3, valor: "0.1", ...vig },
    { tributoId: 4, valor: "0.0", ...vig },
  ],
  // Alíquota fixa de 221001 só em 2026 (CBS 3,285%, IBS estadual 0,365%, municipal 0).
  aliquotasAdValorem: [
    { tributoId: 2, classificacaoId: 3, valor: "3.285", ...vig, fimVigencia: "2026-12-31" },
    { tributoId: 3, classificacaoId: 3, valor: "0.365", ...vig, fimVigencia: "2026-12-31" },
    { tributoId: 4, classificacaoId: 3, valor: "0.0", ...vig, fimVigencia: "2026-12-31" },
  ],
  aliquotasAdValoremProduto: [],
  excecoesAdValoremProduto: [],
  aliquotasAdRemProduto: [],
  excecoesAdRemProduto: [],
  ncms: [],
  redutoresCompraGov: [{ valor: "0.0", ...vig }],
  transferenciasCbs: [
    { valor: "0.0", ...vig, fimVigencia: "2028-12-31" },
    { valor: "10.0", ...vig, inicioVigencia: "2029-01-01", fimVigencia: "2029-12-31" },
  ],
};
const nominais = { cbs: "8.8", ibsEstadual: "10", ibsMunicipal: "5" };

describe("calcularCbsIbs", () => {
  it("aplica a alíquota nominal e a redução de 60% sobre a base", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "1000.00",
        aliquotasNominais: { cbs: "8.8", ibsEstadual: "17", ibsMunicipal: "3" },
      },
      tabelas,
    );
    expect(r && paraSaida(r)).toEqual({
      vBC: "1000.00",
      vIBS: "80.00",
      // 1000 × 8,8% × (1 − 60%)
      cbs: { aliquota: "8.80", pRedAliq: "60.00", pAliqEfet: "3.52", dif: null, valor: "35.20" },
      ibsEstadual: {
        aliquota: "17.00",
        pRedAliq: "60.00",
        pAliqEfet: "6.80",
        dif: null,
        valor: "68.00",
      },
      ibsMunicipal: {
        aliquota: "3.00",
        pRedAliq: "60.00",
        pAliqEfet: "1.20",
        dif: null,
        valor: "12.00",
      },
      compraGov: null,
      tribRegular: null,
      impostoSeletivo: null,
    });
  });

  it("arredonda a alíquota efetiva a 4 casas e é ela que multiplica a base", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "1000000.00",
        aliquotasNominais: { cbs: "8.8123", ibsEstadual: "0", ibsMunicipal: "0" },
      },
      tabelas,
    );
    // 8,8123% × 40% = 3,52492% → publicada 3,5249%; sem a política nova daria 35249.20
    expect(r && paraSaida(r).cbs).toEqual({
      aliquota: "8.8123",
      pRedAliq: "60.00",
      pAliqEfet: "3.5249",
      dif: null,
      valor: "35249.00",
    });
  });

  it("soma o vIBS dos valores já arredondados", () => {
    const r = calcularCbsIbs(
      {
        cst: "200",
        cClassTrib: "200003",
        data: "2027-03-10",
        baseCalculo: "12.00",
        aliquotasNominais: { cbs: "0", ibsEstadual: "0.5", ibsMunicipal: "0.5" },
      },
      tabelas,
    );
    // 12 × 0,5% × 40% = 0,024 → 0,02 cada; antes, o vIBS (0,048) saía 0,05
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "0.04",
      ibsEstadual: { valor: "0.02" },
      ibsMunicipal: { valor: "0.02" },
    });
  });

  it("usa a alíquota de referência das tabelas antes de 2027", () => {
    const r = calcularCbsIbs(
      { cst: "200", cClassTrib: "200003", data: "2026-06-15", baseCalculo: "1000.00" },
      tabelas,
    );
    expect(r?.cbs && paraSaida(r).cbs).toEqual({
      aliquota: "0.90",
      pRedAliq: "60.00",
      pAliqEfet: "0.36",
      dif: null,
      valor: "3.60",
    });
  });

  it("recusa em vez de aproximar o que ainda não foi portado", () => {
    const entrada = { cst: "200", cClassTrib: "200099", data: "2026-06-15", baseCalculo: "10.00" };
    expect(() => calcularCbsIbs(entrada, tabelas)).toThrow(EntradaRecusada);
  });
});

describe("alíquota fixa", () => {
  it("usa a alíquota da tabela por classificação e não cria grupo de redução", () => {
    const r = calcularCbsIbs(
      { cst: "220", cClassTrib: "221001", data: "2026-07-01", baseCalculo: "1000.00" },
      tabelas,
    );
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "3.65",
      cbs: { aliquota: "3.285", pRedAliq: null, pAliqEfet: null, valor: "32.85" },
      ibsEstadual: { aliquota: "0.365", valor: "3.65" },
    });
  });

  it("deixa a alíquota nominal valer mais que a da tabela", () => {
    const r = calcularCbsIbs(
      {
        cst: "220",
        cClassTrib: "221001",
        data: "2027-07-01",
        baseCalculo: "1000.00",
        aliquotasNominais: nominais,
      },
      tabelas,
    );
    expect(r?.cbs && paraSaida(r).cbs).toMatchObject({ aliquota: "8.80", valor: "88.00" });
  });

  it("recusa quando a tabela não tem a alíquota na data", () => {
    const semAliquota = { ...tabelas, aliquotasAdValorem: [] };
    const entrada = { cst: "220", cClassTrib: "221001", data: "2026-07-01", baseCalculo: "1.00" };
    expect(() => calcularCbsIbs(entrada, semAliquota)).toThrow(RegistroNaoEncontrado);
  });

  it("a partir de 2027 recusa a alíquota nominal ausente antes de consultar a tabela", () => {
    const entrada = { cst: "220", cClassTrib: "221001", data: "2027-07-01", baseCalculo: "1.00" };
    expect(() => calcularCbsIbs(entrada, tabelas)).toThrow(EntradaRecusada);
  });
});

describe("compra governamental", () => {
  const entrada = {
    cst: "220",
    cClassTrib: "221001",
    data: "2029-07-01",
    baseCalculo: "1000.00",
    aliquotasNominais: nominais,
  };

  it("Estado comprador: o IBS municipal passa ao Estado e a CBS cede 10% (2029)", () => {
    const r = calcularCbsIbs({ ...entrada, enteGovernamental: "ESTADO" }, tabelas);
    // CBS 8,8 − 10% = 7,92; o Estado fica com a diferença de 23,8 (15,88); o Município com 0
    expect(r && paraSaida(r)).toEqual({
      vBC: "1000.00",
      vIBS: "158.80",
      cbs: { aliquota: "8.80", pRedAliq: "0.00", pAliqEfet: "7.92", dif: null, valor: "79.20" },
      ibsEstadual: {
        aliquota: "10.00",
        pRedAliq: "0.00",
        pAliqEfet: "15.88",
        dif: null,
        valor: "158.80",
      },
      ibsMunicipal: {
        aliquota: "5.00",
        pRedAliq: "0.00",
        pAliqEfet: "0.00",
        dif: null,
        valor: "0.00",
      },
      compraGov: {
        cbs: { aliquota: "8.80", valor: "88.00" },
        ibsEstadual: { aliquota: "10.00", valor: "100.00" },
        ibsMunicipal: { aliquota: "5.00", valor: "50.00" },
      },
      tribRegular: null,
      impostoSeletivo: null,
    });
  });

  it("Município comprador (e consórcio) recebe o que o Estado receberia", () => {
    for (const ente of ["MUNICIPIO", "CONSORCIO_PUBLICO"] as const) {
      const r = calcularCbsIbs({ ...entrada, enteGovernamental: ente }, tabelas);
      expect(r && paraSaida(r)).toMatchObject({
        vIBS: "158.80",
        ibsEstadual: { pAliqEfet: "0.00", dif: null, valor: "0.00" },
        ibsMunicipal: { pAliqEfet: "15.88", dif: null, valor: "158.80" },
      });
    }
  });

  it("União compradora fica com tudo, na CBS", () => {
    const r = calcularCbsIbs({ ...entrada, enteGovernamental: "UNIAO" }, tabelas);
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "0.00",
      cbs: { pAliqEfet: "23.80", dif: null, valor: "238.00" },
    });
  });

  it("antes de 2027 cada ente fica com o seu e o grupo de redução nasce zerado", () => {
    const r = calcularCbsIbs(
      {
        cst: "220",
        cClassTrib: "221001",
        data: "2026-07-01",
        baseCalculo: "1000.00",
        enteGovernamental: "UNIAO",
      },
      tabelas,
    );
    expect(r && paraSaida(r)).toMatchObject({
      cbs: { aliquota: "3.285", pRedAliq: "0.00", pAliqEfet: "3.285", dif: null, valor: "32.85" },
      compraGov: { cbs: { aliquota: "3.285", valor: "32.85" } },
    });
  });

  it("aplica o redutor de compra governamental à alíquota efetiva", () => {
    const comRedutor = { ...tabelas, redutoresCompraGov: [{ valor: "10.0", ...vig }] };
    const r = calcularCbsIbs(
      {
        cst: "220",
        cClassTrib: "221001",
        data: "2026-07-01",
        baseCalculo: "1000.00",
        enteGovernamental: "ESTADO",
      },
      comRedutor,
    );
    // 3,285% × 90% = 2,9565%; 1000 × 2,9565% = 29,565 → 29,56 (HALF_EVEN)
    expect(r?.cbs && paraSaida(r).cbs).toMatchObject({
      pAliqEfet: "2.9565",
      dif: null,
      valor: "29.56",
    });
  });

  it("recusa sem percentual de transferência ou sem redutor vigente", () => {
    const e = { ...entrada, data: "2030-07-01", enteGovernamental: "ESTADO" as const };
    expect(() => calcularCbsIbs(e, tabelas)).toThrow(RegistroNaoEncontrado);
    const semRedutor = { ...tabelas, redutoresCompraGov: [] };
    expect(() => calcularCbsIbs({ ...entrada, enteGovernamental: "ESTADO" }, semRedutor)).toThrow(
      RegistroNaoEncontrado,
    );
  });
});

describe("diferimento", () => {
  const entrada = {
    cst: "510",
    cClassTrib: "510001",
    data: "2027-03-10",
    baseCalculo: "1000.00",
    aliquotasNominais: nominais,
  };

  it("difere o percentual do tributo calculado e devolve o resto como devido", () => {
    const r = calcularCbsIbs(entrada, tabelas);
    // CBS 8,8% de 1000 = 88; diferidos 50% = 44, devidos 44; IBS (10% e 5%): 50 e 25 devidos
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "75.00",
      cbs: {
        aliquota: "8.80",
        pRedAliq: null,
        dif: { pDif: "50.00", vDif: "44.00" },
        valor: "44.00",
      },
      ibsEstadual: { dif: { pDif: "50.00", vDif: "50.00" }, valor: "50.00" },
      ibsMunicipal: { dif: { pDif: "50.00", vDif: "25.00" }, valor: "25.00" },
    });
  });

  it("calcula o vDif sobre o tributo exato, não sobre o arredondado", () => {
    const r = calcularCbsIbs(
      {
        ...entrada,
        baseCalculo: "1.00",
        aliquotasNominais: { cbs: "2.51", ibsEstadual: "0", ibsMunicipal: "0" },
      },
      tabelas,
    );
    // 1,00 × 2,51% = 0,0251 → calculado 0,03; vDif = arred2(0,0251 × 50%) = 0,01 (e não 0,02 sobre o 0,03)
    expect(r?.cbs && paraSaida(r).cbs).toMatchObject({ dif: { vDif: "0.01" }, valor: "0.02" });
  });

  it("publica o pDif com 4 casas e é ele que multiplica o tributo", () => {
    const comPercentualLongo = {
      ...tabelas,
      tratamentos: tabelas.tratamentos.map((t) =>
        t.id === 4 ? { ...t, expressaoPercentualDiferimento: "0.3333555" } : t,
      ),
    };
    const r = calcularCbsIbs(
      {
        ...entrada,
        baseCalculo: "1000000.00",
        aliquotasNominais: { cbs: "10", ibsEstadual: "0", ibsMunicipal: "0" },
      },
      comPercentualLongo,
    );
    // 33,33555% → 33,3356%; 100000,00 × 0,333356 = 33335,60 (sem publicar daria 33335,55)
    expect(r?.cbs && paraSaida(r).cbs.dif).toEqual({ pDif: "33.3356", vDif: "33335.60" });
  });

  it("Estado comprador: vDif e devido saem da alíquota redistribuída", () => {
    const r = calcularCbsIbs(
      { ...entrada, data: "2029-07-01", enteGovernamental: "ESTADO" },
      tabelas,
    );
    // CBS 8,8 − 10% = 7,92 → 79,20, vDif 39,60; o Estado fica com 15,88 → 158,80, vDif 79,40
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "79.40",
      cbs: { pAliqEfet: "7.92", dif: { vDif: "39.60" }, valor: "39.60" },
      ibsEstadual: { pAliqEfet: "15.88", dif: { vDif: "79.40" }, valor: "79.40" },
      ibsMunicipal: { pAliqEfet: "0.00", dif: { vDif: "0.00" }, valor: "0.00" },
      // o detalhe de antes da redistribuição já traz o devido com o diferimento (como o JAR)
      compraGov: { cbs: { aliquota: "8.80", valor: "44.00" } },
    });
  });
});

describe("diferimento com compra governamental antes de 2027", () => {
  it("recalcula o bruto da alíquota: o valor do detalhe já vem com o diferimento", () => {
    const r = calcularCbsIbs(
      {
        cst: "510",
        cClassTrib: "510001",
        data: "2026-07-01",
        baseCalculo: "1234.56",
        enteGovernamental: "UNIAO",
      },
      tabelas,
    );
    // 1234,56 × 0,9% = 11,11; vDif = arred2(11,11104 × 50%) = 5,56; devido = 11,11 − 5,56 = 5,55
    expect(r?.cbs && paraSaida(r).cbs).toMatchObject({ dif: { vDif: "5.56" }, valor: "5.55" });
  });
});

describe("suspensão (tributação regular)", () => {
  const entrada = {
    cst: "550",
    cClassTrib: "550001",
    data: "2027-03-10",
    baseCalculo: "1000.00",
    aliquotasNominais: { cbs: "8.8", ibsEstadual: "17", ibsMunicipal: "3" },
    tributacaoRegular: { cst: "200", cClassTrib: "200003" },
  };

  it("zera o grupo principal e calcula a regular (com a redução dela) em gTribRegular", () => {
    const r = calcularCbsIbs(entrada, tabelas);
    expect(r && paraSaida(r)).toEqual({
      vBC: "1000.00",
      vIBS: "0.00",
      cbs: { aliquota: "0.00", pRedAliq: null, pAliqEfet: null, dif: null, valor: "0.00" },
      ibsEstadual: { aliquota: "0.00", pRedAliq: null, pAliqEfet: null, dif: null, valor: "0.00" },
      ibsMunicipal: { aliquota: "0.00", pRedAliq: null, pAliqEfet: null, dif: null, valor: "0.00" },
      compraGov: null,
      // 1000 × 8,8% × 40% = 35,20; 17% → 68,00; 3% → 12,00
      tribRegular: {
        cst: "200",
        cClassTrib: "200003",
        cbs: { pAliqEfet: "3.52", valor: "35.20" },
        ibsEstadual: { pAliqEfet: "6.80", valor: "68.00" },
        ibsMunicipal: { pAliqEfet: "1.20", valor: "12.00" },
      },
      impostoSeletivo: null,
    });
  });

  it("com ente governamental redistribui a regular, zera o gRed e o gTribCompraGov", () => {
    const r = calcularCbsIbs(
      { ...entrada, data: "2029-07-01", enteGovernamental: "ESTADO" },
      tabelas,
    );
    // regular: CBS 3,52 − 10% = 3,168; o Estado fica com 3,52 + 6,8 + 1,2 − 3,168 = 8,352 (83,52)
    expect(r && paraSaida(r)).toMatchObject({
      vIBS: "0.00",
      cbs: { aliquota: "0.00", pRedAliq: "0.00", pAliqEfet: "0.00", dif: null, valor: "0.00" },
      ibsEstadual: { pRedAliq: "0.00", pAliqEfet: "0.00", dif: null, valor: "0.00" },
      compraGov: {
        cbs: { aliquota: "0.00", valor: "0.00" },
        ibsEstadual: { aliquota: "0.00", valor: "0.00" },
        ibsMunicipal: { aliquota: "0.00", valor: "0.00" },
      },
      tribRegular: {
        cbs: { pAliqEfet: "3.168", valor: "31.68" },
        ibsEstadual: { pAliqEfet: "8.352", valor: "83.52" },
        ibsMunicipal: { pAliqEfet: "0.00", valor: "0.00" },
      },
    });
  });

  it("sem alíquota efetiva arredondada a 4 casas na regular: é ela que multiplica a base", () => {
    const r = calcularCbsIbs(
      {
        ...entrada,
        baseCalculo: "1000000.00",
        aliquotasNominais: { cbs: "8.8123", ibsEstadual: "0", ibsMunicipal: "0" },
      },
      tabelas,
    );
    // 8,8123% × 40% = 3,52492% → 3,5249% → 35249,00 (sem a política nova daria 35249,20)
    expect(r?.tributacaoRegular?.cbs).toMatchObject({ valor: decimal("35249.00") });
  });

  it("recusa sem a tributação regular, com regular incompatível, com ajuste ou monofasia", () => {
    const { tributacaoRegular, ...semRegular } = entrada;
    expect(() => calcularCbsIbs(semRegular, tabelas)).toThrow(EntradaRecusada);
    expect(() =>
      calcularCbsIbs(
        { ...entrada, tributacaoRegular: { cst: "200", cClassTrib: "200050" } },
        tabelas,
      ),
    ).toThrow(EntradaRecusada);
    expect(() =>
      calcularCbsIbs(
        { ...entrada, tributacaoRegular: { cst: "200", cClassTrib: "200099" } },
        tabelas,
      ),
    ).toThrow(EntradaRecusada);
    expect(() =>
      calcularCbsIbs(
        { ...entrada, tributacaoRegular: { cst: "200", cClassTrib: "200060" } },
        tabelas,
      ),
    ).toThrow(CalculoForaDoEscopo);
  });
});

describe("fora do núcleo", () => {
  it("recusa o tipo alíquotas combinadas no núcleo de CBS/IBS", () => {
    const e = { cst: "200", cClassTrib: "999001", data: "2026-06-15", baseCalculo: "10.00" };
    expect(() => calcularCbsIbs(e, tabelas)).toThrow(CalculoForaDoEscopo);
  });

  it("devolve null quando a situação tributária não gera grupo de IBS/CBS", () => {
    const e = { cst: "400", cClassTrib: "400001", data: "2026-06-15", baseCalculo: "10.00" };
    expect(calcularCbsIbs(e, tabelas)).toBeNull();
  });
});

describe("avaliar", () => {
  const v = (x: string) => decimal(x);
  it("respeita precedência e parênteses", () => {
    expect(avaliar("(1+2)*3-4/2", {}).toString()).toBe("7");
  });
  it("não arredonda soma, subtração nem multiplicação", () => {
    expect(avaliar("x*x", { x: v("0.123456789") }).toString()).toBe("0.015241578750190521");
    expect(avaliar("x-0.000000000001", { x: v("0.1") }).toString()).toBe("0.099999999999");
  });
  it("divide com 34 dígitos significativos em HALF_EVEN", () => {
    expect(avaliar("1/3", {}).toString()).toBe("0.3333333333333333333333333333333333");
    expect(avaliar("2/3", {}).toString()).toBe("0.6666666666666666666666666666666667");
  });
  it("rejeita variável desconhecida e divisão por zero", () => {
    expect(() => avaliar("a+1", {})).toThrow(/desconhecida/);
    expect(() => avaliar("1/0", {})).toThrow(/zero/);
  });
});
