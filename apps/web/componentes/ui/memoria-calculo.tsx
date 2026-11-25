import { type ReactNode, useId } from "react";
import { BlocoRastreabilidade } from "./bloco-rastreabilidade";
import { cn } from "./cn";
import { RegiaoRolavel } from "./regiao-rolavel";

// As fórmulas vêm das tabelas da Receita com os nomes das variáveis do motor; a tela mostra em português.
const NOMES: Record<string, string> = {
  aliquota: "alíquota",
  aliquotaAdRem: "alíquota ad rem",
  aliquotaAdRemPrincipal: "alíquota ad rem principal",
  aliquotaAdRemSecundaria: "alíquota ad rem secundária",
  aliquotaAdValorem: "alíquota ad valorem",
  aliquotaEfetiva: "alíquota efetiva",
  baseCalculo: "base de cálculo",
  baseCalculoInformada: "base de cálculo informada",
  impostoSeletivoCalculado: "Imposto Seletivo calculado",
  impostoSeletivoInformado: "Imposto Seletivo informado",
  pBio: "percentual de biocombustível",
  percentualDiferimento: "percentual de diferimento",
  percentualReducao: "percentual de redução",
  pRedutorCompraGov: "redutor de compra governamental",
  quantidade: "quantidade",
  tributoCalculado: "tributo calculado",
  variacaoPontoPercentual: "variação em pontos percentuais",
};
export const formulaLegivel = (expressao: string) =>
  expressao
    .replace(/[A-Za-z][A-Za-z0-9]*/g, (nome) => NOMES[nome] ?? nome)
    .replace(
      /\s*([*/+-])\s*/g,
      (_, op: string) => ` ${op === "*" ? "×" : op === "/" ? "÷" : op === "-" ? "−" : op} `,
    )
    .replace(/\s+/g, " ")
    .trim();

export type EtapaCalculo = {
  etapa: string;
  base: string;
  aliquota: string;
  valor: string;
  // Fórmula do tratamento, como a tabela a publica (memória de cálculo da API).
  expressao?: string;
};

type Props = Parameters<typeof BlocoRastreabilidade>[0];

// Memória de cálculo da Simulação (S4): etapas com número em mono à direita e o total em
// `numero-grande` (no máximo um por tela). O bloco de rastreabilidade vem junto, na primeira dobra.
export const MemoriaCalculo = ({
  titulo,
  etapas,
  total,
  nota,
  rastreabilidade,
}: {
  titulo: string;
  etapas: EtapaCalculo[];
  total: { rotulo: string; valor: string };
  nota?: ReactNode;
  rastreabilidade: Props;
}) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex max-w-3xl flex-col gap-4">
      <h3 id={id} className="texto-titulo-bloco">
        {titulo}
      </h3>
      <BlocoRastreabilidade {...rastreabilidade} />
      <RegiaoRolavel rotulo="Etapas da memória de cálculo" className="overflow-x-auto">
        <table className="texto-tabela w-full border-collapse text-left">
          <caption className="sr-only">{titulo}</caption>
          <thead>
            <tr className="border-b border-borda">
              <th scope="col" className="texto-rotulo px-3 py-2 text-grafite">
                Etapa
              </th>
              {["Base de cálculo", "Alíquota", "Valor"].map((c) => (
                <th key={c} scope="col" className="texto-rotulo px-3 py-2 text-right text-grafite">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {etapas.map((e) => (
              <tr key={e.etapa} className="border-b border-divisor">
                <th scope="row" className="px-3 py-1.5 text-left font-normal">
                  {e.etapa}
                  {e.expressao && (
                    <code className="texto-codigo mt-0.5 block max-w-md break-words text-grafite">
                      {formulaLegivel(e.expressao)}
                    </code>
                  )}
                </th>
                <td className="texto-numero px-3 py-1.5 text-right">{e.base}</td>
                <td className="texto-numero px-3 py-1.5 text-right">{e.aliquota}</td>
                <td className="texto-numero px-3 py-1.5 text-right">{e.valor}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3} className="texto-rotulo px-3 pt-3 pb-2 text-left">
                {total.rotulo}
              </th>
              <td className={cn("texto-numero-grande px-3 pt-3 pb-2 text-right whitespace-nowrap")}>
                {total.valor}
              </td>
            </tr>
          </tfoot>
        </table>
      </RegiaoRolavel>
      {nota && <p className="texto-legenda text-grafite">{nota}</p>}
    </section>
  );
};
