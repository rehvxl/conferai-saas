"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  cadastrarEmpresa,
  consultarCnpjDaEmpresa,
  type DadosDaEmpresaNoForm,
} from "../../app/(painel)/empresas/acoes";
import type { DadosPublicosDoCnpj } from "../../dominio/tipos";
import { Aviso, AvisoLimitePlano } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoCnpj } from "../ui/campo";
import { limparCnpj, mascararCnpj, mensagemDoCnpj, problemaDoCnpj } from "../ui/cnpj";
import { CamposDaEmpresa } from "./empresa-campos";

const _link = "text-nota underline underline-offset-2 rounded-sm";
const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);

const _Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// ---- E2 Nova Empresa atendida ------------------------------------------------------------------

type Fase =
  | "digitando"
  | "consultando"
  | "preenchido"
  | "baixado"
  | "nao-encontrado"
  | "indisponivel";

// `uso` é o do Plano da Conta (a API faz valer o limite de qualquer forma); nos protótipos vale 1 de 1.
export const FormularioNovaEmpresa = ({
  limite,
  consultaIndisponivel,
  uso = { usadas: 1, limite: 1, plano: "Gratuito" },
}: {
  limite: boolean;
  consultaIndisponivel: boolean;
  uso?: { usadas: number; limite: number; plano: string };
}) => {
  const router = useRouter();
  const [cnpj, setCnpj] = useState("");
  const [erroCnpj, setErroCnpj] = useState<string>();
  const [fase, setFase] = useState<Fase>("digitando");
  const [situacao, setSituacao] = useState<DadosPublicosDoCnpj["situacaoCadastral"]>();
  const [valores, setValores] = useState<DadosDaEmpresaNoForm>();
  const [erroAoSalvar, setErroAoSalvar] = useState<string>();
  const [salvando, setSalvando] = useState(false);
  // Resposta de uma consulta antiga não pode sobrescrever a do CNPJ que o contador digitou depois.
  const ultimaConsulta = useRef(0);

  const consultar = async (texto: string) => {
    const minha = ++ultimaConsulta.current;
    setFase("consultando");
    setErroAoSalvar(undefined);
    const r = consultaIndisponivel
      ? ({ tipo: "indisponivel" } as const)
      : await consultarCnpjDaEmpresa(texto);
    if (minha !== ultimaConsulta.current) return;
    if (r.tipo === "ok" || r.tipo === "baixado") {
      const { situacaoCadastral, regime, ...resto } = r.dados;
      setSituacao(situacaoCadastral);
      setValores({ ...resto, regime: regime ?? "" });
    }
    setFase(r.tipo === "ok" ? "preenchido" : r.tipo);
  };

  // CNPJ vindo da paleta (Ctrl/⌘ K) viaja no estado da página, nunca na URL (Q4).
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda uma vez, ao abrir a tela
  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem("conferai:cnpj-novo");
      if (guardado) {
        sessionStorage.removeItem("conferai:cnpj-novo");
        setCnpj(mascararCnpj(guardado));
        consultar(guardado);
      }
    } catch {
      // Sem sessionStorage: a tela abre vazia.
    }
  }, []);

  const aoMudarCnpj = (v: string) => {
    ultimaConsulta.current++;
    setCnpj(v);
    setErroCnpj(undefined);
    setFase("digitando");
    const limpo = limparCnpj(v);
    if (limpo.length === 14) {
      const p = problemaDoCnpj(limpo);
      if (p) setErroCnpj(mensagemDoCnpj(p));
      else consultar(limpo);
    }
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!valores) return;
    setSalvando(true);
    setErroAoSalvar(undefined);
    const r = await cadastrarEmpresa(limparCnpj(cnpj), {
      ...valores,
      razaoSocial: valores.razaoSocial.trim(),
      cnae: valores.cnae.trim(),
      municipio: valores.municipio.trim(),
      uf: valores.uf.trim(),
    });
    if (r.ok) router.push(`/empresas/${r.id}`);
    else {
      setErroAoSalvar(r.erro);
      setSalvando(false);
    }
  };

  const podeSalvar =
    fase === "preenchido" &&
    !limite &&
    !salvando &&
    !!valores?.regime &&
    !!valores.razaoSocial.trim() &&
    !!valores.cnae.trim() &&
    !!valores.municipio.trim() &&
    valores.uf.trim().length === 2;
  return (
    <form noValidate onSubmit={salvar} className="flex max-w-2xl flex-col gap-6">
      {limite && (
        <AvisoLimitePlano
          recurso="empresa"
          usado={uso.usadas}
          limite={uso.limite}
          plano={uso.plano}
          acao={verPlano}
        />
      )}
      <Campo
        rotulo="CNPJ"
        ajuda="Preenchemos razão social, nome fantasia, CNAE, endereço e regime a partir dos dados públicos."
        erro={erroCnpj}
      >
        {(p) => (
          <CampoCnpj
            {...p}
            value={cnpj}
            onChange={aoMudarCnpj}
            carregando={fase === "consultando"}
          />
        )}
      </Campo>
      {fase === "baixado" && (
        <Aviso tom="erro" titulo="Este CNPJ está baixado na Receita">
          Confira o número no cartão do CNPJ. Não cadastramos Empresa atendida com CNPJ baixado.
        </Aviso>
      )}
      {fase === "nao-encontrado" && (
        <Aviso tom="erro" titulo="Não encontramos este CNPJ nos dados públicos">
          Confira o número. Se estiver certo, tente de novo mais tarde.
        </Aviso>
      )}
      {fase === "indisponivel" && (
        <Aviso
          tom="erro"
          titulo="Não foi possível consultar os dados públicos agora"
          acao={
            <Botao variante="secundario" onClick={() => consultar(limparCnpj(cnpj))}>
              Tentar de novo
            </Botao>
          }
        >
          O CNPJ digitado foi mantido.
        </Aviso>
      )}
      {fase === "preenchido" && valores && (
        <>
          {situacao === "inapta" || situacao === "suspensa" ? (
            <Aviso
              tom="aviso"
              titulo={`Este CNPJ está ${situacao === "inapta" ? "inapto" : "suspenso"} na Receita`}
            >
              Dá para cadastrar, mas confira a situação do cliente. Corrija o que estiver
              desatualizado antes de salvar.
            </Aviso>
          ) : (
            <Aviso tom="sucesso" titulo="Dados preenchidos a partir dos dados públicos">
              Confira e corrija o que estiver desatualizado antes de salvar.
            </Aviso>
          )}
          {!valores.regime && (
            <Aviso tom="info" titulo="Escolha o regime tributário">
              Os dados públicos não informam o regime fora do Simples Nacional.
            </Aviso>
          )}
          <CamposDaEmpresa valores={valores} aoMudar={setValores} />
        </>
      )}
      {erroAoSalvar && (
        <Aviso tom="erro" titulo="Não foi possível cadastrar a Empresa atendida">
          {erroAoSalvar}
        </Aviso>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao
          variante="primario"
          type="submit"
          disabled={!podeSalvar}
          aria-describedby={limite ? "motivo-limite-nova" : undefined}
        >
          Cadastrar Empresa atendida
        </Botao>
        <Botao asChild variante="secundario">
          <Link href="/empresas">Cancelar</Link>
        </Botao>
      </div>
      {limite && (
        <p id="motivo-limite-nova" className="texto-legenda text-grafite">
          O cadastro está indisponível no limite do Plano. Ler, editar e exportar continuam.
        </p>
      )}
    </form>
  );
};
