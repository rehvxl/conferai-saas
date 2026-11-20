"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { formatarData } from "../../dominio/formatar";
import { estadoDoItem, type Item, type VersaoDasTabelas } from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { useAtalho } from "../painel/atalhos";
import { Aviso, AvisoResponsabilidade } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { CitacaoBaseLegal } from "../ui/citacao-base-legal";
import { Definicoes } from "../ui/definicoes";
import { HistoricoEventos } from "../ui/historico-eventos";
import { SeloEstado } from "../ui/selo-estado";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";

export type AcoesDoItem = {
  confirmar: () => void;
  reabrir: () => void;
  manter: () => void;
  pedir: () => void;
  corrigir: (codigos: { cst: string; cClassTrib: string }) => void;
  // Devolve a mensagem de erro quando a API recusa; o formulário só fecha se não houver.
  editar: (dados: {
    descricao: string;
    codigoInformado: string;
    unidade: string;
  }) => Promise<string | undefined>;
  excluir: () => void;
};

// Bloqueio no ponto de uso (7.4): ler e editar continuam; só pedir a Classificação depende do limite.
export type LimiteDaClassificacao = "livre" | "plano" | "gasto-ia";

const confiancaPorExtenso = { alta: "alta", média: "média", baixa: "baixa" } as const;

// Painel do Item (arquitetura de informação, 6.4), na ordem rígida: identificação, estado, Classificação,
// rastreabilidade (na primeira dobra, junto da Classificação), justificativa, decisão com o aviso de
// responsabilidade, aviso de Versão, histórico, Simular este Item. É a mesma informação no painel de I1
// e na página inteira de I2. `c` confirma só aqui, com a base legal e a Versão à vista (D9).
export const PainelDoItem = ({
  item,
  versaoVigente,
  limite,
  tabelasDesatualizadas,
  pedindo,
  erroDaIa,
  acoes,
  avulsa,
}: {
  // Classificação avulsa (I6): sem identificação de Item, sem histórico, e "Salvar como Item" no lugar
  // de Confirmar (arquitetura de informação, 6.4).
  avulsa?: {
    empresas: { id: string; nome: string }[];
    aoSalvar: (empresaId: string) => void | Promise<void>;
    // Padrão: "O Item salvo entra sugerido..."; a integração com a API diz o que de fato acontece.
    legenda?: string;
  };
  item: Item;
  versaoVigente: VersaoDasTabelas;
  limite: LimiteDaClassificacao;
  tabelasDesatualizadas?: boolean;
  pedindo?: boolean;
  erroDaIa?: boolean;
  acoes: AcoesDoItem;
}) => {
  const estado = estadoDoItem(item);
  const c = item.classificacao;
  const [corrigindo, setCorrigindo] = useState(false);
  const [editando, setEditando] = useState(false);
  const bloqueado = limite !== "livre";
  const idMotivo = useId();

  useAtalho("c", acoes.confirmar, {
    habilitado: !avulsa && c?.estado === "sugerida" && !corrigindo && !editando,
  });
  useAtalho("e", () => setCorrigindo(true), {
    habilitado: !avulsa && c?.estado === "sugerida" && !corrigindo && !editando,
  });
  useAtalho("r", acoes.reabrir, { habilitado: c?.estado === "confirmada" });
  useAtalho("p", acoes.pedir, { habilitado: !c && !bloqueado && !pedindo });

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Identificação */}
      {avulsa ? (
        <div className="flex flex-col gap-1">
          <h2 className="texto-titulo-bloco">{item.descricao}</h2>
          <p className="texto-legenda text-grafite">
            Consulta avulsa, {item.tipo === "servico" ? "NBS" : "NCM"} informado{" "}
            <span className="texto-codigo">{item.codigoInformado ?? "não informado"}</span>. Não
            fica salva em nenhuma Empresa atendida.
          </p>
        </div>
      ) : editando ? (
        <FormularioDeEdicao
          item={item}
          aoSalvar={async (d) => {
            const erro = await acoes.editar(d);
            if (erro) return erro;
            setEditando(false);
          }}
          aoCancelar={() => setEditando(false)}
        />
      ) : (
        <div className="flex flex-col gap-1">
          <h2 className="texto-titulo-bloco">{item.descricao}</h2>
          <p className="texto-legenda text-grafite">
            {item.tipo === "servico" ? "NBS" : "NCM"} informado{" "}
            <span className="texto-codigo">{item.codigoInformado ?? "não informado"}</span>, unidade{" "}
            <span className="texto-codigo">{item.unidade}</span>
          </p>
          <div className="flex gap-1">
            <Botao variante="fantasma" onClick={() => setEditando(true)}>
              Editar Item
            </Botao>
            {!item.comDecisao && (
              <Botao variante="fantasma" onClick={acoes.excluir}>
                Excluir Item
              </Botao>
            )}
          </div>
          {item.comDecisao && (
            <p className="texto-legenda max-w-prose text-grafite">
              Este Item não pode ser excluído: a Classificação dele tem histórico de decisões, e o
              histórico não se apaga. Se a Classificação estiver errada, reabra ou corrija.
            </p>
          )}
        </div>
      )}

      {/* 2. Estado, em texto */}
      {c ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <SeloEstado
            estado={
              estado === "sem-classificacao"
                ? "sugerida"
                : estado === "a-revisar"
                  ? "a-revisar"
                  : estado
            }
            origem={c.origem}
          />
          {estado === "a-revisar" && (
            <span className="texto-legenda text-grafite">
              Sugerida {c.origem === "ia" ? "por IA" : "por regra"}, marcada a revisar
            </span>
          )}
        </div>
      ) : (
        <p className="texto-rotulo">Sem Classificação</p>
      )}
      {c?.aRevisar && (
        <Aviso tom="aviso" titulo="A revisar">
          {c.aRevisar.motivo}
        </Aviso>
      )}

      {pedindo && (
        <p role="status" className="texto-corpo text-grafite">
          Pedindo a Classificação. A resposta da IA pode levar alguns segundos.
        </p>
      )}
      {erroDaIa && (
        <Aviso
          tom="erro"
          titulo="Não foi possível pedir a Classificação agora"
          acao={
            <Botao variante="secundario" onClick={acoes.pedir}>
              Tentar de novo
            </Botao>
          }
        >
          O Item continua sem Classificação. Tente de novo ou classifique mais tarde.
        </Aviso>
      )}

      {c && (
        <>
          {/* 3. Classificação proposta ou confirmada */}
          {corrigindo ? (
            <FormularioDeCorrecao
              inicial={{ cst: c.codigos.cst, cClassTrib: c.codigos.cClassTrib }}
              aoSalvar={(codigos) => {
                acoes.corrigir(codigos);
                setCorrigindo(false);
              }}
              aoCancelar={() => setCorrigindo(false)}
            />
          ) : (
            <Definicoes
              itens={[
                {
                  rotulo: item.tipo === "servico" ? "NBS" : "NCM",
                  valor: <span className="texto-codigo">{c.codigos.ncmNbs}</span>,
                },
                { rotulo: "CST", valor: <span className="texto-codigo">{c.codigos.cst}</span> },
                {
                  rotulo: "cClassTrib",
                  valor: <span className="texto-codigo">{c.codigos.cClassTrib}</span>,
                },
              ]}
            />
          )}

          {/* 4. Rastreabilidade, junto da Classificação, na primeira dobra */}
          <BlocoRastreabilidade
            versao={c.versao}
            baseLegal={c.baseLegal}
            origem={c.origem}
            estado={estado === "sem-classificacao" ? "sugerida" : estado}
            confirmadaPor={c.confirmadaPor}
            confirmadaEm={c.confirmadaEm && formatarData(c.confirmadaEm)}
          />
          <CitacaoBaseLegal {...c.baseLegal} />
          {tabelasDesatualizadas && <SeloVersaoTabelas versao={c.versao} desatualizada />}

          {/* 5. Justificativa, confiança e checagem */}
          {c.origem === "ia" ? (
            <div className="flex flex-col gap-1">
              <p className="texto-rotulo">
                Justificativa, confiança{" "}
                {c.confianca ? confiancaPorExtenso[c.confianca] : "não informada"}
              </p>
              <p className="texto-corpo max-w-prose">{c.justificativa}</p>
            </div>
          ) : (
            <p className="texto-legenda text-grafite">
              Resposta única da tabela para o NCM informado: a Classificação vem da regra, sem IA.
            </p>
          )}
          <p className="texto-legenda text-grafite">
            {c.vinculada === false || c.aRevisar?.motivo.startsWith("A validação")
              ? "Checagem contra a Versão: o cClassTrib não foi encontrado para este NCM."
              : "Checagem contra a Versão: o cClassTrib existe para este NCM."}
          </p>
        </>
      )}

      {/* 6. Decisão, ao lado do aviso de responsabilidade */}
      {avulsa && c && <AvulsaSalvar avulsa={avulsa} />}
      {!avulsa && c?.estado === "sugerida" && !corrigindo && (
        <div className="flex flex-col gap-3">
          <AvisoResponsabilidade />
          <div className="flex flex-wrap gap-2">
            <Botao variante="primario" onClick={acoes.confirmar} aria-keyshortcuts="c">
              Confirmar Classificação <Tecla>c</Tecla>
            </Botao>
            <Botao variante="secundario" onClick={() => setCorrigindo(true)} aria-keyshortcuts="e">
              Corrigir <Tecla>e</Tecla>
            </Botao>
          </div>
        </div>
      )}
      {!avulsa && c?.estado === "confirmada" && !item.afetadoPorVersaoId && (
        <div>
          <Botao variante="secundario" onClick={acoes.reabrir} aria-keyshortcuts="r">
            Reabrir <Tecla>r</Tecla>
          </Botao>
        </div>
      )}
      {!avulsa && !c && !pedindo && (
        <div className="flex flex-col gap-2">
          <div>
            <Botao
              variante="primario"
              disabled={bloqueado}
              aria-describedby={bloqueado ? idMotivo : undefined}
              onClick={acoes.pedir}
              aria-keyshortcuts="p"
            >
              Pedir Classificação <Tecla>p</Tecla>
            </Botao>
          </div>
          {bloqueado && (
            <p id={idMotivo} className="texto-legenda text-grafite">
              {limite === "plano"
                ? "O limite de Classificações do mês foi atingido. Ler e editar continuam. "
                : "O limite de uso de IA desta Conta foi atingido. Itens que a tabela resolve sozinha ainda podem ser classificados. "}
              <Link href="/conta/plano" className="text-nota underline underline-offset-2">
                Ver Plano
              </Link>
            </p>
          )}
        </div>
      )}

      {/* 7. Aviso de Versão */}
      {item.afetadoPorVersaoId && (
        <div className="flex flex-col gap-3">
          <Aviso tom="info" titulo={`Afetado pela Versão ${item.afetadoPorVersaoId}`}>
            Mudou: a redução do cClassTrib passou de 60,0000% para 30,0000%.{" "}
            <Link
              href={`/tabelas/versoes/comparar?de=${c?.versao.id ?? versaoVigente.id}&para=${item.afetadoPorVersaoId}`}
              className="underline underline-offset-2"
            >
              Ver o que mudou
            </Link>
            . Manter registra a sua revisão no histórico e a Classificação continua confirmada.
          </Aviso>
          <div className="flex flex-wrap gap-2">
            <Botao variante="primario" onClick={acoes.manter}>
              Manter confirmada, revisada na Versão {item.afetadoPorVersaoId}
            </Botao>
            <Botao variante="secundario" onClick={acoes.reabrir} aria-keyshortcuts="r">
              Reabrir <Tecla>r</Tecla>
            </Botao>
          </div>
        </div>
      )}

      {/* 8. Histórico */}
      {!avulsa && <HistoricoEventos eventos={item.historico} />}

      {/* 9. Simular este Item */}
      {item.empresaId && c && (
        <Link
          href={`/empresas/${item.empresaId}/simulacoes/nova?item=${item.id}`}
          className="texto-rotulo w-fit text-nota underline underline-offset-2"
        >
          Simular este Item
        </Link>
      )}
    </div>
  );
};

const AvulsaSalvar = ({
  avulsa,
}: {
  avulsa: NonNullable<Parameters<typeof PainelDoItem>[0]["avulsa"]>;
}) => {
  const [empresaId, setEmpresaId] = useState(avulsa.empresas[0]?.id ?? "");
  return (
    <div className="flex flex-col gap-3">
      <AvisoResponsabilidade />
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1">
          <Campo rotulo="Salvar como Item de">
            {(p) => (
              <Select
                {...p}
                value={empresaId}
                onValueChange={setEmpresaId}
                opcoes={avulsa.empresas.map((e) => ({ valor: e.id, rotulo: e.nome }))}
              />
            )}
          </Campo>
        </div>
        <Botao variante="primario" onClick={() => avulsa.aoSalvar(empresaId)}>
          Salvar como Item
        </Botao>
      </div>
      <p className="texto-legenda text-grafite">
        {avulsa.legenda ??
          "O Item salvo entra sugerido. Só você o torna confirmado, no painel do Item."}
      </p>
    </div>
  );
};

const FormularioDeCorrecao = ({
  inicial,
  aoSalvar,
  aoCancelar,
}: {
  inicial: { cst: string; cClassTrib: string };
  aoSalvar: (c: { cst: string; cClassTrib: string }) => void;
  aoCancelar: () => void;
}) => {
  const [cClassTrib, setCClassTrib] = useState(inicial.cClassTrib);
  const [erro, setErro] = useState<string>();
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(cClassTrib))
      return setErro("O cClassTrib tem 6 dígitos. Confira na tabela.");
    // O CST é o da tabela para o cClassTrib: a API o define; aqui segue o que já estava.
    aoSalvar({ cst: inicial.cst, cClassTrib });
  };
  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-3">
      <p className="texto-rotulo">Corrigir a Classificação antes de confirmar</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="cClassTrib" erro={erro}>
          {(p) => (
            <CampoTexto
              {...p}
              className="texto-codigo"
              value={cClassTrib}
              onChange={(e) => {
                setCClassTrib(e.target.value);
                setErro(undefined);
              }}
            />
          )}
        </Campo>
      </div>
      <p className="texto-legenda text-grafite">O CST vem da tabela, conforme o cClassTrib.</p>
      <div className="flex gap-2">
        <Botao variante="primario" type="submit">
          Salvar correção
        </Botao>
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
};

const FormularioDeEdicao = ({
  item,
  aoSalvar,
  aoCancelar,
}: {
  item: Item;
  aoSalvar: (d: {
    descricao: string;
    codigoInformado: string;
    unidade: string;
  }) => Promise<string | undefined>;
  aoCancelar: () => void;
}) => {
  const [descricao, setDescricao] = useState(item.descricao);
  const [codigo, setCodigo] = useState(item.codigoInformado ?? "");
  const [unidade, setUnidade] = useState(item.unidade);
  const [erro, setErro] = useState<string>();
  const [erroDoCodigo, setErroDoCodigo] = useState<string>();
  const [falhou, setFalhou] = useState<string>();
  const [salvando, setSalvando] = useState(false);
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!descricao.trim()) return setErro("Digite a descrição do Item.");
        const digitos = item.tipo === "servico" ? 9 : 8;
        const so = codigo.replace(/\D/g, "");
        if (codigo && so.length !== digitos)
          return setErroDoCodigo(
            `O ${item.tipo === "servico" ? "NBS" : "NCM"} tem ${digitos} dígitos. Confira ou deixe em branco.`,
          );
        setSalvando(true);
        setFalhou(
          (await aoSalvar({ descricao: descricao.trim(), codigoInformado: codigo, unidade })) ||
            undefined,
        );
        setSalvando(false);
      }}
    >
      <Campo rotulo="Descrição" erro={erro}>
        {(p) => (
          <CampoTexto
            {...p}
            value={descricao}
            onChange={(e) => {
              setDescricao(e.target.value);
              setErro(undefined);
            }}
          />
        )}
      </Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo={item.tipo === "servico" ? "NBS" : "NCM"} opcional erro={erroDoCodigo}>
          {(p) => (
            <CampoTexto
              {...p}
              className="texto-codigo"
              value={codigo}
              onChange={(e) => {
                setCodigo(e.target.value);
                setErroDoCodigo(undefined);
              }}
            />
          )}
        </Campo>
        <Campo rotulo="Unidade">
          {(p) => (
            <Select
              {...p}
              value={unidade}
              onValueChange={setUnidade}
              opcoes={["UN", "CX", "KG", "RL", "HR"].map((u) => ({ valor: u, rotulo: u }))}
            />
          )}
        </Campo>
      </div>
      {falhou && (
        <Aviso tom="erro" titulo="Não foi possível salvar o Item">
          {falhou}
        </Aviso>
      )}
      <div className="flex gap-2">
        <Botao variante="primario" type="submit" disabled={salvando}>
          Salvar Item
        </Botao>
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
};
