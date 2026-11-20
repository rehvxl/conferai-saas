"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { type DadosDaEmpresaNoForm, editarEmpresa } from "../../app/(painel)/empresas/acoes";
import type { EmpresaAtendida } from "../../dominio/tipos";
import { RegiaoComEstados } from "../painel/regiao";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto } from "../ui/campo";
import { CamposDaEmpresa } from "./empresa-campos";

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
  const router = useRouter();
  const [arquivada, setArquivada] = useState(empresa.arquivada);
  const [valores, setValores] = useState<DadosDaEmpresaNoForm>({
    razaoSocial: empresa.razaoSocial,
    nomeFantasia: empresa.nomeFantasia,
    cnae: empresa.cnae,
    municipio: empresa.municipio,
    uf: empresa.uf,
    regime: empresa.regime,
  });
  const [salvo, setSalvo] = useState(false);
  const [feito, setFeito] = useState<"arquivada" | "desarquivada">();
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setSalvo(false);
    setErro(undefined);
    const r = await editarEmpresa(empresa.id, {
      ...valores,
      razaoSocial: valores.razaoSocial.trim(),
      cnae: valores.cnae.trim(),
      municipio: valores.municipio.trim(),
      uf: valores.uf.trim(),
    });
    setOcupado(false);
    if (r.ok) {
      setSalvo(true);
      router.refresh();
    } else setErro(r.erro);
  };

  const arquivar = async (arquivar: boolean, desfazendo = false) => {
    setOcupado(true);
    setSalvo(false);
    setErro(undefined);
    const r = await editarEmpresa(empresa.id, { arquivada: arquivar });
    setOcupado(false);
    if (r.ok) {
      setArquivada(arquivar);
      setFeito(desfazendo ? undefined : arquivar ? "arquivada" : "desarquivada");
      router.refresh();
    } else setErro(r.erro);
  };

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
        <form noValidate onSubmit={salvar} className="flex flex-col gap-4">
          <p className="texto-legenda text-grafite">
            Preenchidos a partir dos dados públicos do CNPJ. Corrija o que estiver desatualizado.
          </p>
          <CamposDaEmpresa
            valores={valores}
            aoMudar={setValores}
            desabilitado={arquivada}
            antes={
              <Campo
                rotulo="CNPJ"
                ajuda="O CNPJ não muda. Para outro CNPJ, cadastre outra Empresa atendida."
              >
                {(p) => (
                  <CampoTexto {...p} className="texto-codigo" readOnly value={empresa.cnpj} />
                )}
              </Campo>
            }
          />
          {salvo && (
            <Aviso tom="sucesso" titulo="Dados salvos">
              As próximas Classificações e Simulações já usam estes dados.
            </Aviso>
          )}
          {erro && (
            <Aviso tom="erro" titulo="Não foi possível concluir">
              {erro}
            </Aviso>
          )}
          <div>
            <Botao variante="primario" type="submit" disabled={arquivada || ocupado}>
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
            <Botao variante="secundario" disabled={ocupado} onClick={() => arquivar(!arquivada)}>
              {arquivada ? "Desarquivar Empresa atendida" : "Arquivar Empresa atendida"}
            </Botao>
          </div>
          {feito && (
            <Aviso
              tom="sucesso"
              titulo={
                feito === "arquivada"
                  ? "Empresa atendida arquivada"
                  : "Empresa atendida desarquivada"
              }
              acao={
                <Botao
                  variante="secundario"
                  disabled={ocupado}
                  onClick={() => arquivar(feito === "desarquivada", true)}
                >
                  Desfazer
                </Botao>
              }
            >
              {feito === "arquivada"
                ? "Ela aparece em Arquivadas, na lista de Empresas atendidas."
                : "Ela voltou à lista de ativas."}
            </Aviso>
          )}
        </Secao>
      </div>
    </RegiaoComEstados>
  );
};
