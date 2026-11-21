import type { DadosPublicosDoCnpj } from "@conferai/contratos";
import { z } from "zod";
import type { Logger } from "../logs.ts";
import { FonteDeCnpjIndisponivel } from "./erros.ts";

// Porta para a fonte pública de dados cadastrais do CNPJ. `null`: a fonte não conhece o CNPJ.
// Indisponibilidade (rede, tempo, limite de uso, resposta fora do formato) lança `FonteDeCnpjIndisponivel`.
export type PortaCnpj = {
  consultar(cnpj: string): Promise<DadosPublicosDoCnpj | null>;
};

const RespostaBrasilApi = z.object({
  razao_social: z.string(),
  nome_fantasia: z.string().nullish(),
  cnae_fiscal: z.number().int().nonnegative(),
  municipio: z.string(),
  uf: z.string(),
  descricao_situacao_cadastral: z.string(),
  opcao_pelo_simples: z.boolean().nullish(),
});

const SITUACOES = {
  ATIVA: "ativa",
  SUSPENSA: "suspensa",
  BAIXADA: "baixada",
} as const;

// "4691500" -> "4691-5/00"
const formatarCnae = (n: number) => {
  const c = String(n).padStart(7, "0");
  return `${c.slice(0, 4)}-${c.slice(4, 5)}/${c.slice(5)}`;
};

const TEMPO_MAXIMO_MS = 8_000;

// BrasilAPI (https://brasilapi.com.br), gratuita e sem chave. Ela não informa Lucro Presumido ou Real: só a
// opção pelo Simples Nacional; fora dele o regime fica para o contador escolher.
export const criarFonteCnpjBrasilApi = ({ url, log }: { url: string; log: Logger }): PortaCnpj => ({
  async consultar(cnpj) {
    let resposta: Response;
    try {
      resposta = await fetch(`${url.replace(/\/$/, "")}/api/cnpj/v1/${cnpj}`, {
        // A BrasilAPI recusa (403) o User-Agent padrão do Node; o nosso é genérico, sem dado de contato.
        headers: { accept: "application/json", "user-agent": "Conferai" },
        signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
      });
    } catch (erro) {
      // Só o nome do erro: a mensagem do fetch traz a URL, e a URL traz o CNPJ.
      log.warn(
        { erro: erro instanceof Error ? erro.name : "desconhecido" },
        "fonte de CNPJ falhou",
      );
      throw new FonteDeCnpjIndisponivel();
    }
    // 400 também: a fonte não reconhece CNPJ que passou na nossa validação (ex.: alfanumérico novo).
    if (resposta.status === 404 || resposta.status === 400) return null;
    const corpo = resposta.ok
      ? RespostaBrasilApi.safeParse(await resposta.json().catch(() => null))
      : null;
    if (!corpo?.success) {
      log.warn({ status: resposta.status }, "fonte de CNPJ indisponível");
      throw new FonteDeCnpjIndisponivel();
    }
    const d = corpo.data;
    return {
      razaoSocial: d.razao_social,
      nomeFantasia: d.nome_fantasia ?? "",
      cnae: formatarCnae(d.cnae_fiscal),
      municipio: d.municipio,
      uf: d.uf,
      regime: d.opcao_pelo_simples ? "Simples Nacional" : null,
      // INAPTA e qualquer valor fora da lista (ex.: NULA) ficam como "inapta": não é ativa.
      situacaoCadastral:
        SITUACOES[d.descricao_situacao_cadastral as keyof typeof SITUACOES] ?? "inapta",
    };
  },
});
