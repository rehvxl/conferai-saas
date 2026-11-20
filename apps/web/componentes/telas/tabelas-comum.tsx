"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { formatarData } from "../../dominio/formatar";
import type { NomeTabela, VersaoListada } from "../../dominio/tipos";
import { montarUrl, type Params } from "../../prototipo/params";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso, AvisoTabelasDesatualizadas } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto } from "../ui/campo";
import { nomeDaVersao } from "../ui/selo-versao-tabelas";

export const link = "text-nota underline underline-offset-2 rounded-sm";
export const nomes: Record<NomeTabela, string> = {
  ncm: "NCM",
  nbs: "NBS",
  cst: "CST",
  cclasstrib: "cClassTrib",
  aliquotas: "Alíquotas",
  "fundamentacao-legal": "Fundamentação legal",
};
export const semEstado = { titulo: "", descricao: "", acao: { rotulo: "", href: "" } };

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// Decisão da #16: o Gratuito consulta só a Versão vigente; o histórico completo é do Pro.
export const AvisoDoGratuito = () => (
  <Aviso
    tom="aviso"
    titulo="O Plano Gratuito consulta só a Versão vigente das tabelas"
    acao={
      <Botao asChild variante="secundario">
        <Link href="/conta/plano">Ver Plano</Link>
      </Botao>
    }
  >
    O histórico completo de Versões, a consulta por data e a comparação entre Versões são do Plano
    Pro.
  </Aviso>
);

// `desde`: data da última sincronização bem-sucedida. Na tela ainda ilustrativa (T6) fica a data fixa dos
// dados de exemplo; nas ligadas à API vem do estado real da sincronização.
export const Desatualizadas = ({
  versao,
  desde = "12/11/2026",
}: {
  versao: VersaoListada;
  desde?: string;
}) => <AvisoTabelasDesatualizadas ultimaSincronizacao={desde} versaoId={nomeDaVersao(versao)} />;

// Erro de uma consulta à API: a tela some com os dados e diz o que houve, com a ação de repetir.
export const RegiaoDeErro = ({ titulo, href }: { titulo: string; href: string }) => (
  <RegiaoComEstados
    estado="erro"
    erro={{
      titulo,
      descricao: "O servidor não respondeu. Nada foi alterado.",
      acao: { rotulo: "Tentar de novo", href },
    }}
    vazio={semEstado}
  >
    {null}
  </RegiaoComEstados>
);

// Tabela ou parte da tela que ainda não tem API: os dados são de exemplo e a tela diz isso.
export const AvisoIlustrativo = ({ children }: { children: ReactNode }) => (
  <Aviso tom="aviso" titulo="Dados ilustrativos">
    {children}
  </Aviso>
);

// Nenhuma Versão guardada: a carga inicial ainda não rodou.
export const RegiaoSemVersao = () => (
  <RegiaoComEstados
    estado="vazio"
    vazio={{
      titulo: "As tabelas ainda não foram carregadas",
      descricao:
        "A carga inicial das tabelas oficiais ainda não terminou. Volte em alguns minutos.",
      acao: { rotulo: "Verificar de novo", href: "/tabelas" },
    }}
    erro={semEstado}
  >
    {null}
  </RegiaoComEstados>
);

// "Consultar como era em": a data resolve para a Versão vigente nela (a URL passa a ter `versao`, D4).
export const ConsultaPorData = ({ base, params }: { base: string; params: Params }) => {
  const router = useRouter();
  const [data, setData] = useState("");
  return (
    <form
      noValidate
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (data)
          router.replace(
            montarUrl(base, params, { em: data, versao: undefined, pagina: undefined }),
          );
      }}
    >
      <Campo rotulo="Consultar como era em" ajuda="Resolve para a Versão vigente na data.">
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
      <Botao variante="secundario" type="submit" disabled={!data}>
        Consultar
      </Botao>
    </form>
  );
};

// Data fora do intervalo das Versões guardadas: a tela diz o intervalo (T2 e T3).
export const AvisoForaDoIntervalo = ({
  data,
  intervalo,
}: {
  data: string;
  intervalo: { de: string; ate: string };
}) => (
  <Aviso tom="erro" titulo={`Não há Versão das tabelas em ${formatarData(data)}`}>
    As Versões guardadas vão de {formatarData(intervalo.de)} a {formatarData(intervalo.ate)}.
    Escolha uma data nesse intervalo.
  </Aviso>
);
