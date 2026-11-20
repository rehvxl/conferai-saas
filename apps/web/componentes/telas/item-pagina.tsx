"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData } from "../../dominio/formatar";
import type { EmpresaAtendida, Item, VersaoDasTabelas } from "../../dominio/tipos";
import { confirmar, corrigir, manterConfirmada, reabrir, sugerir } from "../../dominio/transicoes";
import { PainelDoItem } from "../itens/painel-do-item";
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
}: {
  item: Item;
  empresa: EmpresaAtendida;
  versaoVigente: VersaoDasTabelas;
  estado: string;
  tabelasDesatualizadas: boolean;
}) => {
  const router = useRouter();
  const [item, setItem] = useState(inicial);
  const [pedindo, setPedindo] = useState(false);
  const limite = estado === "limite" ? "plano" : estado === "gasto-ia" ? "gasto-ia" : "livre";
  const voltar = `/empresas/${empresa.id}/itens`;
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
            editar: (d) =>
              setItem({
                ...item,
                descricao: d.descricao,
                codigoInformado: d.codigoInformado || undefined,
                unidade: d.unidade,
              }),
            excluir: () => router.push(voltar),
            pedir: () => {
              setPedindo(true);
              setTimeout(() => {
                setItem((i) => sugerir(i, "ia"));
                setPedindo(false);
              }, 1100);
            },
          }}
        />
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
