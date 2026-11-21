"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  type AtoDaClassificacao,
  agirNaClassificacao,
  editarItem,
  excluirItem,
} from "../../app/(painel)/empresas/[empresaId]/itens/acoes";
import { formatarData } from "../../dominio/formatar";
import type { EmpresaAtendida, Item, VersaoDasTabelas } from "../../dominio/tipos";
import { confirmar, corrigir, manterConfirmada, reabrir, sugerir } from "../../dominio/transicoes";
import { PainelDoItem } from "../itens/painel-do-item";
import { useExclusaoAdiada } from "../itens/usar-exclusao-adiada";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";

const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
const link = "text-nota underline underline-offset-2 rounded-sm";

// ---- I2 Item, página inteira -------------------------------------------------------------------

export const PaginaDoItem = ({
  item: inicial,
  empresa,
  versaoVigente,
  estado,
  tabelasDesatualizadas,
  integrado,
  usoDeClassificacoes,
}: {
  item: Item;
  empresa: EmpresaAtendida;
  versaoVigente: VersaoDasTabelas;
  estado: string;
  tabelasDesatualizadas: boolean;
  // Com a API: editar, excluir e os atos da Classificação gravam (com histórico e limite do Plano).
  integrado: boolean;
  usoDeClassificacoes?: { usadas: number; limite: number; plano: "Gratuito" | "Pro" };
}) => {
  const router = useRouter();
  const [local, setItem] = useState(inicial);
  // Com a API o Item vem do servidor, que a tela relê depois de cada ato (a ação revalida as telas).
  const item = integrado ? inicial : local;
  const [pedindo, setPedindo] = useState(false);
  const [erroDaAcao, setErroDaAcao] = useState<string | null>(null);
  const [tituloDoErro, setTituloDoErro] = useState("Não foi possível excluir");
  const [excluindo, setExcluindo] = useState(false);
  const voltar = `/empresas/${empresa.id}/itens`;
  // Excluir desfaz por alguns segundos, sem diálogo (7.5): a exclusão só vai à API depois da janela.
  const exclusao = useExclusaoAdiada({
    excluir: async (id) => {
      const r = await excluirItem(empresa.id, id);
      return r.ok ? undefined : r.erro;
    },
    aoConcluir: () => router.push(voltar),
    aoFalhar: (_, erro) => {
      setTituloDoErro("Não foi possível excluir");
      setExcluindo(false);
      setErroDaAcao(erro);
    },
  });
  // Com a API o ato vai ao servidor, que revalida as telas; sem ela, a transição ilustrativa no navegador.
  const agir = async (ato: AtoDaClassificacao, cClassTrib?: string) => {
    setErroDaAcao(null);
    if (ato === "pedir") setPedindo(true);
    const r = await agirNaClassificacao(empresa.id, item.id, ato, cClassTrib);
    setPedindo(false);
    if (r.ok) return;
    setTituloDoErro("Não foi possível atualizar a Classificação");
    setErroDaAcao(r.erro);
  };
  const limite = estado === "limite" ? "plano" : estado === "gasto-ia" ? "gasto-ia" : "livre";
  return (
    <RegiaoComEstados
      estado={estado === "carregando" || estado === "erro" ? estado : "completo"}
      carregando={{ titulo: "Carregando o Item", linhas: 5 }}
      erro={{
        titulo: "Não foi possível carregar o Item",
        descricao: "O servidor não respondeu. Nada foi alterado.",
        acao: { rotulo: "Tentar de novo", href: `${voltar}/${inicial.id}` },
      }}
      vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
    >
      <div className="flex max-w-3xl flex-col gap-4">
        <Link href={voltar} className={`${link} texto-rotulo w-fit`}>
          Voltar para os Itens
        </Link>
        <h1 className="sr-only">Item {item.descricao}</h1>
        {limite === "plano" && (
          <AvisoLimitePlano
            recurso="classificacao"
            usado={usoDeClassificacoes?.usadas ?? 20}
            limite={usoDeClassificacoes?.limite ?? 20}
            plano={usoDeClassificacoes?.plano ?? "Gratuito"}
            acao={verPlano}
          />
        )}
        {limite === "gasto-ia" && (
          <Aviso
            tom="aviso"
            titulo="O limite de uso de IA desta Conta foi atingido"
            acao={verPlano}
          >
            Itens que a tabela resolve sozinha ainda podem ser classificados.
          </Aviso>
        )}
        {tabelasDesatualizadas && (
          <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId="T-0043" />
        )}
        {erroDaAcao && (
          <Aviso tom="erro" titulo={tituloDoErro}>
            {erroDaAcao}
          </Aviso>
        )}
        {excluindo ? (
          <Aviso
            tom="sucesso"
            titulo={`Excluímos ${item.descricao}`}
            acao={
              <Botao
                variante="secundario"
                // O botão "Excluir Item" saiu da tela: o foco vai para quem desfaz.
                autoFocus
                onClick={() => {
                  exclusao.cancelar(item.id);
                  setExcluindo(false);
                }}
              >
                Desfazer
              </Botao>
            }
          >
            Dá para desfazer por alguns segundos; depois voltamos à lista de Itens.
          </Aviso>
        ) : (
          <PainelDoItem
            item={item}
            versaoVigente={versaoVigente}
            limite={limite}
            tabelasDesatualizadas={tabelasDesatualizadas}
            pedindo={pedindo}
            erroDaIa={estado === "erro-ia"}
            acoes={{
              confirmar: () => (integrado ? agir("confirmar") : setItem(confirmar(item))),
              reabrir: () => (integrado ? agir("reabrir") : setItem(reabrir(item))),
              manter: () => (integrado ? agir("revisar") : setItem(manterConfirmada(item))),
              corrigir: (c) =>
                integrado ? agir("corrigir", c.cClassTrib) : setItem(corrigir(item, c)),
              editar: async (d) => {
                if (integrado) {
                  const r = await editarItem(empresa.id, item.id, {
                    descricao: d.descricao,
                    codigo: d.codigoInformado,
                    unidade: d.unidade,
                  });
                  if (!r.ok) return r.erro;
                }
                setItem({
                  ...item,
                  descricao: d.descricao,
                  codigoInformado: d.codigoInformado || undefined,
                  unidade: d.unidade,
                });
              },
              excluir: () => {
                setErroDaAcao(null);
                setExcluindo(true);
                exclusao.agendar(item.id);
              },
              pedir: () => {
                if (integrado) return agir("pedir");
                setPedindo(true);
                setTimeout(() => {
                  setItem((i) => sugerir(i, "ia"));
                  setPedindo(false);
                }, 1100);
              },
            }}
          />
        )}
        <p className="texto-legenda text-grafite">
          Esta página é a mesma informação do painel da lista de Itens, na mesma ordem.{" "}
          {item.classificacao?.confirmadaEm && (
            <>Confirmada em {formatarData(item.classificacao.confirmadaEm)}.</>
          )}
        </p>
      </div>
    </RegiaoComEstados>
  );
};
