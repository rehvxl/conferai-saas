"use client";

import { usePreferencias } from "../painel/preferencias";
import { Campo, Checkbox, Select } from "../ui/campo";
import { Tecla } from "../ui/tecla";

// ---- C5 Preferências ---------------------------------------------------------------------------

export const TelaPreferencias = () => {
  const { preferencias, definir } = usePreferencias();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Campo
        rotulo="Densidade das tabelas e controles"
        ajuda="Padrão usa linhas de 36 px; Confortável, 44 px."
      >
        {(p) => (
          <Select
            {...p}
            value={preferencias.densidade}
            onValueChange={(v) => definir({ densidade: v as "padrao" | "confortavel" })}
            opcoes={[
              { valor: "padrao", rotulo: "Padrão, 36 px" },
              { valor: "confortavel", rotulo: "Confortável, 44 px" },
            ]}
          />
        )}
      </Campo>
      <Campo rotulo="Tema" ajuda="Automático segue o tema do sistema.">
        {(p) => (
          <Select
            {...p}
            value={preferencias.tema}
            onValueChange={(v) => definir({ tema: v as "automatico" | "claro" | "escuro" })}
            opcoes={[
              { valor: "automatico", rotulo: "Automático" },
              { valor: "claro", rotulo: "Claro" },
              { valor: "escuro", rotulo: "Escuro" },
            ]}
          />
        )}
      </Campo>
      <div className="flex flex-col gap-1">
        <Checkbox
          rotulo="Atalhos de uma tecla"
          checked={preferencias.atalhos}
          onCheckedChange={(v) => definir({ atalhos: v === true })}
          aria-describedby="atalhos-ajuda"
        />
        <p id="atalhos-ajuda" className="texto-legenda max-w-prose text-grafite">
          Letras e <Tecla>/</Tecla> como <Tecla>j</Tecla> <Tecla>k</Tecla> <Tecla>c</Tecla> e{" "}
          <Tecla>g</Tecla> navegam fora dos campos de texto. Desligue se você usa leitor de voz ou
          teclado adaptado. <Tecla>Ctrl/⌘ K</Tecla> continua ligado.
        </p>
      </div>
      <p className="texto-legenda text-grafite">
        As escolhas valem na hora e ficam neste navegador.
      </p>
    </div>
  );
};
