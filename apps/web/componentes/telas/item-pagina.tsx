"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { editarItem, excluirItem } from "../../app/(painel)/empresas/[empresaId]/itens/acoes";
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
}: {
  item: Item;
  empresa: EmpresaAtendida;
  versaoVigente: VersaoDasTabelas;
  estado: string;
  tabelasDesatualizadas: boolean;
  // Com a API: editar e excluir gravam; a Classificação segue ilustrativa até a #30.
  integrado: boolean;
}) => {
  const router = useRouter();
  const [item, setItem] = useState(inicial);
  const [pedindo, setPedindo] = useState(false);
  const [erroDaAcao, setErroDaAcao] = useState<string | null>(null);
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
      setExcluindo(false);
      setErroDaAcao(erro);
    },
  });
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
            usado={20}
            limite={20}
            plano="Gratuito"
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
        {integrado && (
          <Aviso tom="info" titulo="A Classificação ainda é ilustrativa">
            O Item é real. O estado, a base legal e as ações de Classificação não são salvos até a
            issue #30.
          </Aviso>
        )}
        {erroDaAcao && (
          <Aviso tom="erro" titulo="Não foi possível excluir">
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
              confirmar: () => setItem(confirmar(item)),
              reabrir: () => setItem(reabrir(item)),
              manter: () => setItem(manterConfirmada(item)),
              corrigir: (c) => setItem(corrigir(item, c)),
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
