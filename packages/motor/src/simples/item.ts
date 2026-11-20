import { decimal, type Valor } from "../decimal.ts";
import { calcularItem, motivoNaoCalculo } from "./calculoItem.ts";
import type { CodigoVsn } from "./codigosVsn.ts";
import {
  atividadeVigente,
  classificacaoAdmitidaNoDocumento,
  classificacaoNaoImplementada,
  classificacoesVigentes,
  tipoReceitaBruta,
  tpDocsDaAtividade,
} from "./consultas.ts";
import {
  type AliquotasItem,
  type AtividadeItem,
  Coletor,
  type Contexto,
  DESCRICAO_FORMATO_VALOR,
  FORMATO_VALOR,
  type ItemProcessado,
} from "./interno.ts";
import {
  ErroNomenclatura,
  FalhaTecnicaNomenclatura,
  validarEstrutural,
  validarPorClassificacao,
} from "./nomenclatura.ts";
import { resolverAliquotas } from "./pares.ts";
import type { TipoReceitaBruta } from "./tabelas.ts";
import type { ItemSimples, ObjetoSimples, ResolucaoAliquotaItem } from "./tipos.ts";
import { informado, type Txt } from "./util.ts";

/** `cAtivSN` como o cálculo usa: sem espaços e, com um só dígito, com zero à esquerda. */
export function normalizarCAtivSN(v: Txt): string | null {
  if (!informado(v)) return null;
  const codigo = v.trim();
  return /^\d$/.test(codigo) ? `0${codigo}` : codigo;
}

export function converterNoFormato(
  valor: string,
  formato: RegExp,
  descricao: string,
  coletor: Coletor,
  campo: string,
  codigo: CodigoVsn,
): Valor | null {
  const texto = valor.trim();
  if (formato.test(texto)) return decimal(texto);
  coletor.erro(
    codigo,
    campo,
    texto.startsWith("-") && formato.test(texto.slice(1))
      ? `O valor não pode ser negativo, recebido: '${valor}'.`
      : `O valor não é um número decimal válido, recebido: '${valor}'. Informe ${descricao}.`,
  );
  return null;
}

export function validarDecimal(
  valor: Txt,
  coletor: Coletor,
  campo: string,
  ausente: CodigoVsn,
  invalido: CodigoVsn,
): Valor | null {
  if (!informado(valor)) {
    coletor.erro(ausente, campo, "O campo é obrigatório e não foi informado.");
    return null;
  }
  return converterNoFormato(
    valor,
    FORMATO_VALOR,
    DESCRICAO_FORMATO_VALOR,
    coletor,
    campo,
    invalido,
  );
}

export function processarItem(item: ItemSimples, index: number, ctx: Contexto): ItemProcessado {
  const t = ctx.tabelas;
  const coletor = new Coletor(index);
  const nObj = item.numero ?? null;
  if (nObj === null) coletor.erro("NUMERO_AUSENTE", "numero", "O número do item é obrigatório.");
  const numeroSaida = nObj ?? index + 1;
  const resolverNaoAvaliado = (): ResolucaoAliquotaItem | null =>
    ctx.linha
      ? {
          numero: nObj,
          cAtivSN: normalizarCAtivSN(item.cAtivSN),
          anexoAplicado: null,
          tipoAliquota: null,
          regraAliquota: null,
          pIBSSN: null,
          pCBSSN: null,
          motivo: "ITEM_NAO_IMPLEMENTADO",
          avisos: [],
        }
      : null;

  // 0. cClassTrib com tratamento ainda não implementado encerra o item.
  if (informado(item.cClassTrib)) {
    const codigo = item.cClassTrib.trim();
    if (classificacaoNaoImplementada(t, codigo, ctx.data)) {
      coletor.naoImplementado(
        "CCLASSTRIB_NAO_IMPLEMENTADO",
        "cClassTrib",
        `A classificação tributária '${codigo}' ainda não possui tratamento implementado no cálculo do Simples Nacional na data '${ctx.data}'. Essa funcionalidade está prevista no roadmap e será disponibilizada em versão futura.`,
      );
      return {
        objeto: { nObj: numeroSaida, estadoItem: coletor.estado, erros: coletor.erros },
        resolucao: resolverNaoAvaliado(),
      };
    }
  }

  const ncmTexto = item.ncm ?? null;
  const ncm =
    ctx.permiteNcmZero && (ncmTexto === "00" || ncmTexto === "00000000") ? null : ncmTexto;
  const nbs = item.nbs ?? null;

  // 1. Base e Imposto Seletivo.
  const baseCalculo = validarDecimal(
    item.baseCalculo,
    coletor,
    "baseCalculo",
    "BASE_AUSENTE",
    "BASE_INVALIDA",
  );

  let estruturaValida = true;
  const registrarNomenclatura = (e: unknown): void => {
    if (e instanceof ErroNomenclatura) {
      let campo = e.campo;
      if (e.codigo === "NOMENCLATURA_INCOMPATIVEL") campo = ncm ? "ncm" : nbs ? "nbs" : null;
      coletor.erro(e.codigo, campo, e.message);
    } else if (e instanceof FalhaTecnicaNomenclatura) {
      coletor.falhaTecnica(e.message);
    } else {
      throw e;
    }
  };
  try {
    validarEstrutural(ncm, nbs, ctx.data, t);
  } catch (e) {
    registrarNomenclatura(e);
    estruturaValida = false;
  }

  let valorIs: Valor | null;
  if (ctx.admiteImpostoSeletivo) {
    valorIs = validarDecimal(
      item.valorImpostoSeletivo,
      coletor,
      "valorImpostoSeletivo",
      "IS_INVALIDO",
      "IS_INVALIDO",
    );
  } else {
    valorIs = null;
    if (informado(item.valorImpostoSeletivo)) {
      const convertido = converterNoFormato(
        item.valorImpostoSeletivo,
        FORMATO_VALOR,
        DESCRICAO_FORMATO_VALOR,
        coletor,
        "valorImpostoSeletivo",
        "IS_INVALIDO",
      );
      if (convertido !== null && !convertido.isZero()) {
        coletor.erro(
          "IS_NAO_ADMITIDO",
          "valorImpostoSeletivo",
          `O documento não tem Imposto Seletivo: o valor deve ser zero ou não ser informado, recebido: '${item.valorImpostoSeletivo}'.`,
        );
      }
    }
  }

  // 2. Tipo de receita bruta pelo cClassTrib.
  const resolucaoClassificacao = resolverTipoReceitaBruta(item.cClassTrib, ctx, coletor);
  const tipoReceita = resolucaoClassificacao?.tipoReceita ?? null;

  if (estruturaValida && !coletor.temErros && resolucaoClassificacao) {
    try {
      validarPorClassificacao(
        ncm,
        nbs,
        ctx.data,
        ctx.siglaDfe,
        resolucaoClassificacao.classificacao,
        t,
      );
    } catch (e) {
      registrarNomenclatura(e);
    }
  }

  // 3. Atividade e alíquotas (só quando o regime calcula tributos).
  const calculaTributos = ctx.regime.calculaTributos;
  let atividade: AtividadeItem = { cAtivSN: null, atividade: null, admissivel: false };
  let aliquotas: AliquotasItem = {
    pIBSSN: null,
    pCBSSN: null,
    naoCalcular: false,
    resolucao: null,
  };
  if (calculaTributos) {
    atividade = validarCAtivSN(item.cAtivSN, tipoReceita, ctx, coletor);
    const aliquotasExigidas =
      atividade.atividade !== null && atividade.admissivel && tipoReceita?.exigeAliquota === true;
    const ibsExigida = aliquotasExigidas && ctx.regime.geraIbs;
    aliquotas = resolverAliquotas(
      item,
      nObj,
      atividade,
      aliquotasExigidas,
      ibsExigida,
      ctx,
      coletor,
    );
  }

  // 4. Erros de validação: não calcula.
  if (coletor.temErros) {
    return {
      objeto: { nObj: numeroSaida, estadoItem: coletor.estado, erros: coletor.erros },
      resolucao: aliquotas.resolucao,
    };
  }

  // 5. Cálculo.
  const motivo = calculaTributos ? motivoNaoCalculo(atividade, aliquotas, ctx) : null;
  if (tipoReceita === null || baseCalculo === null) {
    // Inalcançável: sem erro de validação, a classificação e a base foram resolvidas.
    coletor.falhaTecnica("Item sem tipo de receita bruta ou base de cálculo após a validação");
    return {
      objeto: { nObj: numeroSaida, estadoItem: coletor.estado, erros: coletor.erros },
      resolucao: aliquotas.resolucao,
    };
  }
  const r = calcularItem(
    ctx,
    tipoReceita,
    motivo,
    baseCalculo,
    valorIs,
    aliquotas.pIBSSN,
    aliquotas.pCBSSN,
  );
  const objeto: ObjetoSimples = {
    nObj: numeroSaida,
    estadoItem: r.estadoItem,
    tribCalc: r.tribCalc,
  };
  if (r.motivoEstado) objeto.motivoEstado = r.motivoEstado;
  return { objeto, resolucao: aliquotas.resolucao };
}

export function resolverTipoReceitaBruta(
  cClassTrib: Txt,
  ctx: Contexto,
  coletor: Coletor,
): { classificacao: { id: number; codigo: string }; tipoReceita: TipoReceitaBruta | null } | null {
  if (!informado(cClassTrib)) {
    coletor.erro(
      "CCLASSTRIB_AUSENTE",
      "cClassTrib",
      "O código de classificação tributária (cClassTrib) é obrigatório e não foi informado.",
    );
    return null;
  }
  const codigo = cClassTrib.trim();
  const vigentes = classificacoesVigentes(ctx.tabelas, codigo, ctx.data);
  const classificacao = vigentes[0];
  if (!classificacao) {
    coletor.erro(
      "CCLASSTRIB_DESCONHECIDO",
      "cClassTrib",
      `O cClassTrib '${codigo}' não existe ou não está vigente na data '${ctx.data}': o tpRBSN não pôde ser determinado.`,
    );
    return null;
  }
  if (!classificacaoAdmitidaNoDocumento(ctx.tabelas, codigo, ctx.tpDoc, ctx.data)) {
    coletor.erro(
      "CCLASSTRIB_INCOMPATIVEL_TPDOC",
      "cClassTrib",
      `O cClassTrib '${codigo}' não é admissível para o tipo de documento fiscal ${ctx.tpDoc}.`,
    );
    return null;
  }
  const tpRBSN = classificacao.tpRBSN;
  const tipoReceita =
    tpRBSN === null ? undefined : tipoReceitaBruta(ctx.tabelas, tpRBSN, ctx.vocabulario, ctx.data);
  if (!tipoReceita) {
    coletor.erro(
      "PARAMETRIZACAO_INDISPONIVEL",
      "cClassTrib",
      `Não há parametrização de efeito vigente para o tipo de receita bruta tpRBSN=${tpRBSN} na data '${ctx.data}'.`,
    );
  }
  return { classificacao, tipoReceita: tipoReceita ?? null };
}

export function validarCAtivSN(
  cAtivSN: Txt,
  tipoReceita: TipoReceitaBruta | null,
  ctx: Contexto,
  coletor: Coletor,
): AtividadeItem {
  const codigo = normalizarCAtivSN(cAtivSN);
  if (codigo === null) return { cAtivSN: null, atividade: null, admissivel: false };
  const atividade = atividadeVigente(ctx.tabelas, codigo, ctx.data);
  if (!atividade) return { cAtivSN: codigo, atividade: null, admissivel: false };
  if (!tpDocsDaAtividade(ctx.tabelas, atividade.id, ctx.data).includes(ctx.tpDoc)) {
    return { cAtivSN: codigo, atividade, admissivel: false };
  }
  if (atividade.naoTributavel && tipoReceita?.vedadoNaoTributavel) {
    coletor.erro(
      "CATIVSN_INCOMPATIVEL_CCLASSTRIB",
      "cAtivSN",
      `O código de atividade '${codigo}' (Operações não Tributáveis) é incompatível com cClassTrib de tpRBSN=${tipoReceita.codigo}.`,
    );
  }
  return { cAtivSN: codigo, atividade, admissivel: true };
}
