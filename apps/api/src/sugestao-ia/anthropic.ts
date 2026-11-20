import type { Logger } from "../logs.ts";
import { MODELO_HAIKU } from "./configuracao.ts";
import { estimarCustoUsd } from "./custo.ts";
import type { EntradaModeloIA, PortaModeloIA, ResultadoChamadaModelo } from "./porta-modelo-ia.ts";
import { montarPartesDoPrompt } from "./prompt.ts";

const FERRAMENTA = "sugerir_classificacao";

const esquemaSaida = {
  type: "object" as const,
  properties: {
    ncm: { type: "string" },
    nbs: { type: "string" },
    cst: { type: "string" },
    cClassTrib: { type: "string" },
    confianca: { type: "number" },
    justificativa: { type: "string" },
    fundamentos: {
      type: "array",
      items: {
        type: "object",
        properties: {
          trechoId: { type: "string" },
          trecho: { type: "string" },
        },
        required: ["trechoId", "trecho"],
      },
    },
  },
  required: ["cst", "cClassTrib", "confianca", "justificativa", "fundamentos"],
};

type FetchFn = typeof fetch;

export type OpcoesAnthropic = {
  apiKey: string;
  log: Logger;
  fetch?: FetchFn;
};

export const criarAnthropic = ({
  apiKey,
  log,
  fetch: fetchFn = fetch,
}: OpcoesAnthropic): PortaModeloIA => ({
  async sugerir(entrada) {
    const { prefixoComCache, variavel } = montarPartesDoPrompt(entrada);
    const corpo = {
      model: MODELO_HAIKU,
      max_tokens: 512,
      system: [
        {
          type: "text",
          text: prefixoComCache,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: variavel }],
      tools: [
        {
          name: FERRAMENTA,
          description: "Sugere a classificação tributária do Item",
          input_schema: esquemaSaida,
        },
      ],
      tool_choice: { type: "tool", name: FERRAMENTA },
    };

    const resposta = await fetchFn("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(corpo),
    });

    if (!resposta.ok) {
      log.error({ status: resposta.status }, "falha na API Anthropic");
      throw new Error(`anthropic_status_${resposta.status}`);
    }

    const json = (await resposta.json()) as {
      content: { type: string; name?: string; input?: Record<string, unknown> }[];
      usage: {
        input_tokens: number;
        output_tokens: number;
        cache_read_input_tokens?: number;
      };
    };

    const bloco = json.content.find((c) => c.type === "tool_use" && c.name === FERRAMENTA);
    const input = (bloco?.input ?? {}) as ResultadoChamadaModelo;

    const tokensEntrada = json.usage.input_tokens;
    const tokensSaida = json.usage.output_tokens;
    const tokensCacheLidos = json.usage.cache_read_input_tokens ?? 0;

    return {
      ncm: typeof input.ncm === "string" ? input.ncm : entrada.ncm,
      nbs: typeof input.nbs === "string" ? input.nbs : entrada.nbs,
      cst: String(input.cst),
      cClassTrib: String(input.cClassTrib),
      confianca: Number(input.confianca),
      justificativa: String(input.justificativa),
      fundamentos: Array.isArray(input.fundamentos)
        ? (input.fundamentos as ResultadoChamadaModelo["fundamentos"])
        : [],
      modelo: MODELO_HAIKU,
      tokensEntrada,
      tokensSaida,
      tokensCacheLidos,
      custoEstimadoUsd: estimarCustoUsd(tokensEntrada, tokensSaida, tokensCacheLidos),
    };
  },
});

// Monta o corpo JSON da requisição (para testes do adaptador).
export const montarRequisicaoAnthropic = (entrada: EntradaModeloIA, apiKey: string) => {
  const { prefixoComCache, variavel } = montarPartesDoPrompt(entrada);
  return {
    url: "https://api.anthropic.com/v1/messages",
    init: {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODELO_HAIKU,
        max_tokens: 512,
        system: [{ type: "text", text: prefixoComCache, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: variavel }],
        tools: [
          {
            name: FERRAMENTA,
            description: "Sugere a classificação tributária do Item",
            input_schema: esquemaSaida,
          },
        ],
        tool_choice: { type: "tool", name: FERRAMENTA },
      }),
    },
  };
};
