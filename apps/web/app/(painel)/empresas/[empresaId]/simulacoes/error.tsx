"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { EstadoRegiao } from "../../../../../componentes/ui/estado-regiao";

// Erro da seção Simulações (7.2): diz o que houve e oferece tentar de novo; nada foi alterado.
export default function Erro({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <EstadoRegiao
        tipo="erro"
        titulo="Não foi possível carregar a Simulação"
        descricao="O servidor não respondeu. Nada foi alterado."
        acao={{
          rotulo: "Tentar de novo",
          aoClicar: () =>
            startTransition(() => {
              router.refresh();
              reset();
            }),
        }}
      />
    </div>
  );
}
