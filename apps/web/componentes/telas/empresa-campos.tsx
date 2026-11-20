"use client";

import type { ReactNode } from "react";
import type { DadosDaEmpresaNoForm } from "../../app/(painel)/empresas/acoes";
import { Campo, CampoTexto, Select } from "../ui/campo";

export const REGIMES = ["Lucro Presumido", "Lucro Real", "Simples Nacional"];

// Campos editáveis da Empresa atendida, os mesmos no cadastro (E2) e nos dados (E4). `antes` entra na
// frente da grade (o CNPJ somente leitura, em E4).
export const CamposDaEmpresa = ({
  valores,
  aoMudar,
  desabilitado,
  antes,
}: {
  valores: DadosDaEmpresaNoForm;
  aoMudar: (v: DadosDaEmpresaNoForm) => void;
  desabilitado?: boolean;
  antes?: ReactNode;
}) => {
  const texto = (k: keyof DadosDaEmpresaNoForm) => ({
    value: valores[k],
    disabled: desabilitado,
    onChange: (e: { target: { value: string } }) => aoMudar({ ...valores, [k]: e.target.value }),
  });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {antes}
      <Campo rotulo="Razão social">{(p) => <CampoTexto {...p} {...texto("razaoSocial")} />}</Campo>
      <Campo rotulo="Nome fantasia">
        {(p) => <CampoTexto {...p} {...texto("nomeFantasia")} />}
      </Campo>
      <Campo rotulo="CNAE principal">
        {(p) => <CampoTexto {...p} className="texto-codigo" {...texto("cnae")} />}
      </Campo>
      <Campo rotulo="Regime">
        {(p) => (
          <Select
            {...p}
            disabled={desabilitado}
            value={valores.regime}
            onValueChange={(regime) => aoMudar({ ...valores, regime })}
            opcoes={REGIMES.map((r) => ({ valor: r, rotulo: r }))}
          />
        )}
      </Campo>
      <Campo rotulo="Município">{(p) => <CampoTexto {...p} {...texto("municipio")} />}</Campo>
      <Campo rotulo="UF">{(p) => <CampoTexto {...p} maxLength={2} {...texto("uf")} />}</Campo>
    </div>
  );
};
