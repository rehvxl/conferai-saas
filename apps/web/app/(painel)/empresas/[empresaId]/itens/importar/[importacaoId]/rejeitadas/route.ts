import { api } from "../../../../../../../../dominio/api";

// CSV das linhas rejeitadas, para corrigir a planilha e importar de novo. A API devolve com BOM, que o `fetch`
// descarta ao ler o texto; ele volta aqui para o Excel em português abrir os acentos certos.
export async function GET(
  _requisicao: Request,
  { params }: { params: Promise<{ empresaId: string; importacaoId: string }> },
) {
  const { empresaId, importacaoId } = await params;
  const csv = await api.linhasRejeitadasEmCsv(empresaId, importacaoId);
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="linhas-rejeitadas.csv"',
    },
  });
}
