"use client";

import Link from "next/link";
import { useState } from "react";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";

const _link = "text-nota underline underline-offset-2 rounded-sm";
const _verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);

const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// ---- E4 Dados da Empresa atendida --------------------------------------------------------------

export const DadosDaEmpresa = ({
  empresa,
  estado,
}: {
  empresa: EmpresaAtendida;
  estado: string;
}) => {
  const [arquivada, setArquivada] = useState(empresa.arquivada);
  const [salvo, setSalvo] = useState(false);
  const [regime, setRegime] = useState(empresa.regime);
  return (
    <RegiaoComEstados
      estado={estado}
      carregando={{ titulo: "Carregando dados da Empresa atendida", linhas: 5 }}
      erro={{
        titulo: "Não foi possível carregar os dados da Empresa atendida",
        descricao: "O servidor não respondeu. Nada foi alterado.",
        acao: { rotulo: "Tentar de novo", href: `/empresas/${empresa.id}/dados` },
      }}
      vazio={{ titulo: "", descricao: "", acao: { rotulo: "", href: "" } }}
    >
      <div className="flex max-w-2xl flex-col gap-6">
        <h1 className="sr-only">Dados de {empresa.nomeCurto}</h1>
        {arquivada && (
          <Aviso tom="info" titulo="Empresa atendida arquivada, só leitura">
            Os Itens, as Classificações e as Simulações continuam guardados. Desarquive para editar.
          </Aviso>
        )}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSalvo(true);
          }}
          className="flex flex-col gap-4"
        >
          <p className="texto-legenda text-grafite">
            Preenchidos a partir dos dados públicos do CNPJ. Corrija o que estiver desatualizado.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              rotulo="CNPJ"
              ajuda="O CNPJ não muda. Para outro CNPJ, cadastre outra Empresa atendida."
            >
              {(p) => <CampoTexto {...p} className="texto-codigo" readOnly value={empresa.cnpj} />}
            </Campo>
            <Campo rotulo="Razão social">
              {(p) => <CampoTexto {...p} disabled={arquivada} defaultValue={empresa.razaoSocial} />}
            </Campo>
            <Campo rotulo="Nome fantasia">
              {(p) => (
                <CampoTexto {...p} disabled={arquivada} defaultValue={empresa.nomeFantasia} />
              )}
            </Campo>
            <Campo rotulo="CNAE principal">
              {(p) => (
                <CampoTexto
                  {...p}
                  className="texto-codigo"
                  disabled={arquivada}
                  defaultValue={empresa.cnae}
                />
              )}
            </Campo>
            <Campo rotulo="Regime">
              {(p) => (
                <Select
                  {...p}
                  disabled={arquivada}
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
              {(p) => <CampoTexto {...p} disabled={arquivada} defaultValue={empresa.municipio} />}
            </Campo>
            <Campo rotulo="UF">
              {(p) => (
                <CampoTexto {...p} disabled={arquivada} defaultValue={empresa.uf} maxLength={2} />
              )}
            </Campo>
          </div>
          {salvo && (
            <Aviso tom="sucesso" titulo="Dados salvos">
              As próximas Classificações e Simulações já usam estes dados.
            </Aviso>
          )}
          <div>
            <Botao variante="primario" type="submit" disabled={arquivada}>
              Salvar
            </Botao>
          </div>
        </form>
        <Secao titulo={arquivada ? "Desarquivar" : "Arquivar"}>
          <p className="texto-corpo max-w-prose text-grafite">
            {arquivada
              ? "Volta a aparecer entre as Empresas atendidas ativas e libera a edição."
              : "Para de aparecer entre as Empresas atendidas ativas e fica só leitura, sem perder o histórico. Arquivadas continuam contando no limite de Empresas atendidas do Plano Gratuito."}
          </p>
          <div>
            <Botao variante="secundario" onClick={() => setArquivada(!arquivada)}>
              {arquivada ? "Desarquivar Empresa atendida" : "Arquivar Empresa atendida"}
            </Botao>
          </div>
          {arquivada !== empresa.arquivada && (
            <Aviso
              tom="sucesso"
              titulo={arquivada ? "Empresa atendida arquivada" : "Empresa atendida desarquivada"}
              acao={
                <Botao variante="secundario" onClick={() => setArquivada(empresa.arquivada)}>
                  Desfazer
                </Botao>
              }
            >
              {arquivada
                ? "Ela aparece em Arquivadas, na lista de Empresas atendidas."
                : "Ela voltou à lista de ativas."}
            </Aviso>
          )}
        </Secao>
      </div>
    </RegiaoComEstados>
  );
};
