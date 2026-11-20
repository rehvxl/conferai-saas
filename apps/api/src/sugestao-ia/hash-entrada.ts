import { createHash } from "node:crypto";
import { VERSAO_PROMPT } from "./prompt.ts";

export const normalizarDescricao = (descricao: string) =>
  descricao.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");

export const hashEntrada = (dados: {
  descricao: string;
  ncm?: string;
  nbs?: string;
  versaoTabelasId: string;
}) => {
  const payload = [
    normalizarDescricao(dados.descricao),
    dados.ncm ?? "",
    dados.nbs ?? "",
    dados.versaoTabelasId,
    VERSAO_PROMPT,
  ].join("\0");
  return createHash("sha256").update(payload).digest("hex");
};
