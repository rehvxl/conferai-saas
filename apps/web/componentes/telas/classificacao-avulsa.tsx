"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EmpresaAtendida, Item, VersaoDasTabelas } from "../../dominio/tipos";

import { sugerir } from "../../dominio/transicoes";
import { PainelDoItem } from "../itens/painel-do-item";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";

const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
const _link = "text-nota underline underline-offset-2 rounded-sm";
const _unidades = ["UN", "CX", "KG", "RL", "HR"].map((u) => ({ valor: u, rotulo: u }));

// ---- I6 Classificação avulsa -------------------------------------------------------------------

export const ClassificacaoAvulsa = ({
  empresas,
  versaoVigente,
  estado,
}: {
  empresas: EmpresaAtendida[];
  versaoVigente: VersaoDasTabelas;
  estado: string;
}) => {
  const router = useRouter();
  const [descricao, setDescricao] = useState("");
  const [tipo, setTipo] = useState("mercadoria");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string>();
  const [fase, setFase] = useState<"form" | "pedindo" | "resultado">(
    estado === "carregando" ? "pedindo" : "form",
  );
  const [item, setItem] = useState<Item | null>(null);
  const limite = estado === "limite" ? "plano" : estado === "gasto-ia" ? "gasto-ia" : "livre";

  const base: Item = {
    id: "i_avulsa000",
    empresaId: "",
    descricao: descricao || "Caixa de papelão ondulado 40x30",
    tipo: tipo === "servico" ? "servico" : "mercadoria",
    codigoInformado: codigo || undefined,
    unidade: "UN",
    historico: [],
  };
  const pedir = () => {
    if (limite !== "livre") return;
    if (!descricao.trim()) return setErro("Digite a descrição do Item para classificar.");
    setErro(undefined);
    setFase("pedindo");
    setTimeout(() => {
      setItem(sugerir(base, codigo ? "regra" : "ia"));
      setFase("resultado");
    }, 1200);
  };
  useAtalho("p", pedir, { habilitado: fase === "form" });
  const vistas = item ?? sugerir(base, "ia");

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versaoVigente.id} />
      )}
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
        <Aviso tom="aviso" titulo="O limite de uso de IA desta Conta foi atingido" acao={verPlano}>
          Consultas que a tabela resolve sozinha ainda funcionam.
        </Aviso>
      )}
      {estado === "completo" && (
        <AvisoLimitePlano
          recurso="classificacao"
          usado={812}
          limite={1000}
          plano="Pro"
          acao={verPlano}
        />
      )}
      {estado === "erro" && (
        <Aviso
          tom="erro"
          titulo="Não foi possível pedir a Classificação agora"
          acao={
            <Botao variante="secundario" onClick={pedir}>
              Tentar de novo
            </Botao>
          }
        >
          Nada foi cobrado do limite. Tente de novo ou volte mais tarde.
        </Aviso>
      )}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          pedir();
        }}
        className="flex flex-col gap-4"
      >
        <Campo
          rotulo="Descrição"
          erro={erro}
          ajuda="Como o produto ou serviço aparece na nota. Esta consulta consome uma Classificação do mês e não salva nada."
        >
          {(p) => (
            <CampoTexto {...p} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          )}
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Tipo">
            {(p) => (
              <Select
                {...p}
                value={tipo}
                onValueChange={setTipo}
                opcoes={[
                  { valor: "mercadoria", rotulo: "Mercadoria (NCM)" },
                  { valor: "servico", rotulo: "Serviço (NBS)" },
                ]}
              />
            )}
          </Campo>
          <Campo rotulo={tipo === "servico" ? "NBS" : "NCM"} opcional>
            {(p) => (
              <CampoTexto
                {...p}
                className="texto-codigo"
                inputMode="numeric"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
              />
            )}
          </Campo>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Botao
            variante="primario"
            type="submit"
            disabled={limite !== "livre" || fase === "pedindo"}
            aria-keyshortcuts="p"
          >
            Pedir Classificação <Tecla>p</Tecla>
          </Botao>
          {fase === "pedindo" && (
            <Botao variante="secundario" onClick={() => setFase("form")}>
              Cancelar
            </Botao>
          )}
        </div>
      </form>
      {fase === "pedindo" && (
        <p role="status" aria-busy="true" className="texto-corpo text-grafite">
          Pedindo a Classificação. A resposta da IA pode levar alguns segundos.
        </p>
      )}
      {fase === "resultado" && (
        <div className="bg-painel p-4">
          <PainelDoItem
            item={vistas}
            versaoVigente={versaoVigente}
            limite={limite}
            tabelasDesatualizadas={estado === "desatualizadas"}
            acoes={{
              confirmar: () => {},
              reabrir: () => {},
              manter: () => {},
              pedir,
              corrigir: () => {},
              editar: async () => undefined,
              excluir: () => {},
            }}
            avulsa={{
              empresas: empresas
                .filter((e) => !e.arquivada)
                .map((e) => ({ id: e.id, nome: e.razaoSocial })),
              aoSalvar: (id) => router.push(`/empresas/${id}/itens`),
            }}
          />
        </div>
      )}
    </div>
  );
};
