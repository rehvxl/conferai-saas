"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatarData, formatarMoeda } from "../../dominio/formatar";
import { anoDe } from "../../dominio/projecao";
import type { Cenario, EmpresaAtendida, Transicao, VersaoDasTabelas } from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { IconeARevisar } from "../ui/icones";
import { NavegacaoAbas } from "../ui/navegacao-abas";
import { type Coluna, TabelaDensa } from "../ui/tabela";
import { link, verPlano } from "./simulacao-comum";

export type LinhaDeCenario = { cenario: Cenario; transicao: Transicao };

export const abasDaTransicao = (empresaId: string, atual: "cenarios" | "projecao") => (
  <NavegacaoAbas
    rotulo="Visões da transição"
    abas={[
      {
        href: `/empresas/${empresaId}/transicao`,
        rotulo: "Cenários",
        atual: atual === "cenarios",
      },
      {
        href: `/empresas/${empresaId}/transicao/projecao`,
        rotulo: "Projeção da Empresa",
        atual: atual === "projecao",
      },
    ]}
  />
);

export const sugeridosDo = (c: Cenario) =>
  c.itens.filter((i) => i.estado === "sugerida" || i.estado === "a-revisar").length;

// ---- R2 Transição da Empresa atendida: Cenários ------------------------------------------------

export const CenariosDaEmpresa = ({
  empresa,
  linhas,
  estado,
  versaoVigente,
}: {
  empresa: EmpresaAtendida;
  linhas: LinhaDeCenario[];
  estado: string;
  versaoVigente: VersaoDasTabelas;
}) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/transicao`;
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const limite = estado === "limite";
  const regiao: "carregando" | "vazio" | "erro" | "completo" =
    estado === "carregando" || estado === "erro" || estado === "vazio"
      ? estado
      : linhas.length === 0
        ? "vazio"
        : "completo";
  const escolhidos = [...marcados];
  const podeComparar = escolhidos.length >= 2 && escolhidos.length <= 3;
  const novo = () => router.push(`${base}/cenarios/novo`);
  const comparar = () =>
    podeComparar && router.push(`${base}/comparar?ids=${escolhidos.join(",")}`);
  useAtalho("n", novo, { habilitado: !limite });
  useAtalho("c", comparar, { shift: true, habilitado: podeComparar });

  const colunas: Coluna<LinhaDeCenario>[] = [
    {
      id: "nome",
      titulo: "Cenário",
      celula: ({ cenario: c }) => (
        <Link href={`${base}/cenarios/${c.id}`} className={link}>
          {c.nome}
        </Link>
      ),
    },
    { id: "uf", titulo: "UF de destino", celula: ({ cenario: c }) => c.ufDestino },
    {
      id: "itens",
      titulo: "Itens",
      tipo: "numero",
      celula: ({ cenario: c }) => (
        <span className="inline-flex items-center justify-end gap-2">
          {sugeridosDo(c) > 0 && (
            <span className="texto-rotulo inline-flex items-center gap-1 text-aviso-texto">
              <IconeARevisar width={14} height={14} />
              {sugeridosDo(c)} sugerido{sugeridosDo(c) > 1 ? "s" : ""}
            </span>
          )}
          {c.itens.length}
        </span>
      ),
    },
    {
      id: "base",
      titulo: "Base anual",
      tipo: "numero",
      celula: ({ transicao: t }) => formatarMoeda(t.base),
    },
    {
      id: "carga",
      titulo: "CBS e IBS em 2033",
      tipo: "numero",
      celula: ({ transicao: t }) => formatarMoeda(anoDe(t, 2033).novos),
    },
    {
      id: "em",
      titulo: "Atualizado em",
      tipo: "codigo",
      celula: ({ cenario: c }) => formatarData(c.atualizadoEm),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        titulo="Transição da reforma"
        descricao={
          <>
            Cenários de {empresa.nomeCurto}: mix de Itens, volumes e UF de destino, ano a ano de
            2026 a 2033.
          </>
        }
        acoes={
          <>
            <Botao variante="primario" disabled={limite} onClick={novo} aria-keyshortcuts="n">
              Novo Cenário <Tecla>n</Tecla>
            </Botao>
            <Botao
              variante="secundario"
              disabled={!podeComparar}
              onClick={comparar}
              aria-keyshortcuts="Shift+C"
            >
              Comparar <Tecla>Shift C</Tecla>
            </Botao>
          </>
        }
      />
      {abasDaTransicao(empresa.id, "cenarios")}
      {limite && (
        <AvisoLimitePlano
          recurso="simulacao"
          usado={20}
          limite={20}
          plano="Gratuito"
          acao={verPlano}
        />
      )}
      {estado === "desatualizadas" && (
        <AvisoTabelasDesatualizadas ultimaSincronizacao="12/11/2026" versaoId={versaoVigente.id} />
      )}
      {escolhidos.length > 3 && (
        <Aviso tom="aviso" titulo="Compare até três Cenários de cada vez">
          Desmarque {escolhidos.length - 3} para liberar a comparação.
        </Aviso>
      )}
      {regiao === "completo" && (
        <p className="texto-legenda max-w-prose text-grafite">
          Marque dois ou três Cenários para compará-los lado a lado. Salvar um Cenário conta como
          uma Simulação do mês; comparar, a Projeção e o PDF não contam.
        </p>
      )}
      <TabelaDensa
        rotulo="Cenários da Empresa atendida"
        colunas={colunas}
        linhas={regiao === "completo" ? linhas : []}
        idDa={({ cenario: c }) => c.id}
        rotuloDaLinha={({ cenario: c }) => c.nome}
        selecionadas={marcados}
        aoSelecionar={setMarcados}
        aoAbrir={({ cenario: c }) => router.push(`${base}/cenarios/${c.id}`)}
        alturaMaxima="max-h-none"
        regiao={
          regiao === "completo" ? undefined : (
            <RegiaoComEstados
              estado={regiao}
              carregando={{ titulo: "Carregando Cenários", linhas: 4 }}
              vazio={{
                titulo: "Nenhum Cenário nesta Empresa atendida",
                descricao:
                  "Monte um Cenário com Itens do catálogo, volumes e UF de destino para ver a transição ano a ano.",
                acao: { rotulo: "Novo Cenário", href: `${base}/cenarios/novo` },
              }}
              erro={{
                titulo: "Não foi possível carregar os Cenários",
                descricao: "O servidor não respondeu. Nada foi alterado.",
                acao: { rotulo: "Tentar de novo", href: base },
              }}
            >
              {null}
            </RegiaoComEstados>
          )
        }
      />
    </div>
  );
};
