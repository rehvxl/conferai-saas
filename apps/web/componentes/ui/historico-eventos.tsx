export type EventoHistorico = {
  // Data civil ISO (AAAA-MM-DD).
  em: string;
  conta: string;
  acao: string;
  versaoId: string;
};

// Histórico da Classificação (51): só acréscimo, cada evento com data, Conta, ação e Versão das
// tabelas. A linha resumida diz quantos eventos há; a lista abre por teclado (details nativo).
export const HistoricoEventos = ({
  eventos,
  abertoInicial,
}: {
  eventos: EventoHistorico[];
  abertoInicial?: boolean;
}) => (
  <details open={abertoInicial} className="group">
    <summary className="texto-rotulo flex min-h-(--controle) cursor-pointer items-center gap-2 rounded-sm hover:bg-realce">
      Histórico, <span className="texto-numero">{eventos.length}</span>{" "}
      {eventos.length === 1 ? "evento" : "eventos"}
    </summary>
    <ol className="flex flex-col border-l border-divisor">
      {eventos.map((e, i) => (
        // Histórico só de acréscimo: a posição identifica o evento (dois no mesmo dia podem ter a mesma ação).
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: lista que só cresce no fim, nunca reordena
          key={`${i}-${e.em}-${e.acao}`}
          className="texto-tabela flex flex-col gap-0.5 py-1.5 pl-3"
        >
          <span>
            <span className="texto-codigo">{e.em}</span>, {e.acao}
          </span>
          <span className="texto-legenda text-grafite">
            {e.conta}, Versão das tabelas <span className="texto-codigo">{e.versaoId}</span>
          </span>
        </li>
      ))}
    </ol>
  </details>
);
