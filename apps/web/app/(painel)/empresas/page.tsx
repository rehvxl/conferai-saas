import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { REGIMES } from "../../../componentes/telas/empresa-campos";
import { TelaEmpresas } from "../../../componentes/telas/empresas";
import { pareceCnpj } from "../../../componentes/ui/cnpj";
import { apiIntegrada, ErroDaApi } from "../../../dominio/api";
import { type FiltroDeEmpresas, listarEmpresas } from "../../../dominio/fonte";
import { obterUsoDeEmpresas } from "../../../dominio/fonte-api";
import { inteiro, um } from "../../../prototipo/params";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Empresas atendidas" };

const semEmpresas = { linhas: [], total: 0, pagina: 1, paginas: 1 };

// Com `API_URL` a lista e o uso do Plano vêm da API, e o estado da tela é o real (erro se a API falhar,
// limite se o Plano atingiu); sem ela, dos dados ilustrativos e do estado simulado por `?simular=`.
export default async function Empresas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const recebidos = await searchParams;
  // Busca com cara de CNPJ não vale pela URL (Q4): a tela a refaz pelo estado, sem gravar o termo no endereço.
  const params = pareceCnpj(um(recebidos.q) ?? "") ? { ...recebidos, q: "" } : recebidos;
  const integrada = apiIntegrada();
  const ordem = um(params.ordem);
  const filtro: FiltroDeEmpresas = {
    q: um(params.q),
    situacao: params.situacao === "arquivadas" ? "arquivadas" : "ativas",
    regime: um(params.regime),
    ordem: ordem === "regime" || ordem === "pendencias" ? ordem : "razao",
    pagina: inteiro(params.pagina),
  };
  let pagina = semEmpresas as Awaited<ReturnType<typeof listarEmpresas>>;
  let estado = integrada ? "completo" : simulado(params);
  let uso: Awaited<ReturnType<typeof obterUsoDeEmpresas>> | undefined;
  if (!integrada) pagina = await listarEmpresas(filtro);
  else {
    try {
      [pagina, uso] = await Promise.all([listarEmpresas(filtro), obterUsoDeEmpresas()]);
      if (uso.situacao === "atingido") estado = "limite";
    } catch (erro) {
      if (!(erro instanceof ErroDaApi)) throw erro;
      estado = "erro";
    }
  }
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {!integrada && (
        <ControlesPrototipo
          base="/empresas"
          params={params}
          estados={["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"]}
        />
      )}
      <TelaEmpresas
        pagina={pagina}
        params={params}
        estado={estado}
        regimes={REGIMES}
        uso={uso && { usadas: uso.usadas, limite: uso.limite ?? 0, plano: uso.plano }}
      />
    </div>
  );
}
