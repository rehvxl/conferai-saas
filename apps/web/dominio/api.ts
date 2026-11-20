// Cliente tipado da API. Cada chamada valida a resposta com o esquema Zod do pacote de contratos (a fonte
// única da verdade), então o tipo devolvido é o do contrato e uma resposta fora dele vira erro, não dado
// torto na tela. Só roda no servidor do Next: o endereço da API não vai para o navegador.
import {
  CClassTribDetalheSchema,
  ListaCClassTribSchema,
  ListaCstSchema,
  ListaNbsSchema,
  ListaNcmSchema,
  ListaVersoesTabelasSchema,
  NbsDetalheSchema,
  NcmDetalheSchema,
  ProblemaSchema,
} from "@conferai/contratos";

export type Consulta = {
  busca?: string;
  pagina?: number;
  tamanhoPagina?: number;
  versaoId?: string;
  em?: string;
};

// `codigo` é o código estável do erro RFC 9457 (ex.: `codigo_tabela_nao_encontrado`); 0 e
// `api_indisponivel` quando a API nem respondeu.
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
  ) {
    super(`API respondeu ${status} (${codigo})`);
  }
}

const TEMPO_MAXIMO_MS = 10_000;

const pegar = async <T>(
  esquema: { parse: (dado: unknown) => T },
  caminho: string,
  consulta: Consulta = {},
): Promise<T> => {
  const url = new URL(caminho, process.env.API_URL ?? "http://localhost:3001");
  for (const [chave, valor] of Object.entries(consulta)) {
    if (valor !== undefined && valor !== "") url.searchParams.set(chave, String(valor));
  }
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
    });
  } catch {
    throw new ErroDaApi(0, "api_indisponivel");
  }
  if (!resposta.ok) {
    const problema = ProblemaSchema.safeParse(await resposta.json().catch(() => null));
    throw new ErroDaApi(resposta.status, problema.success ? problema.data.codigo : "erro_da_api");
  }
  return esquema.parse(await resposta.json());
};

const seg = encodeURIComponent;

export const api = {
  versoes: () => pegar(ListaVersoesTabelasSchema, "/tabelas/versoes"),
  ncm: (c: Consulta) => pegar(ListaNcmSchema, "/tabelas/ncm", c),
  ncmDetalhe: (codigo: string, c: Consulta) =>
    pegar(NcmDetalheSchema, `/tabelas/ncm/${seg(codigo)}`, c),
  nbs: (c: Consulta) => pegar(ListaNbsSchema, "/tabelas/nbs", c),
  nbsDetalhe: (codigo: string, c: Consulta) =>
    pegar(NbsDetalheSchema, `/tabelas/nbs/${seg(codigo)}`, c),
  cst: (c: Consulta) => pegar(ListaCstSchema, "/tabelas/cst", c),
  cClassTrib: (c: Consulta) => pegar(ListaCClassTribSchema, "/tabelas/c-class-trib", c),
  cClassTribDetalhe: (codigo: string, c: Consulta) =>
    pegar(CClassTribDetalheSchema, `/tabelas/c-class-trib/${seg(codigo)}`, c),
};
