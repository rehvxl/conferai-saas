import type { Problema } from "@conferai/contratos";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { Ambiente } from "./ambiente.ts";

// Erro esperado do domínio. Cada subclasse fixa um código estável, o status e o título em português.
export abstract class ErroDeDominio extends Error {
  abstract readonly codigo: string;
  abstract readonly status: ContentfulStatusCode;
  abstract readonly titulo: string;
  // Membros de extensão do RFC 9457 (ex.: limite e uso do Plano), repassados no corpo.
  readonly extensoes?: Record<string, string | number>;
  // Lista de erros do cálculo (campo `erros` do problema), quando uma Simulação é recusada.
  readonly erros?: Problema["erros"];
}

export class RequisicaoInvalida extends ErroDeDominio {
  readonly codigo = "requisicao_invalida";
  readonly status = 400;
  readonly titulo = "Requisição inválida";
  constructor(readonly campos?: Problema["campos"]) {
    super("requisição inválida");
  }
}

export class RotaNaoEncontrada extends ErroDeDominio {
  readonly codigo = "rota_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Rota não encontrada";
}

const problema = (c: Context<Ambiente>, corpo: Omit<Problema, "type" | "idRequisicao">) =>
  c.json(
    { type: `urn:conferai:problema:${corpo.codigo}`, ...corpo, idRequisicao: c.get("requestId") },
    corpo.status as ContentfulStatusCode,
    { "content-type": "application/problem+json" },
  );

// Único ponto que converte exceções em respostas RFC 9457.
export const converterErro = (erro: Error, c: Context<Ambiente>) => {
  // Falhas do próprio Hono (ex.: JSON malformado) chegam como HTTPException 4xx.
  if (erro instanceof HTTPException && erro.status < 500) erro = new RequisicaoInvalida();
  if (erro instanceof ErroDeDominio) {
    const campos = erro instanceof RequisicaoInvalida ? erro.campos : undefined;
    const resposta = problema(c, {
      codigo: erro.codigo,
      title: erro.titulo,
      status: erro.status,
      ...erro.extensoes,
      ...(campos && { campos }),
      ...(erro.erros && { erros: erro.erros }),
    });
    if ("retryAfterSegundos" in erro && typeof erro.retryAfterSegundos === "number") {
      resposta.headers.set("Retry-After", String(erro.retryAfterSegundos));
    }
    return resposta;
  }
  c.get("log").error({ err: erro }, "erro inesperado");
  return problema(c, { codigo: "erro_interno", title: "Erro interno", status: 500 });
};
