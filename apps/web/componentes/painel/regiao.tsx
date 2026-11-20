"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { EstadoRegiao } from "../ui/estado-regiao";

type Acao = { rotulo: string; href: string };
type Config = { titulo: string; descricao: ReactNode; acao: Acao };

// Os estados de uma região com dados (7.2) num lugar só: carregando, vazio, vazio de filtro, erro e
// completo. As telas decidem o estado (hoje por `?simular=`, na integração pelo resultado da consulta)
// e dizem o texto de cada um; o resto é o componente `EstadoRegiao`.
export const RegiaoComEstados = ({
  estado,
  carregando,
  vazio,
  vazioDeFiltro,
  erro,
  children,
  className,
  faixaDeErro,
}: {
  estado: string;
  carregando?: { titulo?: string; linhas?: number };
  vazio: Config;
  vazioDeFiltro?: Config;
  erro: Config;
  children: ReactNode;
  className?: string;
  faixaDeErro?: boolean;
}) => {
  const router = useRouter();
  const ir = (a: Acao) => () => router.push(a.href);
  if (estado === "carregando")
    return <EstadoRegiao tipo="carregando" className={className} {...carregando} />;
  if (estado === "vazio")
    return (
      <EstadoRegiao
        tipo="vazio"
        className={className}
        titulo={vazio.titulo}
        descricao={vazio.descricao}
        acao={{ rotulo: vazio.acao.rotulo, aoClicar: ir(vazio.acao) }}
      />
    );
  if (estado === "vazio-filtro" && vazioDeFiltro)
    return (
      <EstadoRegiao
        tipo="vazio-filtro"
        className={className}
        titulo={vazioDeFiltro.titulo}
        descricao={vazioDeFiltro.descricao}
        acao={{ rotulo: vazioDeFiltro.acao.rotulo, aoClicar: ir(vazioDeFiltro.acao) }}
      />
    );
  if (estado === "erro")
    return (
      <EstadoRegiao
        tipo="erro"
        className={className}
        faixa={faixaDeErro}
        titulo={erro.titulo}
        descricao={erro.descricao}
        acao={{ rotulo: erro.acao.rotulo, aoClicar: ir(erro.acao) }}
      />
    );
  return <>{children}</>;
};
