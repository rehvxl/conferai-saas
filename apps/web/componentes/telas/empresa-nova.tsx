"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { consultarCnpj } from "../../dominio/fonte";
import type { DadosPublicosDoCnpj, ResultadoConsultaCnpj } from "../../dominio/tipos";
import { Aviso, AvisoLimitePlano } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoCnpj, CampoTexto, Select } from "../ui/campo";
import { limparCnpj, mascararCnpj, mensagemDoCnpj, problemaDoCnpj } from "../ui/cnpj";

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

export const FormularioNovaEmpresa = ({
  limite,
  consultaIndisponivel,
}: {
  limite: boolean;
  consultaIndisponivel: boolean;
}) => {
  const router = useRouter();
  const [cnpj, setCnpj] = useState("");
  const [erroCnpj, setErroCnpj] = useState<string>();
  const [fase, setFase] = useState<Fase>("digitando");
  const [dados, setDados] = useState<DadosPublicosDoCnpj>();
  const [regime, setRegime] = useState("");

  const consultar = async (texto: string) => {
    setFase("consultando");
    // Latência simulada: o estado "consultando" precisa existir de verdade na integração.
    await new Promise((r) => setTimeout(r, 500));
    const r: ResultadoConsultaCnpj = consultaIndisponivel
      ? { tipo: "indisponivel" }
      : await consultarCnpj(texto);
    if (r.tipo === "ok" || r.tipo === "baixado") {
      setDados(r.dados);
      setRegime(r.dados.regime);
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

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    router.push("/empresas/e_1y9z3k");
  };

  const podeSalvar = fase === "preenchido" && !limite;
  return (
    <form noValidate onSubmit={salvar} className="flex max-w-2xl flex-col gap-6">
      {limite && (
        <AvisoLimitePlano recurso="empresa" usado={1} limite={1} plano="Gratuito" acao={verPlano} />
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
      {fase === "preenchido" && dados && (
        <>
          <Aviso tom="sucesso" titulo="Dados preenchidos a partir dos dados públicos">
            Confira e corrija o que estiver desatualizado antes de salvar.
          </Aviso>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Razão social">
              {(p) => <CampoTexto {...p} defaultValue={dados.razaoSocial} />}
            </Campo>
            <Campo rotulo="Nome fantasia">
              {(p) => <CampoTexto {...p} defaultValue={dados.nomeFantasia} />}
            </Campo>
            <Campo rotulo="CNAE principal">
              {(p) => <CampoTexto {...p} className="texto-codigo" defaultValue={dados.cnae} />}
            </Campo>
            <Campo rotulo="Regime">
              {(p) => (
                <Select
                  {...p}
                  value={regime}
                  onValueChange={setRegime}
                  opcoes={["Lucro Presumido", "Lucro Real", "Simples Nacional"].map((r) => ({
                    valor: r,
                    rotulo: r,
                  }))}
                />
              )}
            </Campo>
            <Campo rotulo="Município">
              {(p) => <CampoTexto {...p} defaultValue={dados.municipio} />}
            </Campo>
            <Campo rotulo="UF">
              {(p) => <CampoTexto {...p} defaultValue={dados.uf} maxLength={2} />}
            </Campo>
          </div>
        </>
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
