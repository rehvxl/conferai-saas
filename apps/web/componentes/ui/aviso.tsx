import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "./cn";
import { IconeARevisar, IconeConfirmada, IconeDivergente, IconeInfo } from "./icones";

type Tom = "aviso" | "erro" | "sucesso" | "info";

// Aviso é preenchimento, sem borda lateral e sem sombra, com ícone e título em texto: a cor nunca
// fala sozinha. `aviso` usa a cor de "a revisar", `erro` a de divergente, `sucesso` a de confirmada.
const tons: Record<Tom, { classes: string; Icone: ComponentType<SVGProps<SVGSVGElement>> }> = {
  aviso: { classes: "bg-aviso-fundo text-aviso-texto", Icone: IconeARevisar },
  erro: { classes: "bg-erro-fundo text-erro-texto", Icone: IconeDivergente },
  sucesso: { classes: "bg-sucesso-fundo text-sucesso-texto", Icone: IconeConfirmada },
  info: { classes: "bg-estado-sugerida-fundo text-estado-sugerida-texto", Icone: IconeInfo },
};

export const Aviso = ({
  tom = "aviso",
  titulo,
  children,
  acao,
  className,
}: {
  tom?: Tom;
  titulo: string;
  children?: ReactNode;
  acao?: ReactNode;
  className?: string;
}) => {
  const { classes, Icone } = tons[tom];
  return (
    <div
      role={tom === "erro" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-start gap-x-3 gap-y-2 rounded-sm px-3 py-2",
        classes,
        className,
      )}
    >
      <Icone className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-0.5">
        <p className="texto-rotulo">{titulo}</p>
        {children && <p className="texto-legenda">{children}</p>}
      </div>
      {acao && <div className="shrink-0">{acao}</div>}
    </div>
  );
};

// Faixa junto da Versão das tabelas (arquitetura de informação, 7.7). Não bloqueia nada.
export const AvisoTabelasDesatualizadas = ({
  ultimaSincronizacao,
  versaoId,
  acao,
}: {
  ultimaSincronizacao: string;
  versaoId: string;
  acao?: ReactNode;
}) => (
  <Aviso tom="aviso" titulo="As tabelas podem estar desatualizadas" acao={acao}>
    A última sincronização bem-sucedida foi em {ultimaSincronizacao}, com a Versão das tabelas{" "}
    <span className="texto-codigo">{versaoId}</span>. Os resultados abaixo usam essa Versão e
    continuam disponíveis.
  </Aviso>
);

const recursos = {
  classificacao: ["Classificações", "pedir Classificação"],
  simulacao: ["Simulações", "simular"],
  empresa: ["Empresas atendidas", "cadastrar Empresa atendida"],
} as const;

// Limite do Plano (7.4): avisa ao se aproximar e ao atingir, no ponto de uso. Ler, editar e
// exportar dados existentes continuam. O ponto de corte do "próximo" é do chamador.
export const AvisoLimitePlano = ({
  recurso,
  usado,
  limite,
  plano,
  acao,
}: {
  recurso: keyof typeof recursos;
  usado: number;
  limite: number;
  plano: string;
  acao?: ReactNode;
}) => {
  const [nome, verbo] = recursos[recurso];
  const atingido = usado >= limite;
  return (
    <Aviso
      tom="aviso"
      titulo={
        atingido
          ? `Limite do Plano ${plano} atingido: ${usado} de ${limite} ${nome}`
          : `Você usou ${usado} de ${limite} ${nome} no Plano ${plano}`
      }
      acao={acao}
    >
      {atingido
        ? `Para ${verbo}, mude de Plano. Ler, editar e exportar os dados existentes continuam disponíveis.`
        : `Ao chegar ao limite, não será possível ${verbo}. Ler, editar e exportar continuam disponíveis.`}
    </Aviso>
  );
};

// História 54: o aviso de responsabilidade aparece onde há Classificação sugerida. Legenda, sem
// alarme e sem cor de erro (DESIGN.md, princípio 3).
export const AvisoResponsabilidade = () => (
  <p className="texto-legenda max-w-xl text-grafite">
    A Classificação sugerida é uma proposta. A decisão e a responsabilidade por ela são do
    profissional que a confirma.
  </p>
);
