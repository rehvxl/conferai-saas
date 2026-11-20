import { baixarExportacao } from "../../../../../../../../dominio/api";

const FORMATOS = ["pdf", "xlsx", "csv"] as const;

// Download da Simulação gravada (PDF, planilha ou CSV). A web repassa a sessão à API, que busca a Simulação
// só dentro da Conta; o arquivo sai como a API o gerou.
export async function GET(
  _requisicao: Request,
  { params }: { params: Promise<{ simulacaoId: string; formato: string }> },
) {
  const { simulacaoId, formato } = await params;
  const f = FORMATOS.find((x) => x === formato);
  const arquivo = f && (await baixarExportacao(simulacaoId, f));
  if (!arquivo) return new Response("Não encontrado", { status: 404 });
  return new Response(arquivo.corpo, {
    headers: { "content-type": arquivo.tipo, "content-disposition": arquivo.disposicao },
  });
}
