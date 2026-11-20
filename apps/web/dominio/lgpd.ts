import type { ExclusaoConta, ExportacaoConta } from "@conferai/contratos";
import { chamar } from "./contas";

// Direitos do titular (LGPD, histórias 8 e 9), do navegador: `/contas/eu/*` segue para a API pelo `proxy.ts`,
// com o cookie da sessão. O ZIP baixa por link direto (o servidor responde `attachment`).
export const pedirExportacao = () => chamar<ExportacaoConta>("/contas/eu/exportacao");
export const consultarExportacao = (id: string) =>
  chamar<ExportacaoConta>(`/contas/eu/exportacao/${encodeURIComponent(id)}`, { metodo: "GET" });
export const enderecoDoArquivo = (id: string) =>
  `/contas/eu/exportacao/${encodeURIComponent(id)}/arquivo`;
export const excluirConta = (pedido: ExclusaoConta) =>
  chamar("/contas/eu/exclusao", { corpo: pedido });

export const FRASE_DE_EXCLUSAO = "excluir minha conta";
