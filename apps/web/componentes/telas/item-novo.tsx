"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { criarItem } from "../../app/(painel)/empresas/[empresaId]/itens/acoes";
import type { EmpresaAtendida } from "../../dominio/tipos";

import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";

const _verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
const _link = "text-nota underline underline-offset-2 rounded-sm";
const unidades = ["UN", "CX", "KG", "RL", "HR"].map((u) => ({ valor: u, rotulo: u }));

// ---- I3 Novo Item ------------------------------------------------------------------------------

export const FormularioNovoItem = ({ empresa }: { empresa: EmpresaAtendida }) => {
  const router = useRouter();
  const base = `/empresas/${empresa.id}/itens`;
  const [descricao, setDescricao] = useState("");
  const [tipo, setTipo] = useState("mercadoria");
  const [codigo, setCodigo] = useState("");
  const [unidade, setUnidade] = useState("UN");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [falhou, setFalhou] = useState<string>();
  const [salvando, salvar] = useTransition();
  const digitos = tipo === "servico" ? 9 : 8;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!descricao.trim()) novos.descricao = "Digite a descrição do Item, como aparece na nota.";
    const so = codigo.replace(/\D/g, "");
    if (codigo && so.length !== digitos)
      novos.codigo = `O ${tipo === "servico" ? "NBS" : "NCM"} tem ${digitos} dígitos. Confira ou deixe em branco.`;
    setErros(novos);
    setFalhou(undefined);
    if (Object.keys(novos).length) return;
    // Sem API (protótipo) a ação só responde ok; com ela o Item é gravado e a lista o mostra.
    salvar(async () => {
      const r = await criarItem(empresa.id, { descricao: descricao.trim(), tipo, codigo, unidade });
      if (r.ok) router.push(base);
      else setFalhou(r.erro);
    });
  };

  return (
    <form noValidate onSubmit={enviar} className="flex max-w-2xl flex-col gap-4">
      <Campo
        rotulo="Descrição"
        erro={erros.descricao}
        ajuda="Como o produto ou serviço aparece na nota."
      >
        {(p) => (
          <CampoTexto {...p} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        )}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo rotulo="Tipo">
          {(p) => (
            <Select
              {...p}
              value={tipo}
              onValueChange={setTipo}
              opcoes={[
                { valor: "mercadoria", rotulo: "Mercadoria (NCM)" },
                { valor: "servico", rotulo: "Serviço (NBS)" },
              ]}
            />
          )}
        </Campo>
        <Campo rotulo={tipo === "servico" ? "NBS" : "NCM"} opcional erro={erros.codigo}>
          {(p) => (
            <CampoTexto
              {...p}
              className="texto-codigo"
              inputMode="numeric"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="Unidade">
          {(p) => <Select {...p} value={unidade} onValueChange={setUnidade} opcoes={unidades} />}
        </Campo>
      </div>
      {falhou && (
        <Aviso tom="erro" titulo="Não foi possível salvar o Item">
          {falhou}
        </Aviso>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao variante="primario" type="submit" disabled={salvando}>
          Salvar Item
        </Botao>
        <Botao asChild variante="secundario">
          <Link href={base}>Cancelar</Link>
        </Botao>
      </div>
    </form>
  );
};
