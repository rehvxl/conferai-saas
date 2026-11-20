import { calcularCbsIbs, type EntradaCbsIbs, type ResultadoCbsIbs } from "./cbsIbs.ts";
import {
  arredondarAliquotaPublicada,
  arredondarValorFiscal,
  decimal,
  dividirPorCem,
  formatarMoeda,
  type Valor,
  ZERO,
} from "./decimal.ts";
import { EntradaRecusada, RegistroNaoEncontrado } from "./erros.ts";
import { avaliar } from "./expressao.ts";
import type { MemoriaImpostoSeletivo, PassoMemoria } from "./memoria.ts";
import { type Data, type TabelasCbsIbs, type Vigencia, vigenteEm } from "./tabelas.ts";
import { validarEntrada } from "./validacao.ts";

/** Tributo do Imposto Seletivo no banco oficial. Não entra em `TRIBUTO_ID`: aquele mapa é só CBS/IBS. */
const TRIBUTO_IS = 1;

export interface ResultadoImpostoSeletivo {
  cst: string;
  cClassTrib: string;
  baseCalculo: Valor;
  /** Pontos percentuais já publicados (4 casas); `null` quando não há ad valorem. */
  aliquotaAdValorem: Valor | null;
  /** Alíquota por unidade já publicada (4 casas); `null` quando não há ad rem. */
  aliquotaAdRem: Valor | null;
  /** A quantidade da entrada, sem substituir ausência por zero (a conta usa zero; a saída omite). */
  quantidade: Valor | null;
  unidade: string | null;
  /** `vIS` publicado. `null` se o tratamento não tem expressão de tributo devido. */
  valor: Valor | null;
  memoria: MemoriaImpostoSeletivo;
}

export interface ResultadoTributos extends ResultadoCbsIbs {
  impostoSeletivo: ResultadoImpostoSeletivo | null;
}

type Produto = Vigencia & { id: number; ncm: string; tributoId: number; valor: string | null };
type Excecao = Vigencia & { ncm: string; produtoId: number };

/**
 * Cálculo do item como `CalculoTributoService.calcular`: primeiro o Imposto Seletivo, e o `vIS`
 * publicado entra na base de CBS/IBS. Sem grupo de IBS/CBS o resultado é `null` (o IS sozinho não
 * sustenta a resposta, no mesmo critério de `calcularCbsIbs`).
 */
export function calcularTributos(
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
): ResultadoTributos | null {
  // A validação do JAR acontece antes dos dois cálculos. `calcularCbsIbs` valida de novo:
  // o núcleo também é chamado direto, e a segunda passagem é idempotente.
  const validada = validarEntrada(entrada, tabelas);
  const impostoSeletivo = validada.impostoSeletivo
    ? calcularImpostoSeletivo(validada, tabelas)
    : null;
  const cbsIbs = calcularCbsIbs(validada, tabelas, impostoSeletivo?.valor ?? ZERO);
  if (!cbsIbs) return null;
  return {
    ...cbsIbs,
    impostoSeletivo,
    memoriaCalculo: { ...cbsIbs.memoriaCalculo, impostoSeletivo: impostoSeletivo?.memoria ?? null },
  };
}

/**
 * Imposto Seletivo de um item, como `CalculoImpostoSeletivoService`: a alíquota ad valorem publicada
 * (4 casas) vira fração, a ad rem publicada fica por unidade, a base é arredondada a 2 casas e o
 * valor é a conta exata sobre esses números, arredondada uma vez. A expressão do tratamento é que
 * combina ad valorem e ad rem (`base × alíquota + quantidade × ad rem`); as expressões de alíquota
 * do tratamento estão comentadas no JAR e não entram.
 * Sem ad valorem nem ad rem resolvidos, devolve `null`: o JAR não calcula o grupo.
 */
export function calcularImpostoSeletivo(
  entrada: EntradaCbsIbs,
  tabelas: TabelasCbsIbs,
): ResultadoImpostoSeletivo | null {
  const grupo = entrada.impostoSeletivo;
  if (!grupo) return null;
  if (grupo.baseCalculo === undefined) {
    throw new EntradaRecusada(
      "ENTRADA_INVALIDA",
      "A base de cálculo do Imposto Seletivo deve ser informada quando o grupo de Imposto Seletivo é informado",
      422,
    );
  }
  const { data } = entrada;
  const nominais = entrada.aliquotasNominais?.impostoSeletivo;
  const adValoremTabela =
    nominais?.adValorem !== undefined
      ? nominais.adValorem
      : buscarAliquotaProduto(
          entrada.ncm,
          data,
          tabelas.ncms,
          tabelas.aliquotasAdValoremProduto,
          tabelas.excecoesAdValoremProduto,
        );
  const adRemTabela =
    nominais?.adRem !== undefined
      ? nominais.adRem
      : buscarAliquotaProduto(
          entrada.ncm,
          data,
          tabelas.ncms,
          tabelas.aliquotasAdRemProduto,
          tabelas.excecoesAdRemProduto,
        );
  const adValoremInformada = taxa(adValoremTabela);
  const adRemInformada = taxa(adRemTabela);
  if (adValoremInformada === undefined && adRemInformada === undefined) return null;

  // Publicadas a 4 casas antes da conta. Ad valorem segue em fração; ad rem permanece por unidade.
  const aliquotaAdValorem =
    adValoremInformada === undefined
      ? null
      : arredondarAliquotaPublicada(decimal(adValoremInformada));
  const aliquotaAdRem =
    adRemInformada === undefined ? null : arredondarAliquotaPublicada(decimal(adRemInformada));
  const fracaoAdValorem = aliquotaAdValorem === null ? null : dividirPorCem(aliquotaAdValorem);

  const { classificacao, tratamento } = buscarTratamentoIs(grupo.cClassTrib, data, tabelas);
  const quantidade = grupo.quantidade === undefined ? null : decimal(grupo.quantidade);
  const variaveis: Record<string, Valor> = {
    quantidade: quantidade ?? ZERO,
    aliquota: ZERO,
    aliquotaEfetiva: ZERO,
    aliquotaAdValorem: fracaoAdValorem ?? ZERO,
    aliquotaAdRem: aliquotaAdRem ?? ZERO,
    aliquotaPadraoOuReferencia: ZERO,
    aliquotaReferencia: ZERO,
    percentualReducao: ZERO,
    ajuste: ZERO,
    redutor: ZERO,
    baseCalculoInformada: decimal(grupo.baseCalculo),
    impostoSeletivoInformado: decimal(grupo.impostoInformado ?? "0"),
    impostoSeletivoCalculado: ZERO,
  };

  const baseCalculo = arredondarValorFiscal(avaliar(tratamento.expressaoBaseCalculo, variaveis));
  variaveis.baseCalculo = baseCalculo;
  const tributoCalculado = arredondarValorFiscal(
    avaliar(tratamento.expressaoTributoCalculado, variaveis),
  );
  variaveis.tributoCalculado = tributoCalculado;
  const valor = tratamento.expressaoTributoDevido?.trim()
    ? arredondarValorFiscal(avaliar(tratamento.expressaoTributoDevido, variaveis))
    : null;

  const passos: PassoMemoria[] = [];
  const publicar = (passo: PassoMemoria["passo"], expressao: string | null, resultado: string) => {
    if (expressao?.trim()) passos.push({ passo, expressao, resultado });
  };
  publicar("baseCalculo", tratamento.expressaoBaseCalculo, formatarMoeda(baseCalculo));
  publicar(
    "tributoCalculado",
    tratamento.expressaoTributoCalculado,
    formatarMoeda(tributoCalculado),
  );
  if (valor) publicar("tributoDevido", tratamento.expressaoTributoDevido, formatarMoeda(valor));

  return {
    cst: grupo.cst,
    cClassTrib: grupo.cClassTrib,
    baseCalculo,
    aliquotaAdValorem,
    aliquotaAdRem,
    quantidade,
    unidade: grupo.unidade ?? null,
    valor,
    memoria: {
      classificacaoId: classificacao.id,
      baseCalculo,
      aliquotaAdValorem,
      aliquotaAdRem,
      quantidade: grupo.quantidade ?? "",
      unidade: grupo.unidade ?? "",
      valor,
      passos,
    },
  };
}

function buscarTratamentoIs(codigo: string, data: Data, tabelas: TabelasCbsIbs) {
  const tributoVigente = tabelas.tributos.some((t) => t.id === TRIBUTO_IS && vigenteEm(t, data));
  const daSituacao = (s: TabelasCbsIbs["situacoes"][number]) =>
    tributoVigente &&
    vigenteEm(s, data) &&
    tabelas.tributosSituacoes.some(
      (ts) => ts.situacaoId === s.id && ts.tributoId === TRIBUTO_IS && vigenteEm(ts, data),
    );
  const classificacao = tabelas.classificacoes.find(
    (c) =>
      c.codigo === codigo &&
      vigenteEm(c, data) &&
      tabelas.situacoes.some((s) => s.id === c.situacaoId && daSituacao(s)),
  );
  if (!classificacao) throw new RegistroNaoEncontrado(`classificação ${codigo} de IS em ${data}`);
  const vinculo = tabelas.tratamentosClassificacoes.find(
    (t) => t.classificacaoId === classificacao.id && vigenteEm(t, data),
  );
  if (!vinculo) throw new RegistroNaoEncontrado(`tratamento da classificação ${codigo} em ${data}`);
  const tratamento = tabelas.tratamentos.find((t) => t.id === vinculo.tratamentoId);
  if (!tratamento) throw new RegistroNaoEncontrado(`tratamento ${vinculo.tratamentoId}`);
  return { classificacao, tratamento };
}

/**
 * `buscarAliquotaAdValorem` / `buscarAliquotaAdRem` do JAR: o NCM de 8 dígitos tem de existir, vale o
 * prefixo mais longo vigente, e uma exceção vigente (sobre o NCM consultado ou sobre o prefixo do
 * vínculo) tira a linha. `undefined` quando não há linha ou o valor da linha vencedora é nulo:
 * um prefixo mais curto, mesmo com valor, não substitui essa linha.
 */
function buscarAliquotaProduto(
  ncm: string | undefined,
  data: Data,
  ncms: readonly string[],
  produtos: readonly Produto[],
  excecoes: readonly Excecao[],
): string | undefined {
  if (ncm?.length !== 8 || !ncms.includes(ncm)) return undefined;
  const casa = (prefixo: string, codigo: string) => codigo.startsWith(prefixo);
  const exceto = (produtoId: number, codigo: string) =>
    excecoes.some((e) => e.produtoId === produtoId && vigenteEm(e, data) && casa(e.ncm, codigo));
  const linhas = produtos.filter(
    (p) =>
      p.tributoId === TRIBUTO_IS &&
      casa(p.ncm, ncm) &&
      vigenteEm(p, data) &&
      !exceto(p.id, ncm) &&
      !exceto(p.id, p.ncm),
  );
  linhas.sort((a, b) => b.ncm.length - a.ncm.length || a.id - b.id);
  const valor = linhas[0]?.valor;
  return valor ?? undefined;
}

/** Nominal ausente chega como `undefined`; linha sem valor, como `null`. Os dois são "sem taxa". */
function taxa(v: string | null | undefined): string | undefined {
  return v ?? undefined;
}
