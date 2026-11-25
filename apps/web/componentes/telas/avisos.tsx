"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { marcarTodosComoLidos } from "../../app/(painel)/avisos/acoes";
import { formatarData } from "../../dominio/formatar";
import type { Aviso as AvisoDeDominio, TipoDeAviso } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Checkbox } from "../ui/campo";
import { FiltroEstados } from "../ui/filtro-estados";
import { IconeARevisar, IconeInfo } from "../ui/icones";

const tipos: { valor: TipoDeAviso; rotulo: string }[] = [
  { valor: "versao", rotulo: "Nova Versão das tabelas" },
  { valor: "limite", rotulo: "Limite do Plano" },
  { valor: "pagamento", rotulo: "Pagamento" },
  { valor: "assinatura", rotulo: "Assinatura" },
  { valor: "auditoria", rotulo: "Auditoria" },
];
const link = "text-nota underline underline-offset-2 rounded-sm";

// N1 Central de avisos (D6): o registro persistente. O aviso também aparece, como banner, onde age.
export const CentralDeAvisos = ({
  avisos,
  params,
  estado,
}: {
  avisos: AvisoDeDominio[];
  params: Params;
  estado: string;
}) => {
  const router = useRouter();
  const [lidos, setLidos] = useState<ReadonlySet<string>>(new Set());
  const tipo = typeof params.tipo === "string" ? params.tipo : "";
  const soNaoLidos = params.lidos === "0";
  const base = "/avisos";
  const visiveis = estado === "vazio" ? [] : avisos;
  const naoLidos = visiveis.filter((a) => !a.lido && !lidos.has(a.id)).length;
  const regiao: "carregando" | "vazio" | "vazio-filtro" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : visiveis.length === 0
        ? "vazio-filtro"
        : "completo";
  return (
    <div className="flex flex-col gap-4">
      {estado === "limite" && (
        <AvisoLimitePlano
          recurso="classificacao"
          usado={20}
          limite={20}
          plano="Gratuito"
          acao={
            <Botao asChild variante="secundario">
              <Link href="/conta/plano">Ver Plano</Link>
            </Botao>
          }
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroEstados
          rotulo="Tipo de aviso"
          opcoes={[
            { rotulo: "Todos", href: montarUrl(base, params, { tipo: undefined }), ativo: !tipo },
            ...tipos.map((t) => ({
              rotulo: t.rotulo,
              href: montarUrl(base, params, { tipo: t.valor }),
              ativo: tipo === t.valor,
            })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Checkbox
            rotulo="Só não lidos"
            checked={soNaoLidos}
            onCheckedChange={(v) =>
              router.replace(montarUrl(base, params, { lidos: v === true ? "0" : undefined }))
            }
          />
          <Botao
            variante="secundario"
            disabled={naoLidos === 0}
            onClick={() => {
              setLidos(new Set(visiveis.map((a) => a.id)));
              void marcarTodosComoLidos().then((r) => {
                if (!r.ok) setLidos(new Set());
              });
            }}
          >
            Marcar todos como lidos
          </Botao>
        </div>
      </div>
      <RegiaoComEstados
        estado={regiao}
        carregando={{ titulo: "Carregando avisos", linhas: 4 }}
        vazio={{
          titulo: "Nenhum aviso por enquanto",
          descricao:
            "Avisamos aqui quando uma nova Versão das tabelas afetar seus Itens confirmados, quando você chegar perto de um limite do Plano ou quando um pagamento falhar.",
          acao: { rotulo: "Ir para Empresas atendidas", href: "/empresas" },
        }}
        vazioDeFiltro={{
          titulo: "Nenhum aviso para mostrar",
          descricao:
            "Nada nos avisos não lidos ou no tipo escolhido. Mostre também os lidos ou mude o tipo.",
          acao: { rotulo: "Limpar filtros", href: base },
        }}
        erro={{
          titulo: "Não foi possível carregar os avisos",
          descricao: "O servidor não respondeu. Nada foi alterado.",
          acao: { rotulo: "Tentar de novo", href: base },
        }}
      >
        <ul>
          {visiveis.map((a) => {
            const lido = a.lido || lidos.has(a.id);
            const Icone = a.tipo === "versao" ? IconeInfo : IconeARevisar;
            return (
              <li
                key={a.id}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b border-divisor py-3"
              >
                <div className="flex min-w-0 flex-1 basis-80 items-start gap-3">
                  <Icone className="mt-1 shrink-0 text-grafite" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="texto-rotulo flex flex-wrap items-center gap-x-2">
                      {a.titulo}
                      {!lido && (
                        <span className="rounded-sm border border-tinta px-1">Não lido</span>
                      )}
                    </p>
                    <p className="texto-corpo max-w-prose text-grafite">{a.texto}</p>
                    <p className="texto-legenda text-grafite">
                      <span className="texto-codigo">{formatarData(a.em)}</span>,{" "}
                      {tipos.find((t) => t.valor === a.tipo)?.rotulo}
                    </p>
                  </div>
                </div>
                {a.href && a.acao && (
                  <Link href={a.href} className={`${link} texto-rotulo`}>
                    {a.acao}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </RegiaoComEstados>
      <Aviso tom="info" titulo="Também avisamos onde você está trabalhando">
        O aviso de limite aparece no ponto de uso, o de pagamento em todo o painel e o de nova
        Versão na lista de Itens da Empresa afetada.
      </Aviso>
    </div>
  );
};
