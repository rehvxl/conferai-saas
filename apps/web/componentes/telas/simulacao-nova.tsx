"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  EmpresaAtendida,
  EstadoDoItem,
  Item,
  Simulacao,
  VersaoDasTabelas,
} from "../../dominio/tipos";
import { TeclaDeTela as Tecla } from "../painel/atalho-visivel";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoLimitePlano, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Checkbox, Select } from "../ui/campo";
import { RegiaoRolavel } from "../ui/regiao-rolavel";
import { SeloEstado } from "../ui/selo-estado";
import { SeloVersaoTabelas } from "../ui/selo-versao-tabelas";
import { AvisoDeDependencia, estadoVisual, link, Secao, verPlano } from "./simulacao-comum";
import { ResultadoDaSimulacao } from "./simulacao-resultado";

// ---- S2 e S3 Nova Simulação --------------------------------------------------------------------

type LinhaDoFormulario = {
  chave: string;
  itemId?: string;
  descricao: string;
  estado: EstadoDoItem;
  cClassTrib: string;
  marcado: boolean;
  valor: string;
  quantidade: string;
};

const ufs = ["SP", "RJ", "MG", "PR", "SC", "RS", "BA", "PE", "GO", "DF"].map((u) => ({
  valor: u,
  rotulo: u,
}));

export const FormularioDeSimulacao = ({
  empresa,
  itens,
  preSelecionados,
  versaoVigente,
  estado,
  empresas,
  semClassificacao,
  resultadoAvulso,
}: {
  empresa?: EmpresaAtendida;
  itens: Item[];
  preSelecionados: string[];
  versaoVigente: VersaoDasTabelas;
  estado: string;
  empresas: EmpresaAtendida[];
  semClassificacao: number;
  resultadoAvulso?: Simulacao;
}) => {
  const router = useRouter();
  const avulsa = !empresa;
  const [data, setData] = useState("2026-11-19");
  const [uf, setUf] = useState("SP");
  const [municipio, setMunicipio] = useState("Campinas");
  const [linhas, setLinhas] = useState<LinhaDoFormulario[]>(
    avulsa
      ? [
          {
            chave: "a1",
            descricao: "",
            estado: "confirmada",
            cClassTrib: "",
            marcado: true,
            valor: "",
            quantidade: "1",
          },
        ]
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
          marcado: preSelecionados.includes(i.id),
          valor: preSelecionados.includes(i.id) ? "1000.00" : "",
          quantidade: "1",
        })),
  );
  const [erro, setErro] = useState<string>();
  const [calculando, setCalculando] = useState(false);
  const [resultado, setResultado] = useState(false);
  const [falhaDoMotor, setFalhaDoMotor] = useState(estado === "erro-motor");
  const limite = estado === "limite";
  const marcadas = linhas.filter((l) => l.marcado);
  const sugeridas = marcadas.filter((l) => l.estado === "sugerida" || l.estado === "a-revisar");

  const mudar = (chave: string, p: Partial<LinhaDoFormulario>) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...p } : l)));

  const simular = () => {
    if (limite || calculando) return;
    if (!marcadas.length) return setErro("Escolha pelo menos um Item para simular.");
    if (
      marcadas.some(
        (l) =>
          !/^\d+([.,]\d{1,2})?$/.test(l.valor.replace(",", ".")) ||
          Number(l.valor.replace(",", ".")) <= 0,
      )
    )
      return setErro("Informe o valor de cada Item escolhido, maior que zero, como 1250,00.");
    if (avulsa && marcadas.some((l) => !/^\d{6}$/.test(l.cClassTrib)))
      return setErro(
        "Informe o cClassTrib de 6 dígitos de cada linha, ou classifique o Item numa Empresa atendida.",
      );
    setErro(undefined);
    setCalculando(true);
    setTimeout(() => {
      setCalculando(false);
      if (falhaDoMotor) return;
      if (avulsa) setResultado(true);
      else router.push(`/empresas/${empresa.id}/simulacoes/s_0005`);
    }, 900);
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
          Versão das tabelas que será usada:{" "}
          <SeloVersaoTabelas versao={versaoVigente} desatualizada={estado === "desatualizadas"} />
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
                <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                  Estado da Classificação
                </th>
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
              {linhas.map((l) => (
                <tr key={l.chave} className="border-b border-divisor align-middle">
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
                  <td className="px-3 py-1.5">
                    {avulsa ? (
                      <span className="texto-legenda text-grafite">Informada à mão</span>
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
                      aria-label={`Valor de ${l.descricao || "do Item"}`}
                      className="texto-numero w-32 text-right"
                      inputMode="decimal"
                      disabled={!l.marcado}
                      value={l.valor}
                      onChange={(e) => mudar(l.chave, { valor: e.target.value })}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <CampoTexto
                      aria-label={`Quantidade de ${l.descricao || "do Item"}`}
                      className="texto-numero w-24 text-right"
                      inputMode="numeric"
                      disabled={!l.marcado}
                      value={l.quantidade}
                      onChange={(e) => mudar(l.chave, { quantidade: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </RegiaoRolavel>
        {avulsa && (
          <div>
            <Botao
              variante="secundario"
              onClick={() =>
                setLinhas((ls) => [
                  ...ls,
                  {
                    chave: `a${ls.length + 1}`,
                    descricao: "",
                    estado: "confirmada",
                    cClassTrib: "",
                    marcado: true,
                    valor: "",
                    quantidade: "1",
                  },
                ])
              }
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
      {falhaDoMotor && !calculando && (
        <Aviso
          tom="erro"
          titulo="Não foi possível simular"
          acao={
            <Botao
              variante="secundario"
              onClick={() => {
                setFalhaDoMotor(false);
                simular();
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          O motor não respondeu. Os dados enviados foram mantidos.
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
      {avulsa && resultado && resultadoAvulso && (
        <ResultadoDaSimulacao
          simulacao={resultadoAvulso}
          versaoVigente={versaoVigente}
          visao="resultado"
          estado="completo"
          empresas={empresas}
          hrefBase="/simulacao"
        />
      )}
    </div>
  );
};
