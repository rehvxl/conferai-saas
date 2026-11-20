"use client";

import Link from "next/link";
import { useState } from "react";
import { formatarMoeda } from "../../dominio/formatar";
import {
  baseAnualDoItem,
  calcularTransicao,
  entradaDoCenario,
  ufsDeDestino,
} from "../../dominio/projecao";
import type {
  Cenario,
  EmpresaAtendida,
  ItemDoCenario,
  VersaoDasTabelas,
} from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { RegiaoComEstados } from "../painel/regiao";
import {
  AvisoSemCargaAtual,
  CamposDaCargaAtual,
  PremissasDaTransicao,
  ResumoDaTransicao,
  TabelaDaTransicao,
  usarCargaAtual,
} from "../transicao/comum";
import { barrasDaTransicao, descricaoDaTransicao } from "../transicao/series";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { CabecalhoPagina } from "../ui/cabecalho-pagina";
import { Campo, CampoTexto, Checkbox, Select } from "../ui/campo";
import { EstadoRegiao } from "../ui/estado-regiao";
import { GraficoDeBarrasEmpilhadas } from "../ui/grafico";
import { RegiaoRolavel } from "../ui/regiao-rolavel";
import { SeloEstado } from "../ui/selo-estado";
import { AvisoDeDependencia, estadoVisual, link, Secao, verPlano } from "./simulacao-comum";

type Linha = { item: ItemDoCenario; marcado: boolean; valor: string; volume: string };

const decimalValido = (t: string) =>
  /^\d+([.,]\d{1,2})?$/.test(t.trim()) && Number(t.replace(",", ".")) > 0;
const volumeValido = (t: string) => /^\d+$/.test(t.trim());

const ufs = ufsDeDestino.map((u) => ({ valor: u, rotulo: u }));

// ---- R3 Cenário: montar e editar ---------------------------------------------------------------

// O resultado recalcula a cada mudança (na integração, chamada ao motor com pausa na digitação). Salvar
// conta como uma Simulação do mês (suposição registrada em `prototipos-onda2.md`).
export const EditorDeCenario = ({
  empresa,
  cenario,
  catalogo,
  versaoVigente,
  estado,
}: {
  empresa: EmpresaAtendida;
  cenario: Cenario;
  catalogo: ItemDoCenario[];
  versaoVigente: VersaoDasTabelas;
  estado: string;
}) => {
  const novo = cenario.id === "novo";
  const base = `/empresas/${empresa.id}/transicao`;
  const [nome, setNome] = useState(cenario.nome);
  const [uf, setUf] = useState(cenario.ufDestino);
  const carga = usarCargaAtual(cenario.cargaAtual);
  // Os Itens do Cenário aparecem sempre; o resto do catálogo, até 16 linhas (o painel real tem busca).
  const [linhas, setLinhas] = useState<Linha[]>(() => {
    const doCenario = new Map(cenario.itens.map((i) => [i.itemId, i]));
    const pool = [...cenario.itens, ...catalogo.filter((i) => !doCenario.has(i.itemId))].slice(
      0,
      Math.max(16, cenario.itens.length),
    );
    return pool.map((item) => ({
      item,
      marcado: doCenario.has(item.itemId),
      valor: item.valorUnitario,
      volume: String(item.quantidadeMensal),
    }));
  });
  const [erros, setErros] = useState<string[]>([]);
  const [salvo, setSalvo] = useState(false);
  const limite = estado === "limite";
  const falhaDoMotor = estado === "erro-motor";

  const marcadas = linhas.filter((l) => l.marcado);
  const invalida = (l: Linha) => l.marcado && (!decimalValido(l.valor) || !volumeValido(l.volume));
  const itensAtuais: ItemDoCenario[] = marcadas
    .filter((l) => !invalida(l))
    .map((l) => ({
      ...l.item,
      valorUnitario: l.valor.trim().replace(",", "."),
      quantidadeMensal: Number(l.volume),
    }));
  // Conta barata (oito anos, poucos Itens): recalcula a cada render, sem memória.
  const t = calcularTransicao(
    entradaDoCenario({ itens: itensAtuais, ufDestino: uf, cargaAtual: carga.carga }),
  );
  const sugeridas = marcadas.filter(
    (l) => l.item.estado === "sugerida" || l.item.estado === "a-revisar",
  );
  const mudar = (id: string, p: Partial<Linha>) => {
    setSalvo(false);
    setLinhas((ls) => ls.map((l) => (l.item.itemId === id ? { ...l, ...p } : l)));
  };

  const salvar = () => {
    const e: string[] = [];
    if (!nome.trim()) e.push("Dê um nome ao Cenário.");
    if (!marcadas.length) e.push("Escolha pelo menos um Item do catálogo.");
    if (marcadas.some(invalida))
      e.push(
        "Corrija o valor e o volume mensal dos Itens marcados: valor maior que zero, como 12,50, e volume em número inteiro.",
      );
    if (carga.erroFederal || carga.erroSubnacional) e.push("Corrija a carga atual informada.");
    setErros(e);
    setSalvo(e.length === 0 && !limite);
  };

  const semItens = itensAtuais.length === 0;
  const regiao: "carregando" | "completo" = estado === "carregando" ? "carregando" : "completo";

  return (
    <RegiaoComEstados
      estado={regiao}
      carregando={{ titulo: "Carregando o Cenário", linhas: 6 }}
      vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
      erro={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          salvar();
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            salvar();
          }
        }}
        className="flex flex-col gap-6"
      >
        <CabecalhoPagina
          titulo={novo ? "Novo Cenário" : nome || "Cenário sem nome"}
          descricao={`Transição de ${empresa.nomeCurto}, de 2026 a 2033.`}
          acoes={
            <>
              <Botao asChild variante="secundario">
                <Link href={base}>Voltar aos Cenários</Link>
              </Botao>
              <Botao
                variante="primario"
                type="submit"
                disabled={limite}
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                Salvar Cenário <Tecla>Ctrl/⌘ Enter</Tecla>
              </Botao>
            </>
          }
        />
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
          <AvisoTabelasDesatualizadas
            ultimaSincronizacao="12/11/2026"
            versaoId={versaoVigente.id}
          />
        )}
        {erros.length > 0 && (
          <Aviso tom="erro" titulo="O Cenário não foi salvo">
            {erros.join(" ")}
          </Aviso>
        )}
        {salvo && (
          <Aviso
            tom="sucesso"
            titulo="Cenário salvo"
            acao={
              <Botao asChild variante="secundario">
                <Link href={base}>Ver os Cenários</Link>
              </Botao>
            }
          >
            Contou como uma Simulação do mês.
          </Aviso>
        )}

        <BlocoRastreabilidade
          versao={{ id: versaoVigente.id, data: versaoVigente.data }}
          extras={[
            { rotulo: "Cronograma", valor: `Da Versão ${versaoVigente.id}, de 2026 a 2033` },
            { rotulo: "Base legal", valor: "Do cClassTrib de cada Item, na Classificação" },
          ]}
        />

        <Secao titulo="Cenário">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Campo rotulo="Nome do Cenário">
              {(p) => (
                <CampoTexto
                  {...p}
                  value={nome}
                  onChange={(e) => {
                    setSalvo(false);
                    setNome(e.target.value);
                  }}
                />
              )}
            </Campo>
            <Campo rotulo="UF de destino">
              {(p) => <Select {...p} value={uf} onValueChange={setUf} opcoes={ufs} />}
            </Campo>
          </div>
          <CamposDaCargaAtual c={carga} />
        </Secao>

        <Secao titulo="Itens do Cenário">
          <p className="texto-legenda max-w-prose text-grafite">
            Marque os Itens do catálogo e informe o valor unitário e o volume mensal de cada um.
            Itens sem Classificação não aparecem: classifique-os primeiro.
          </p>
          <RegiaoRolavel rotulo="Itens do Cenário" className="overflow-x-auto">
            <table className="texto-tabela w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-borda">
                  <th scope="col" className="w-10 px-2">
                    <span className="sr-only">Incluir</span>
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Item
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Estado da Classificação
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                    cClassTrib
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                    Valor unitário, R$
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                    Volume mensal
                  </th>
                  <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                    Base anual
                  </th>
                </tr>
              </thead>
              <tbody id="itens-do-cenario" tabIndex={-1}>
                {linhas.map((l) => {
                  const ruim = invalida(l);
                  return (
                    <tr key={l.item.itemId} className="border-b border-divisor align-middle">
                      <td className="px-2">
                        <Checkbox
                          aria-label={`Incluir ${l.item.descricao}`}
                          checked={l.marcado}
                          onCheckedChange={(v) => mudar(l.item.itemId, { marcado: v === true })}
                        />
                      </td>
                      <td className="min-w-56 px-3 py-1.5">{l.item.descricao}</td>
                      <td className="px-3 py-1.5">
                        <SeloEstado estado={estadoVisual(l.item.estado)} />
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <span className="texto-codigo">{l.item.cClassTrib}</span>
                      </td>
                      <td className="px-3 py-1.5">
                        <CampoTexto
                          aria-label={`Valor unitário de ${l.item.descricao}`}
                          aria-invalid={ruim && !decimalValido(l.valor) ? true : undefined}
                          className="texto-numero w-28 text-right"
                          inputMode="decimal"
                          disabled={!l.marcado}
                          value={l.valor}
                          onChange={(e) => mudar(l.item.itemId, { valor: e.target.value })}
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <CampoTexto
                          aria-label={`Volume mensal de ${l.item.descricao}`}
                          aria-invalid={ruim && !volumeValido(l.volume) ? true : undefined}
                          className="texto-numero w-24 text-right"
                          inputMode="numeric"
                          disabled={!l.marcado}
                          value={l.volume}
                          onChange={(e) => mudar(l.item.itemId, { volume: e.target.value })}
                        />
                      </td>
                      <td className="texto-numero whitespace-nowrap px-3 py-1.5 text-right">
                        {l.marcado && !ruim
                          ? formatarMoeda(
                              baseAnualDoItem({
                                valorUnitario: l.valor.replace(",", "."),
                                quantidadeMensal: Number(l.volume),
                              }),
                            )
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </RegiaoRolavel>
        </Secao>

        {sugeridas.length > 0 && (
          <AvisoDeDependencia itens={sugeridas.map((l) => ({ descricao: l.item.descricao }))} />
        )}

        <Secao titulo="Resultado ano a ano">
          {falhaDoMotor ? (
            <EstadoRegiao
              tipo="erro"
              faixa
              titulo="Não foi possível calcular a transição"
              descricao="O motor não respondeu. Os dados do Cenário foram mantidos."
              acao={{ rotulo: "Tentar de novo", aoClicar: () => {} }}
            />
          ) : semItens ? (
            <EstadoRegiao
              tipo="vazio"
              titulo="Este Cenário não tem Itens"
              descricao="Marque Itens do catálogo, com valor e volume, para ver a transição ano a ano."
              acao={{
                rotulo: "Escolher Itens do catálogo",
                aoClicar: () => document.getElementById("itens-do-cenario")?.focus(),
              }}
            />
          ) : (
            <>
              {!carga.carga && <AvisoSemCargaAtual />}
              <ResumoDaTransicao transicao={t} />
              <TabelaDaTransicao transicao={t} />
              <GraficoDeBarrasEmpilhadas
                titulo={
                  carga.carga
                    ? "Carga por ano, do antes a 2033"
                    : "CBS e IBS por ano, de 2026 a 2033"
                }
                descricao={descricaoDaTransicao(t)}
                {...barrasDaTransicao(t)}
              />
              <PremissasDaTransicao
                transicao={t}
                linhas={[
                  {
                    rotulo: "Base anual",
                    valor: (
                      <span className="texto-numero">
                        {formatarMoeda(t.base)}, de {itensAtuais.length} Itens
                      </span>
                    ),
                  },
                ]}
              />
            </>
          )}
        </Secao>
        {!novo && (
          <p className="texto-corpo">
            <Link href={`${base}/comparar?ids=${cenario.id}`} className={link}>
              Comparar com outro Cenário
            </Link>
          </p>
        )}
      </form>
    </RegiaoComEstados>
  );
};
