import type { TabelasCbsIbs } from "../src/index.ts";
import type { Caso, EntradaCaso } from "./comparar.ts";
import type { Nomenclaturas } from "./tabelas.ts";

const DATAS = ["2026-06-15", "2027-03-10"] as const;
const TIPOS_SUPORTADOS = [
  "Padrão",
  "Uniforme nacional (referência)",
  "Uniforme setorial",
  "Fixa",
  "Sem alíquota",
];
const TIPOS_ADVALOREM = ["Fixa", "Uniforme setorial"];
const NCM_APLICAVEL = new Set(["NFSE", "NFE", "NFCE"]);
const NBS_APLICAVEL = new Set(["NFSE"]);
const TRIO = new Set(["NFE", "NFCE", "NFSE"]);
const EXCECAO = new Set(["200038", "515001"]);
const CHAVES = new Set([
  "NFEABI",
  "NFE",
  "NFCE",
  "CTE",
  "CTEOS",
  "CTESIMPLIFICADO",
  "BPE",
  "BPETA",
  "BPETM",
  "NF3E",
  "NFSE",
  "NFSEVIA",
  "NFCOM",
  "DERE",
  "DIR",
  "DUIMP",
  "NFAG",
  "NFGAS",
]);

const entre = (v: { inicioVigencia: string; fimVigencia: string | null }, d: string) =>
  v.inicioVigencia <= d && (v.fimVigencia === null || v.fimVigencia >= d);

const normalizar = (sigla: string) => sigla.toUpperCase().replace(/[\s\-_]/g, "");

type Classificacao = TabelasCbsIbs["classificacoes"][number];
type Tratamento = TabelasCbsIbs["tratamentos"][number];
type Tipo = NonNullable<TabelasCbsIbs["tiposDfe"]>[number];

/**
 * Casos com `tpDoc`: o JAR passa a exigir o vínculo da classificação com o documento e troca
 * a crítica de NCM/NBS pela nomenclatura dirigida por ele. A escolha da nomenclatura repete
 * a regra do JAR aqui, de propósito, para a bateria acusar se o motor divergir.
 */
export function casosTipoDocumento(t: TabelasCbsIbs, n: Nomenclaturas): Caso[] {
  const tipos = (t.tiposDfe ?? []).filter((tipo) => entre(tipo, DATAS[0]));
  if (tipos.length === 0) return [];
  const casos: Caso[] = [];
  const push = (id: string, entrada: EntradaCaso) => casos.push({ id, entrada });

  const situacaoDe = (id: number) => t.situacoes.find((s) => s.id === id);
  const tratamentoDe = (id: number, data: string) => {
    const vinculo = t.tratamentosClassificacoes.find(
      (v) => v.classificacaoId === id && entre(v, data),
    );
    return t.tratamentos.find((x) => x.id === vinculo?.tratamentoId);
  };
  const dados = (c: Classificacao, data: string) => {
    const situacao = situacaoDe(c.situacaoId);
    const tr = tratamentoDe(c.id, data);
    return entre(c, data) && situacao && entre(situacao, data) && tr ? { situacao, tr } : undefined;
  };
  const monofasico = (c: Classificacao) =>
    c.inGrupoMonofasiaPadrao ||
    c.inGrupoMonofasiaReten ||
    c.inGrupoMonofasiaRet ||
    c.inGrupoMonofasiaDiferimento;
  const tabelasCompletas = (c: Classificacao, tr: Tratamento, data: string) => {
    const situacao = situacaoDe(c.situacaoId);
    if (!situacao) return false;
    return [2, 3, 4].every(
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
  };
  const calculavel = (c: Classificacao, data: string) => {
    const d = dados(c, data);
    return (
      d?.situacao.inGrupoIbsCbs &&
      TIPOS_SUPORTADOS.includes(c.tipoAliquota) &&
      !monofasico(c) &&
      !d.tr.possuiAjuste &&
      !d.tr.possuiMonofasia &&
      !d.tr.exigeGrupoDesoneracao &&
      !d.tr.incompativelComSuspensao &&
      tabelasCompletas(c, d.tr, data)
    );
  };
  const vinculado = (classificacaoId: number, tipo: Tipo, data: string) =>
    (t.tiposDfeClassificacao ?? []).some(
      (v) => v.classificacaoId === classificacaoId && v.tipoDfeId === tipo.id && entre(v, data),
    );
  const chaveDe = (tipo: Tipo) => {
    const chave = normalizar(tipo.sigla);
    return CHAVES.has(chave) ? chave : undefined;
  };

  const ncms8 = n.ncms.filter(
    (x) => entre(x, DATAS[0]) && !n.ncmComImpostoSeletivo.includes(x.codigo),
  );
  const nbs9 = n.nbs.filter((x) => entre(x, DATAS[0]) && x.codigo.length === 9);
  const ncmLivre = ncms8[0]?.codigo;
  const nbsLivre = nbs9[0]?.codigo;
  type Linha = {
    id: number;
    codigo: string;
    inicioVigencia: string;
    fimVigencia: string | null;
  };
  type Excecao = Linha & { linhaId: number };
  const aceito = new Map<string, string | undefined>();
  const primeiroAceito = (
    chave: string,
    data: string,
    linhas: Linha[],
    excecoes: Excecao[],
    lista: string[],
  ) => {
    if (aceito.has(chave)) return aceito.get(chave);
    const cobre = (prefixo: string, codigo: string) => codigo.startsWith(prefixo);
    const prefixos = [...new Set(linhas.filter((l) => entre(l, data)).map((l) => l.codigo))];
    const valor = lista.find((codigo) => {
      if (!prefixos.some((p) => cobre(p, codigo))) return false;
      const vigentes = linhas.filter((l) => entre(l, data) && cobre(l.codigo, codigo));
      const excecaoVigente = (linhaId: number) =>
        excecoes.some((e) => e.linhaId === linhaId && entre(e, data) && cobre(e.codigo, codigo));
      // A exceção vigente não exige vigência do vínculo pai, como a consulta do JAR.
      const atingido = linhas.some((l) => cobre(l.codigo, codigo) && excecaoVigente(l.id));
      const livre = vigentes.some((l) => !excecaoVigente(l.id));
      return vigentes.length > 0 && !(atingido && !livre);
    });
    aceito.set(chave, valor);
    return valor;
  };
  const excecoesNcm: Excecao[] = n.excecoesNcm.map((e) => ({
    id: e.ncmAplicavelId,
    codigo: e.ncm,
    linhaId: e.ncmAplicavelId,
    inicioVigencia: e.inicioVigencia,
    fimVigencia: e.fimVigencia,
  }));
  const excecoesNbs: Excecao[] = n.excecoesNbs.map((e) => ({
    id: e.nbsAplicavelId,
    codigo: e.nbs,
    linhaId: e.nbsAplicavelId,
    inicioVigencia: e.inicioVigencia,
    fimVigencia: e.fimVigencia,
  }));
  const ncmDoAnexo = (id: number, data: string) =>
    primeiroAceito(
      `ncm|${id}|${data}`,
      data,
      n.ncmAplicavel
        .filter((a) => a.classificacaoId === id)
        .map((a) => ({ ...a, id: a.id, codigo: a.ncm })),
      excecoesNcm,
      ncms8.map((x) => x.codigo),
    );
  const nbsDoAnexo = (id: number, data: string) =>
    primeiroAceito(
      `nbs|${id}|${data}`,
      data,
      n.nbsAplicavel
        .filter((a) => a.classificacaoId === id)
        .map((a) => ({
          id: a.id,
          codigo: a.nbs,
          inicioVigencia: a.inicioVigencia,
          fimVigencia: a.fimVigencia,
        })),
      excecoesNbs,
      nbs9.map((x) => x.codigo),
    );

  const resultado = (chave: string, c: Classificacao, data: string) => {
    const compativel = (t.tiposDfeClassificacao ?? []).some((v) => {
      if (v.classificacaoId !== c.id || !entre(v, data)) return false;
      const tipo = t.tiposDfe?.find((x) => x.id === v.tipoDfeId);
      return tipo !== undefined && normalizar(tipo.sigla) === chave;
    });
    if (!compativel) return "SEM";
    if (EXCECAO.has(c.codigo)) {
      if (chave === "NFE" || chave === "NFCE") return "EXCECAO_NCM";
      if (chave === "NFSE") return "EXCECAO_NBS";
      return "SEM";
    }
    const temNcm = n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data));
    const temNbs = n.nbsAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data));
    if (NCM_APLICAVEL.has(chave) && !NBS_APLICAVEL.has(chave)) return temNcm ? "NCM" : "SEM";
    if (NBS_APLICAVEL.has(chave)) {
      if (temNcm && temNbs) return "MISTO";
      if (temNcm) return "NCM";
      if (temNbs) return "NBS";
      return "SEM";
    }
    return "SEM";
  };

  const nomes = (chave: string, c: Classificacao, data: string) => {
    const modo = resultado(chave, c, data);
    const ncmAnexo = ncmDoAnexo(c.id, data);
    const nbsAnexo = nbsDoAnexo(c.id, data);
    if (modo === "NCM" || modo === "EXCECAO_NCM") return ncmAnexo ? { ncm: ncmAnexo } : undefined;
    if (modo === "NBS" || modo === "EXCECAO_NBS") return nbsAnexo ? { nbs: nbsAnexo } : undefined;
    if (modo === "MISTO") {
      if (ncmAnexo) return { ncm: ncmAnexo };
      if (nbsAnexo) return { nbs: nbsAnexo };
      return undefined;
    }
    if (TRIO.has(chave)) {
      if (chave === "NFSE") return nbsLivre ? { nbs: nbsLivre } : {};
      return ncmLivre ? { ncm: ncmLivre } : {};
    }
    const temNcm = n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data));
    const temNbs = n.nbsAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data));
    if (temNcm) return ncmAnexo ? { ncm: ncmAnexo } : undefined;
    if (temNbs) return nbsAnexo ? { nbs: nbsAnexo } : undefined;
    return ncmLivre ? { ncm: ncmLivre } : {};
  };

  const entradaDe = (
    c: Classificacao,
    data: string,
    extra: Partial<EntradaCaso>,
  ): EntradaCaso | undefined => {
    const d = dados(c, data);
    if (!d) return undefined;
    const nominais =
      data >= "2027-01-01" && d.situacao.inGrupoIbsCbs
        ? { cbs: "8.8", ibsEstadual: "0.1", ibsMunicipal: "0.05" }
        : undefined;
    return {
      cst: d.situacao.codigo,
      cClassTrib: c.codigo,
      data,
      baseCalculo: "1234.56",
      quantidade: "1",
      aliquotasNominais: nominais,
      ...extra,
    };
  };

  const porTipo = (lista: Classificacao[]) => {
    const saiu: Classificacao[] = [];
    for (const tipoAliquota of TIPOS_SUPORTADOS) {
      const c = lista.find((x) => x.tipoAliquota === tipoAliquota);
      if (c) saiu.push(c);
      if (saiu.length >= 3) break;
    }
    return saiu.length > 0 ? saiu : lista.slice(0, 3);
  };

  const tratados = tipos.filter((tipo) => tipo.possuiTratamento && chaveDe(tipo));
  for (const tipo of tratados) {
    const chave = chaveDe(tipo);
    if (!chave) continue;
    for (const data of DATAS) {
      const ligadas = t.classificacoes.filter(
        (c) => calculavel(c, data) && vinculado(c.id, tipo, data),
      );
      for (const c of porTipo(ligadas)) {
        const nome = nomes(chave, c, data);
        const entrada = nome && entradaDe(c, data, { tpDoc: tipo.tipo, ...nome });
        if (entrada) push(`tpdoc-${tipo.tipo}-${c.codigo}-${data}`, entrada);
      }
      const soltas = t.classificacoes.filter(
        (c) => calculavel(c, data) && !vinculado(c.id, tipo, data),
      );
      for (const c of porTipo(soltas).slice(0, 4)) {
        const nome = nomes(chave, c, data);
        const entrada = entradaDe(c, data, { tpDoc: tipo.tipo, ...(nome ?? {}) });
        if (entrada) push(`tpdoc-sem-vinculo-${tipo.tipo}-${c.codigo}-${data}`, entrada);
      }
    }
  }

  const padrao = t.classificacoes.find(
    (c) => calculavel(c, DATAS[0]) && c.tipoAliquota === "Padrão",
  );
  if (padrao && ncmLivre) {
    for (const data of DATAS) {
      for (const tpDoc of [1, 3, 999]) {
        const entrada = entradaDe(padrao, data, { tpDoc, ncm: ncmLivre });
        if (entrada) push(`tpdoc-inexistente-${tpDoc}-${data}`, entrada);
      }
    }
    for (const tipo of tipos.filter((tipo) => !tipo.possuiTratamento)) {
      for (const data of DATAS) {
        const entrada = entradaDe(padrao, data, { tpDoc: tipo.tipo, ncm: ncmLivre });
        if (entrada) push(`tpdoc-sem-tratamento-${tipo.tipo}-${data}`, entrada);
      }
    }
  }

  const suspensoes = t.classificacoes.filter(
    (c) => tratamentoDe(c.id, DATAS[0])?.exigeGrupoDesoneracao,
  );
  for (const tipo of tratados.filter((tipo) => [55, 65, 91].includes(tipo.tipo))) {
    const chave = chaveDe(tipo);
    if (!chave) continue;
    for (const data of DATAS) {
      const suspensao = suspensoes.find(
        (c) => dados(c, data) && vinculado(c.id, tipo, data) && !monofasico(c),
      );
      if (!suspensao) continue;
      const dSusp = dados(suspensao, data);
      if (!dSusp) continue;
      const regularLigada = t.classificacoes.find(
        (c) => calculavel(c, data) && vinculado(c.id, tipo, data),
      );
      if (regularLigada) {
        const dReg = dados(regularLigada, data);
        const nome = nomes(chave, regularLigada, data);
        if (dReg && nome) {
          const entrada = entradaDe(suspensao, data, {
            tpDoc: tipo.tipo,
            ...nome,
            tributacaoRegular: { cst: dReg.situacao.codigo, cClassTrib: regularLigada.codigo },
          });
          if (entrada) push(`tpdoc-suspensao-${tipo.tipo}-${suspensao.codigo}-${data}`, entrada);
        }
      }
      const regularSolta = t.classificacoes.find(
        (c) => calculavel(c, data) && !vinculado(c.id, tipo, data),
      );
      if (regularSolta) {
        const dReg = dados(regularSolta, data);
        const nome = nomes(chave, regularSolta, data);
        if (dReg && nome) {
          const entrada = entradaDe(suspensao, data, {
            tpDoc: tipo.tipo,
            ...nome,
            tributacaoRegular: { cst: dReg.situacao.codigo, cClassTrib: regularSolta.codigo },
          });
          if (entrada)
            push(`tpdoc-suspensao-regular-solta-${tipo.tipo}-${suspensao.codigo}-${data}`, entrada);
        }
      }
    }
  }

  if (nbsLivre && ncmLivre) {
    const nfe = tratados.find((tipo) => tipo.tipo === 55);
    const nfse = tratados.find((tipo) => tipo.tipo === 91);
    const data = DATAS[0];
    if (nfe) {
      const semAnexo = t.classificacoes.find(
        (c) =>
          calculavel(c, data) &&
          vinculado(c.id, nfe, data) &&
          !n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data)),
      );
      if (semAnexo) {
        const entrada = entradaDe(semAnexo, data, { tpDoc: 55, nbs: nbsLivre });
        if (entrada) push("tpdoc-nfe-nbs-incompativel", entrada);
        const zerado = entradaDe(semAnexo, data, { tpDoc: 55, ncm: "00000000" });
        if (zerado) push("tpdoc-nfe-ncm-zero", zerado);
        const curto = entradaDe(semAnexo, data, { tpDoc: 55, ncm: "00" });
        if (curto) push("tpdoc-nfe-ncm-00", curto);
      }
      for (const codigo of ["200038", "515001"]) {
        const c = t.classificacoes.find((x) => x.codigo === codigo && vinculado(x.id, nfe, data));
        if (!c || !dados(c, data)) continue;
        const entrada = entradaDe(c, data, { tpDoc: 55, nbs: nbsLivre });
        if (entrada) push(`tpdoc-nfe-excecao-nbs-${codigo}`, entrada);
      }
    }
    if (nfse) {
      const semAnexo = t.classificacoes.find(
        (c) =>
          calculavel(c, data) &&
          vinculado(c.id, nfse, data) &&
          !n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data)) &&
          !n.nbsAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data)),
      );
      if (semAnexo) {
        const entrada = entradaDe(semAnexo, data, { tpDoc: 91, ncm: ncmLivre });
        if (entrada) push("tpdoc-nfse-ncm-incompativel", entrada);
      }
      const misto = t.classificacoes.find(
        (c) =>
          !EXCECAO.has(c.codigo) &&
          dados(c, data) &&
          vinculado(c.id, nfse, data) &&
          n.ncmAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data)) &&
          n.nbsAplicavel.some((a) => a.classificacaoId === c.id && entre(a, data)) &&
          !tratamentoDe(c.id, data)?.possuiAjuste,
      );
      if (misto) {
        const entrada = entradaDe(misto, data, { tpDoc: 91 });
        if (entrada) push(`tpdoc-nfse-misto-sem-nomenclatura-${misto.codigo}`, entrada);
      }
      for (const codigo of ["200038", "515001"]) {
        const c = t.classificacoes.find((x) => x.codigo === codigo && vinculado(x.id, nfse, data));
        if (!c || !dados(c, data)) continue;
        const entrada = entradaDe(c, data, { tpDoc: 91, ncm: ncmLivre });
        if (entrada) push(`tpdoc-nfse-excecao-ncm-${codigo}`, entrada);
      }
    }
  }

  const is = t.classificacoes.find((c) => {
    const situacao = situacaoDe(c.situacaoId);
    return (
      situacao &&
      entre(c, "2027-03-10") &&
      entre(situacao, "2027-03-10") &&
      t.tributosSituacoes.some(
        (ts) => ts.situacaoId === situacao.id && ts.tributoId === 1 && entre(ts, "2027-03-10"),
      )
    );
  });
  if (is && ncmLivre) {
    const situacaoIs = situacaoDe(is.situacaoId);
    for (const tipo of tratados.filter((tipo) => !["NFE", "NFCE"].includes(chaveDe(tipo) ?? ""))) {
      const chave = chaveDe(tipo);
      if (!chave || !situacaoIs) continue;
      const c = t.classificacoes.find(
        (item) => calculavel(item, "2027-03-10") && vinculado(item.id, tipo, "2027-03-10"),
      );
      if (!c) continue;
      const nome = nomes(chave, c, "2027-03-10");
      const entrada = nome && entradaDe(c, "2027-03-10", { tpDoc: tipo.tipo, ...nome });
      if (!entrada) continue;
      push(`tpdoc-is-nao-admitido-${tipo.tipo}`, {
        ...entrada,
        aliquotasNominais: {
          cbs: "8.8",
          ibsEstadual: "0.1",
          ibsMunicipal: "0.05",
          impostoSeletivo: { adValorem: "10" },
        },
        impostoSeletivo: {
          cst: situacaoIs.codigo,
          cClassTrib: is.codigo,
          baseCalculo: "1234.56",
        },
      });
      if (casos.filter((caso) => caso.id.startsWith("tpdoc-is-nao-admitido")).length >= 3) break;
    }
  }

  return casos;
}
