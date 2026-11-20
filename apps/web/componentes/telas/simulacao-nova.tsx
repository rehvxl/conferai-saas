"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  type LinhaEnviada,
  type Operacao,
  type Recusa,
  salvarAvulsaNaEmpresa,
  simularAvulsa,
  simularNaEmpresa,
  versaoDaData,
} from "../../app/(painel)/simulacao/acoes";
import type { Sincronizacao } from "../../dominio/tabelas";
import type {
  EmpresaAtendida,
  EstadoDoItem,
  Item,
  Simulacao,
  VersaoTabelas,
} from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Checkbox, MensagemErro, Select } from "../ui/campo";
import { RegiaoRolavel } from "../ui/regiao-rolavel";
import { SeloEstado } from "../ui/selo-estado";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import {
  AvisoDeDependencia,
  AvisosDoContexto,
  estadoVisual,
  link,
  Secao,
  type UsoDoPlano,
  verPlano,
} from "./simulacao-comum";
import { ResultadoDaSimulacao } from "./simulacao-resultado";

// ---- S2 e S3 Nova Simulação --------------------------------------------------------------------

type LinhaDoFormulario = {
  chave: string;
  itemId?: string;
  descricao: string;
  estado: EstadoDoItem;
  cClassTrib: string;
  // NCM (8 dígitos) ou NBS (9), só na Simulação avulsa.
  codigo: string;
  marcado: boolean;
  valor: string;
  quantidade: string;
};

const ufs = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
].map((u) => ({ valor: u, rotulo: u }));

const linhaAvulsa = (n: number): LinhaDoFormulario => ({
  chave: `a${n}`,
  descricao: "",
  estado: "confirmada",
  cClassTrib: "",
  codigo: "",
  marcado: true,
  valor: "",
  quantidade: "1",
});

const decimalPositivo = (t: string, casas: number) => {
  const v = t.trim().replace(",", ".");
  return new RegExp(`^\\d+(\\.\\d{1,${casas}})?$`).test(v) && Number(v) > 0;
};

const PROTOTIPO_SEM_MOTOR = "O motor não respondeu. Os dados enviados foram mantidos.";

export const FormularioDeSimulacao = ({
  empresa,
  itens,
  preSelecionados,
  versaoVigente,
  estado,
  empresas,
  semClassificacao,
  integrado = false,
  hoje,
  uso,
  sincronizacao,
}: {
  empresa?: EmpresaAtendida;
  itens: Item[];
  preSelecionados: string[];
  versaoVigente: VersaoTabelas;
  estado: string;
  empresas: EmpresaAtendida[];
  semClassificacao: number;
  integrado?: boolean;
  // Data civil de hoje (AAAA-MM-DD): a data padrão da operação.
  hoje: string;
  uso?: UsoDoPlano;
  sincronizacao?: Sincronizacao;
}) => {
  const router = useRouter();
  const avulsa = !empresa;
  const [data, setData] = useState(hoje);
  const [uf, setUf] = useState(integrado && empresa ? empresa.uf : "SP");
  const [municipio, setMunicipio] = useState(integrado ? (empresa?.municipio ?? "") : "Campinas");
  // `null`: nenhuma Versão das tabelas cobre a data escolhida.
  const [versao, setVersao] = useState<VersaoTabelas | null>(versaoVigente);
  const [linhas, setLinhas] = useState<LinhaDoFormulario[]>(
    avulsa
      ? [linhaAvulsa(1)]
      : itens.map((i) => ({
          chave: i.id,
          itemId: i.id,
          descricao: i.descricao,
          estado: i.classificacao
            ? i.classificacao.aRevisar
              ? "a-revisar"
              : i.classificacao.estado
            : "sem-classificacao",
          cClassTrib: i.classificacao?.codigos.cClassTrib ?? "",
          codigo: "",
          marcado: preSelecionados.includes(i.id),
          valor: preSelecionados.includes(i.id) ? "1000.00" : "",
          quantidade: "1",
        })),
  );
  const [erro, setErro] = useState<string>();
  // Recusa do servidor: a mensagem geral e, por linha, o motivo (o motor aponta o Item pelo índice).
  const [falha, setFalha] = useState<{ mensagem: string; recusada: boolean }>();
  const [errosDasLinhas, setErrosDasLinhas] = useState<Record<string, string>>({});
  const [limiteAtingido, setLimiteAtingido] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [resultado, setResultado] = useState<{
    simulacao: Simulacao;
    op: Operacao;
    enviadas: LinhaEnviada[];
  }>();
  // Só nos protótipos: `?simular=erro-motor` mostra o motor fora do ar até tentar de novo.
  const [motorForaDoAr, setMotorForaDoAr] = useState(!integrado && estado === "erro-motor");
  const limite = estado === "limite" || uso?.situacao === "atingido" || limiteAtingido;
  const marcadas = linhas.filter((l) => l.marcado);
  const sugeridas = marcadas.filter((l) => l.estado === "sugerida" || l.estado === "a-revisar");
  const resultadoRef = useRef<HTMLDivElement>(null);

  // A Versão usada é a vigente na data da operação (D4): a tela a diz antes de simular.
  useEffect(() => {
    if (!integrado) return;
    if (data === hoje) return setVersao(versaoVigente);
    let atual = true;
    versaoDaData(data)
      .then((v) => atual && setVersao(v))
      .catch(() => atual && setVersao(versaoVigente));
    return () => {
      atual = false;
    };
  }, [integrado, data, hoje, versaoVigente]);

  useEffect(() => {
    if (resultado) resultadoRef.current?.scrollIntoView({ block: "start" });
  }, [resultado]);

  const mudar = (chave: string, p: Partial<LinhaDoFormulario>) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...p } : l)));

  const aposRecusa = (r: Recusa, enviadas: LinhaDoFormulario[]) => {
    if (r.codigo === "limite_do_plano_atingido") setLimiteAtingido(true);
    setErrosDasLinhas(
      Object.fromEntries(
        r.porItem.flatMap((p) => {
          const linha = enviadas[p.indice];
          return linha ? [[linha.chave, p.mensagem]] : [];
        }),
      ),
    );
    setFalha({ mensagem: r.erro, recusada: r.porItem.length > 0 });
  };

  const simular = async (depoisDaFalha = false) => {
    if (limite || calculando) return;
    if (!versao) return setErro("Nenhuma Versão das tabelas cobre a data da operação.");
    if (!marcadas.length) return setErro("Escolha pelo menos um Item para simular.");
    if (marcadas.some((l) => !decimalPositivo(l.valor, 2)))
      return setErro("Informe o valor de cada Item escolhido, maior que zero, como 1250,00.");
    if (marcadas.some((l) => !decimalPositivo(l.quantidade, 4)))
      return setErro("Informe a quantidade de cada Item escolhido, maior que zero, como 2 ou 1,5.");
    if (avulsa && marcadas.some((l) => !/^(\d{8}|\d{9})$/.test(l.codigo.replace(/\D/g, ""))))
      return setErro("Informe o NCM (8 dígitos) ou a NBS (9 dígitos) de cada linha.");
    if (avulsa && marcadas.some((l) => !/^\d{6}$/.test(l.cClassTrib)))
      return setErro(
        "Informe o cClassTrib de 6 dígitos de cada linha, ou classifique o Item numa Empresa atendida.",
      );
    if (!data) return setErro("Informe a data da operação.");
    if (!municipio.trim()) return setErro("Informe o município de destino.");
    setErro(undefined);
    setFalha(undefined);
    setErrosDasLinhas({});
    setCalculando(true);
    const op = { dataOperacao: data, uf, municipio: municipio.trim() };
    const enviadas: LinhaEnviada[] = marcadas.map((l) => ({
      itemId: l.itemId,
      descricao: l.descricao,
      codigo: l.codigo,
      cClassTrib: l.cClassTrib,
      valor: l.valor,
      quantidade: l.quantidade,
    }));
    try {
      if (!integrado) {
        // Latência simulada: o estado "calculando" precisa existir nos protótipos.
        await new Promise((r) => setTimeout(r, 900));
        if (motorForaDoAr && !depoisDaFalha) {
          setCalculando(false);
          return;
        }
      }
      if (avulsa) {
        const r = await simularAvulsa(op, enviadas);
        setCalculando(false);
        if (r.ok) setResultado({ simulacao: r.simulacao, op, enviadas });
        else aposRecusa(r, marcadas);
        return;
      }
      const r = await simularNaEmpresa(empresa.id, op, enviadas);
      if (r.ok) return router.push(`/empresas/${empresa.id}/simulacoes/${r.id}`);
      setCalculando(false);
      aposRecusa(r, marcadas);
    } catch {
      setCalculando(false);
      setFalha({
        mensagem: "Não foi possível simular. Os dados enviados foram mantidos.",
        recusada: false,
      });
    }
  };

  const corpo = (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        simular();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          simular();
        }
      }}
      className="flex flex-col gap-6"
    >
      <Secao titulo="Operação">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {empresa && (
            <Campo rotulo="Empresa atendida">
              {(p) => <CampoTexto {...p} readOnly value={empresa.razaoSocial} />}
            </Campo>
          )}
          <Campo rotulo="Data da operação">
            {(p) => (
              <CampoTexto
                {...p}
                type="date"
                className="texto-codigo"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            )}
          </Campo>
          <Campo rotulo="UF de destino">
            {(p) => <Select {...p} value={uf} onValueChange={setUf} opcoes={ufs} />}
          </Campo>
          <Campo rotulo="Município de destino">
            {(p) => (
              <CampoTexto {...p} value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
            )}
          </Campo>
        </div>
        <p className="texto-legenda text-grafite">
          {versao ? (
            <>
              Versão das tabelas que será usada:{" "}
              <SeloVersaoTabelas
                versao={versao}
                desatualizada={estado === "desatualizadas" || sincronizacao?.desatualizada}
              />
            </>
          ) : (
            "Nenhuma Versão das tabelas cobre esta data. Escolha uma data a partir da primeira Versão."
          )}
        </p>
      </Secao>

      <Secao titulo={avulsa ? "Itens digitados" : "Itens do catálogo"}>
        {!avulsa && semClassificacao > 0 && (
          <p className="texto-legenda text-grafite">
            <span className="texto-numero">{semClassificacao}</span> Itens sem Classificação não
            aparecem aqui.{" "}
            <Link href={`/empresas/${empresa?.id}/itens?estado=sem-classificacao`} className={link}>
              Classifique primeiro
            </Link>
            .
          </p>
        )}
        <RegiaoRolavel rotulo="Itens da Simulação" className="overflow-x-auto">
          <table className="texto-tabela w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-borda">
                {!avulsa && (
                  <th scope="col" className="w-10 px-2">
                    <span className="sr-only">Incluir</span>
                  </th>
                )}
                <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                  Item
                </th>
                {avulsa ? (
                  <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                    NCM ou NBS
                  </th>
                ) : (
                  <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                    Estado da Classificação
                  </th>
                )}
                <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                  cClassTrib
                </th>
                <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                  Valor, R$
                </th>
                <th scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                  Quantidade
                </th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => {
                const motivo = errosDasLinhas[l.chave];
                const idDoErro = `erro-${l.chave}`;
                return [
                  <tr
                    key={l.chave}
                    className={motivo ? "align-middle" : "border-b border-divisor align-middle"}
                  >
                    {!avulsa && (
                      <td className="px-2">
                        <Checkbox
                          aria-label={`Incluir ${l.descricao}`}
                          checked={l.marcado}
                          onCheckedChange={(v) => mudar(l.chave, { marcado: v === true })}
                        />
                      </td>
                    )}
                    <td className="min-w-56 px-3 py-1.5">
                      {avulsa ? (
                        <CampoTexto
                          aria-label="Descrição do Item"
                          value={l.descricao}
                          onChange={(e) => mudar(l.chave, { descricao: e.target.value })}
                        />
                      ) : (
                        l.descricao
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      {avulsa ? (
                        <CampoTexto
                          aria-label="NCM ou NBS"
                          className="texto-codigo w-36 text-right"
                          inputMode="numeric"
                          maxLength={13}
                          value={l.codigo}
                          onChange={(e) => mudar(l.chave, { codigo: e.target.value })}
                        />
                      ) : (
                        <SeloEstado estado={estadoVisual(l.estado)} />
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      {avulsa ? (
                        <CampoTexto
                          aria-label="cClassTrib"
                          className="texto-codigo w-28 text-right"
                          inputMode="numeric"
                          maxLength={6}
                          value={l.cClassTrib}
                          onChange={(e) => mudar(l.chave, { cClassTrib: e.target.value })}
                        />
                      ) : (
                        <span className="texto-codigo">{l.cClassTrib}</span>
                      )}
                    </td>
                    <td className="px-3 py-1.5">
                      <CampoTexto
                        aria-label={l.descricao ? `Valor de ${l.descricao}` : "Valor do Item"}
                        aria-invalid={motivo ? true : undefined}
                        aria-describedby={motivo ? idDoErro : undefined}
                        className="texto-numero w-32 text-right"
                        inputMode="decimal"
                        disabled={!l.marcado}
                        value={l.valor}
                        onChange={(e) => mudar(l.chave, { valor: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <CampoTexto
                        aria-label={
                          l.descricao ? `Quantidade de ${l.descricao}` : "Quantidade do Item"
                        }
                        className="texto-numero w-24 text-right"
                        inputMode="decimal"
                        disabled={!l.marcado}
                        value={l.quantidade}
                        onChange={(e) => mudar(l.chave, { quantidade: e.target.value })}
                      />
                    </td>
                  </tr>,
                  motivo && (
                    <tr key={`${l.chave}-erro`} className="border-b border-divisor">
                      <td colSpan={avulsa ? 5 : 6} className="px-3 pb-2">
                        <MensagemErro id={idDoErro}>{motivo}</MensagemErro>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </RegiaoRolavel>
        {avulsa && (
          <div>
            <Botao
              variante="secundario"
              onClick={() => setLinhas((ls) => [...ls, linhaAvulsa(ls.length + 1)])}
            >
              Adicionar linha
            </Botao>
          </div>
        )}
      </Secao>

      {sugeridas.length > 0 && <AvisoDeDependencia itens={sugeridas} />}
      {erro && (
        <Aviso tom="erro" titulo={erro}>
          Nada foi calculado.
        </Aviso>
      )}
      {falha && !calculando && (
        <Aviso
          tom="erro"
          titulo={falha.recusada ? "O motor recusou a entrada" : "Não foi possível simular"}
          acao={
            !falha.recusada &&
            !limiteAtingido && (
              <Botao variante="secundario" onClick={() => simular()}>
                Tentar de novo
              </Botao>
            )
          }
        >
          {falha.mensagem}
        </Aviso>
      )}
      {motorForaDoAr && !calculando && (
        <Aviso
          tom="erro"
          titulo="Não foi possível simular"
          acao={
            <Botao
              variante="secundario"
              onClick={() => {
                setMotorForaDoAr(false);
                simular(true);
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          {PROTOTIPO_SEM_MOTOR}
        </Aviso>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Botao
          variante="primario"
          type="submit"
          disabled={limite}
          carregando={calculando}
          aria-keyshortcuts="Control+Enter Meta+Enter"
        >
          Simular <Tecla>Ctrl/⌘ Enter</Tecla>
        </Botao>
        <Botao asChild variante="secundario">
          <Link href={empresa ? `/empresas/${empresa.id}/simulacoes` : "/empresas"}>Cancelar</Link>
        </Botao>
      </div>
      {limite && (
        <p className="texto-legenda text-grafite">
          Simular está bloqueado no limite do Plano. Ler, editar e exportar continuam.
        </p>
      )}
    </form>
  );

  return (
    <div className="flex flex-col gap-6">
      {limiteAtingido && uso ? (
        <AvisoLimitePlano
          recurso="simulacao"
          usado={uso.limite}
          limite={uso.limite}
          plano={uso.plano}
          acao={verPlano}
        />
      ) : (
        <AvisosDoContexto
          estado={estado}
          uso={uso}
          sincronizacao={sincronizacao}
          versao={versaoVigente}
        />
      )}
      {avulsa && !limite && (
        <p className="texto-legenda text-grafite">
          Simulação avulsa consome uma Simulação do limite mensal e não é salva.
        </p>
      )}
      <RegiaoComEstados
        estado={
          estado === "carregando" || estado === "erro"
            ? estado
            : !avulsa && itens.length === 0
              ? "vazio"
              : "completo"
        }
        carregando={{ titulo: "Carregando os Itens da Empresa atendida", linhas: 5 }}
        vazio={{
          titulo: "Nenhum Item com Classificação para simular",
          descricao:
            "A Simulação usa a Classificação dos Itens do catálogo. Classifique os Itens primeiro.",
          acao: { rotulo: "Ir para os Itens", href: `/empresas/${empresa?.id}/itens` },
        }}
        erro={{
          titulo: "Não foi possível carregar os Itens",
          descricao: "O servidor não respondeu. Nada foi alterado.",
          acao: {
            rotulo: "Tentar de novo",
            href: empresa ? `/empresas/${empresa.id}/simulacoes/nova` : "/simulacao",
          },
        }}
      >
        {corpo}
      </RegiaoComEstados>
      {avulsa && resultado && (
        <div ref={resultadoRef} className="scroll-mt-4">
          <ResultadoDaSimulacao
            simulacao={resultado.simulacao}
            versaoVigente={versaoVigente}
            visao="resultado"
            estado="completo"
            empresas={empresas}
            hrefBase="/simulacao"
            integrado={integrado}
            sincronizacao={sincronizacao}
            aoSalvar={(empresaId) =>
              salvarAvulsaNaEmpresa(
                empresaId,
                resultado.simulacao.id,
                resultado.op,
                resultado.enviadas,
              )
            }
          />
        </div>
      )}
    </div>
  );
};
