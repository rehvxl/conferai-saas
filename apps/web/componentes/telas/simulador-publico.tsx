"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { formatarMoeda } from "../../dominio/formatar";
import { calcularTransicao, ufsDeDestino } from "../../dominio/projecao";
import type { CargaAtual, Transicao } from "../../dominio/tipos";
import {
  AvisoSemCargaAtual,
  CamposDaCargaAtual,
  PremissasDaTransicao,
  ResumoDaTransicao,
  TabelaDaTransicao,
  usarCargaAtual,
} from "../transicao/comum";
import { barrasDaTransicao, descricaoDaTransicao } from "../transicao/series";
import { Aviso } from "../ui/aviso";
import { BlocoRastreabilidade } from "../ui/bloco-rastreabilidade";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Select } from "../ui/campo";
import { EstadoRegiao } from "../ui/estado-regiao";
import { GraficoDeBarrasEmpilhadas } from "../ui/grafico";

// P6 Simulador público (história 69): a transição de 2026 a 2033 sem Conta. Os limites estão decididos
// em `docs/design/prototipos-onda2.md` e valem aqui: até três linhas de valor; enquadramento escolhido
// numa lista de quatro, sem NCM, NBS nem IA; sem memória de cálculo, base legal por dispositivo, Imposto
// Seletivo, regimes especiais, Empresa atendida, Cenário, PDF ou planilha; nada é guardado; dez
// Simulações por hora por navegador, contra abuso e não como cota.
export const MAXIMO_DE_LINHAS = 3;
export const LIMITE_POR_HORA = 10;

export const enquadramentos = [
  { valor: "padrao", rotulo: "Alíquota padrão", reducao: "0.00" },
  { valor: "r60", rotulo: "Redução de 60%", reducao: "60.00" },
  { valor: "r30", rotulo: "Redução de 30%", reducao: "30.00" },
  { valor: "zero", rotulo: "Alíquota zero", reducao: "100.00" },
] as const;

const ufs = ufsDeDestino.map((u) => ({ valor: u, rotulo: u }));

type Linha = { chave: number; valor: string; enquadramento: string };

// "1.250,00" e "1250,5" viram "1250.00" e "1250.50"; zero, negativo e lixo, nulo.
export const lerValor = (t: string) => {
  const n = t.trim().replace(/\s/g, "");
  const normal = n.includes(",") ? n.replace(/\./g, "").replace(",", ".") : n;
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(normal) || Number(normal) <= 0) return null;
  const [i = "0", f = ""] = normal.split(".");
  return `${Number(i)}.${f.padEnd(2, "0")}`;
};

type Valores = { base: string; reducao: string; rotulo: string }[];
const calcularResultado = (valores: Valores, ufDestino: string, cargaAtual?: CargaAtual) => ({
  t: calcularTransicao({
    linhas: valores.map((v) => ({ base: v.base, reducao: v.reducao })),
    ufDestino,
    cargaAtual,
  }),
  resumo: valores.map((v, i) => `Linha ${i + 1}: ${v.rotulo}`),
});
const valoresDe = (linhas: { base: string | null; enquadramento: string }[]): Valores =>
  linhas.map((l) => {
    const e = enquadramentos.find((x) => x.valor === l.enquadramento) ?? enquadramentos[0];
    return { base: l.base ?? "0.00", reducao: e.reducao, rotulo: e.rotulo };
  });

// Só do protótipo (`?simular=resultado`): um resultado já calculado para revisar a tela.
const EXEMPLO = [
  { chave: 1, valor: "120.000,00", enquadramento: "padrao" },
  { chave: 2, valor: "80.000,00", enquadramento: "r60" },
];
const CARGA_DO_EXEMPLO = { federal: "9.25", subnacional: "17.00" };

type Fase = "vazio" | "carregando" | "resultado" | "erro" | "limite";

export const SimuladorPublico = ({
  versao,
  estado,
}: {
  versao: { id: string; data: string };
  // Só do protótipo: `?simular=resultado|carregando|erro-motor|limite`.
  estado: string;
}) => {
  const comExemplo = estado === "resultado";
  const [linhas, setLinhas] = useState<Linha[]>(
    comExemplo ? EXEMPLO : [{ chave: 1, valor: "", enquadramento: "padrao" }],
  );
  const [uf, setUf] = useState("SP");
  const carga = usarCargaAtual(comExemplo ? CARGA_DO_EXEMPLO : undefined);
  const [erro, setErro] = useState<string>();
  const [resultado, setResultado] = useState<{ t: Transicao; resumo: string[] } | null>(() =>
    comExemplo
      ? calcularResultado(
          valoresDe(
            EXEMPLO.map((l) => ({ base: lerValor(l.valor), enquadramento: l.enquadramento })),
          ),
          "SP",
          CARGA_DO_EXEMPLO,
        )
      : null,
  );
  const inicial: Fase =
    estado === "carregando"
      ? "carregando"
      : estado === "limite"
        ? "limite"
        : estado === "erro-motor"
          ? "erro"
          : "vazio";
  const [fase, setFase] = useState<Fase>(comExemplo ? "resultado" : inicial);
  const titulo = useRef<HTMLHeadingElement>(null);

  const mudar = (chave: number, p: Partial<Linha>) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...p } : l)));

  const simular = () => {
    if (fase === "limite" || fase === "carregando") return;
    const lidas = linhas.map((l) => ({ ...l, base: lerValor(l.valor) }));
    if (lidas.some((l) => l.base === null))
      return setErro("Informe o valor de cada linha, maior que zero, como 1250,00.");
    if (carga.erroFederal || carga.erroSubnacional)
      return setErro("Corrija a carga atual, ou deixe os dois campos vazios.");
    setErro(undefined);
    setFase("carregando");
    setTimeout(() => {
      if (estado === "erro-motor") return setFase("erro");
      setResultado(calcularResultado(valoresDe(lidas), uf, carga.carga));
      setFase("resultado");
      requestAnimationFrame(() => titulo.current?.focus());
    }, 700);
  };

  const t = resultado?.t;
  return (
    <>
      <section aria-labelledby="titulo-simulador" className="contentor">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 py-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-6">
            <h1 id="titulo-simulador" className="texto-display min-w-0 text-balance">
              A transição até 2033, ano a ano.
            </h1>
            <p className="max-w-[40ch] text-lg">
              Informe o valor e o enquadramento. Sem Conta, nada é guardado.
            </p>
          </div>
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
            aria-label="Simulador da Reforma"
            className="flex min-w-0 flex-col gap-6 bg-painel p-6 sm:p-10"
          >
            <div className="flex flex-col gap-4">
              {linhas.map((l, i) => (
                <div
                  key={l.chave}
                  className="grid grid-cols-[minmax(0,1fr)] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                >
                  <Campo
                    rotulo={`Valor da operação, R$${linhas.length > 1 ? `, linha ${i + 1}` : ""}`}
                  >
                    {(p) => (
                      <CampoTexto
                        {...p}
                        inputMode="decimal"
                        placeholder="0,00"
                        className="texto-numero text-right"
                        value={l.valor}
                        onChange={(e) => mudar(l.chave, { valor: e.target.value })}
                      />
                    )}
                  </Campo>
                  <Campo rotulo={`Enquadramento${linhas.length > 1 ? `, linha ${i + 1}` : ""}`}>
                    {(p) => (
                      <Select
                        {...p}
                        value={l.enquadramento}
                        onValueChange={(v) => mudar(l.chave, { enquadramento: v })}
                        opcoes={enquadramentos.map((e) => ({ valor: e.valor, rotulo: e.rotulo }))}
                      />
                    )}
                  </Campo>
                  {linhas.length > 1 && (
                    <Botao
                      variante="fantasma"
                      aria-label={`Remover a linha ${i + 1}`}
                      onClick={() => setLinhas((ls) => ls.filter((x) => x.chave !== l.chave))}
                    >
                      Remover
                    </Botao>
                  )}
                </div>
              ))}
              {linhas.length < MAXIMO_DE_LINHAS && (
                <div>
                  <Botao
                    variante="secundario"
                    onClick={() =>
                      setLinhas((ls) => [
                        ...ls,
                        {
                          chave: Math.max(...ls.map((x) => x.chave)) + 1,
                          valor: "",
                          enquadramento: "padrao",
                        },
                      ])
                    }
                  >
                    Adicionar linha
                  </Botao>
                </div>
              )}
              <p className="texto-legenda max-w-prose text-grafite">
                Você escolhe o enquadramento: o Conferai não classifica o Item nesta página.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="UF de destino">
                {(p) => <Select {...p} value={uf} onValueChange={setUf} opcoes={ufs} />}
              </Campo>
            </div>
            <fieldset className="flex flex-col gap-3">
              <legend className="texto-rotulo mb-2">
                Carga atual <span className="font-normal text-grafite">(opcional)</span>
              </legend>
              <CamposDaCargaAtual c={carga} />
            </fieldset>
            {erro && (
              <Aviso tom="erro" titulo={erro}>
                Nada foi calculado.
              </Aviso>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Botao
                variante="primario"
                type="submit"
                disabled={fase === "limite"}
                carregando={fase === "carregando"}
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                Simular
              </Botao>
              <p className="texto-legenda text-grafite max-sm:hidden">
                Ctrl/⌘ Enter também simula.
              </p>
            </div>
          </form>
        </div>
      </section>

      <section
        aria-labelledby="titulo-resultado"
        className="border-t border-divisor py-12"
        aria-live="polite"
      >
        <div className="contentor flex flex-col gap-6">
          <h2 id="titulo-resultado" ref={titulo} tabIndex={-1} className="texto-titulo-pagina">
            Resultado
          </h2>
          {fase === "vazio" && (
            <p className="texto-corpo max-w-prose text-grafite">
              O resultado aparece aqui, com a Versão das tabelas e as premissas.
            </p>
          )}
          {fase === "carregando" && (
            <EstadoRegiao tipo="carregando" titulo="Calculando a transição" linhas={4} />
          )}
          {fase === "erro" && (
            <EstadoRegiao
              tipo="erro"
              faixa
              titulo="Não foi possível simular"
              descricao="O motor não respondeu. O que você digitou continua no formulário."
              acao={{ rotulo: "Tentar de novo", aoClicar: simular }}
            />
          )}
          {fase === "limite" && (
            <Aviso
              tom="aviso"
              titulo={`Você chegou ao limite de ${LIMITE_POR_HORA} Simulações por hora neste navegador`}
              acao={
                <Botao asChild variante="secundario">
                  <Link href="/cadastro">Começar no Plano Gratuito</Link>
                </Botao>
              }
            >
              Tente de novo mais tarde. O Plano Gratuito não pede cartão e inclui 20 Simulações por
              mês, com Empresa atendida.
            </Aviso>
          )}
          {fase === "resultado" && t && resultado && (
            <div className="flex flex-col gap-8">
              <BlocoRastreabilidade
                versao={versao}
                extras={[
                  {
                    rotulo: "Enquadramento",
                    valor: `Escolhido por você. ${resultado.resumo.join("; ")}`,
                  },
                  {
                    rotulo: "Base legal",
                    valor: "LC 214/2025. O dispositivo exato vem da Classificação, com Conta.",
                  },
                  { rotulo: "Cronograma", valor: `Da Versão ${versao.id}, de 2026 a 2033` },
                ]}
              />
              <ResumoDaTransicao transicao={t} />
              {!t.cargaAtual && <AvisoSemCargaAtual />}
              <TabelaDaTransicao transicao={t} />
              <GraficoDeBarrasEmpilhadas
                titulo={
                  t.antes ? "Carga por ano, do antes a 2033" : "CBS e IBS por ano, de 2026 a 2033"
                }
                descricao={descricaoDaTransicao(t)}
                {...barrasDaTransicao(t)}
              />
              <PremissasDaTransicao
                transicao={t}
                linhas={[
                  {
                    rotulo: "Operação",
                    valor: (
                      <span className="texto-numero">
                        {formatarMoeda(t.base)}, em {resultado.resumo.length}{" "}
                        {resultado.resumo.length === 1 ? "linha" : "linhas"}
                      </span>
                    ),
                  },
                ]}
              />
              <p className="texto-legenda max-w-prose text-grafite">
                O enquadramento foi escolhido por você. A decisão e a responsabilidade por ele são
                do profissional.
              </p>
              <div>
                <Botao asChild variante="secundario">
                  <Link href="/cadastro">Guardar numa Empresa atendida, no Plano Gratuito</Link>
                </Botao>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};
