"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Botao } from "../../botao";
import { Selo, SeloComMoldura } from "../../selo";
import { type LinhaDaPlanilha, PLANILHA, VERSAO } from "./dados";
import { BaseLegal } from "./nota";

// Protótipo C, "Interface que responde" (Motion, ex-Framer Motion): o visitante faz o fluxo. Importa a planilha
// (as linhas voam para o catálogo, layout compartilhado), roda Classificar todos (selos chegam com mola), abre um
// Item (a linha vira o painel) e confirma (o carimbo bate). Movimento reduzido: as mesmas etapas, sem animação.

// Ação na própria página (o Botao da casa é link): mesmas classes de globals.css.
const Acao = ({
  variante = "primario",
  onClick,
  children,
}: {
  variante?: "primario" | "terciario";
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button type="button" onClick={onClick} className={`botao botao-${variante}`}>
    {children}
  </button>
);

type Etapa = "planilha" | "catalogo" | "classificando" | "classificado";
const mola = { type: "spring", stiffness: 420, damping: 30 } as const;

const Resultado = ({ l, confirmada }: { l: LinhaDaPlanilha; confirmada: boolean }) =>
  l.resultado.tipo === "regra" ? (
    <span className="flex flex-wrap items-center gap-2">
      {confirmada ? <SeloComMoldura estado="confirmada" /> : <Selo estado="sugerida" />}
      <span className="texto-legenda text-grafite">
        por regra, <code className="texto-codigo">{l.resultado.cClassTrib}</code>
      </span>
    </span>
  ) : (
    <span className="flex flex-wrap items-center gap-2">
      <Selo estado="aRevisar" />
      <span className="texto-legenda text-grafite">{l.resultado.motivo}</span>
    </span>
  );

export const InterfaceViva = () => {
  const reduzir = useReducedMotion();
  const [etapa, setEtapa] = useState<Etapa>("planilha");
  const [aberto, setAberto] = useState<number | null>(null);
  const [confirmados, setConfirmados] = useState<Set<number>>(new Set());
  const t = (x: object) => (reduzir ? { duration: 0 } : x);

  const classificar = () => {
    setEtapa("classificando");
    setTimeout(() => setEtapa("classificado"), reduzir ? 0 : 1400);
  };
  const reiniciar = () => {
    setEtapa("planilha");
    setAberto(null);
    setConfirmados(new Set());
  };
  const linhaAberta = aberto === null ? null : PLANILHA[aberto];

  return (
    <div>
      <section className="contentor flex flex-col gap-6 py-16">
        <h1 className="texto-display max-w-[26ch]">
          Da planilha à Classificação confirmada, com as suas mãos.
        </h1>
        <p className="max-w-[52ch] text-lg">
          Faça o fluxo: importe a planilha, classifique todos, abra um Item e confirme. Códigos e
          base legal da tabela oficial {VERSAO.codigo}; nomes dos Itens de exemplo.
        </p>
      </section>

      <LayoutGroup>
        <section className="contentor grid grid-cols-[minmax(0,1fr)] gap-8 pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <h2 className="texto-titulo-secao">itens.xlsx</h2>
            <div className="min-h-80 bg-painel p-4">
              {etapa === "planilha" ? (
                <table className="texto-tabela w-full">
                  <thead>
                    <tr className="text-left text-grafite">
                      <th className="texto-rotulo py-1 font-medium">Descrição</th>
                      <th className="texto-rotulo py-1 text-right font-medium">NCM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PLANILHA.map((l, i) => (
                      <motion.tr
                        key={l.ncm}
                        layoutId={`linha-${i}`}
                        transition={t(mola)}
                        className="border-t border-divisor bg-papel"
                      >
                        <td className="px-2 py-2">{l.descricao}</td>
                        <td className="texto-codigo px-2 py-2 text-right">{l.ncm}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="texto-legenda text-grafite">
                  6 linhas lidas, 6 aceitas. O relatório por linha fica guardado.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              {etapa === "planilha" && (
                <Acao onClick={() => setEtapa("catalogo")}>Importar planilha</Acao>
              )}
              {etapa === "catalogo" && <Acao onClick={classificar}>Classificar todos</Acao>}
              {etapa !== "planilha" && (
                <Acao variante="terciario" onClick={reiniciar}>
                  Recomeçar
                </Acao>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <h2 className="texto-titulo-secao">Catálogo da Empresa atendida</h2>
            <div className="relative min-h-80 bg-papel p-4 outline outline-1 outline-divisor">
              <AnimatePresence>
                {etapa === "classificando" && (
                  <motion.div
                    key="barra"
                    className="absolute top-0 left-0 h-1 w-full origin-left bg-nota"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    exit={{ opacity: 0 }}
                    transition={t({ duration: 1.3, ease: [0.16, 1, 0.3, 1] })}
                  />
                )}
              </AnimatePresence>
              {etapa === "planilha" ? (
                <p className="texto-legenda text-grafite">Sem Itens ainda.</p>
              ) : (
                <ul className="flex flex-col">
                  {PLANILHA.map((l, i) => (
                    <motion.li
                      key={l.ncm}
                      layoutId={`linha-${i}`}
                      transition={t({ ...mola, delay: i * 0.05 })}
                      className="border-t border-divisor first:border-t-0"
                    >
                      <button
                        type="button"
                        disabled={etapa !== "classificado"}
                        onClick={() => setAberto(i)}
                        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-2 py-3 text-left enabled:hover:bg-realce"
                      >
                        <span className="texto-tabela">{l.descricao}</span>
                        <span className="texto-codigo text-right">{l.ncm}</span>
                        <span className="col-span-2 min-h-7">
                          <AnimatePresence>
                            {etapa === "classificado" && (
                              <motion.span
                                className="block"
                                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={t({ ...mola, delay: i * 0.12 })}
                              >
                                <Resultado l={l} confirmada={confirmados.has(i)} />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </ul>
              )}

              <AnimatePresence>
                {linhaAberta && aberto !== null && (
                  <motion.div
                    key="painel"
                    role="dialog"
                    aria-label={linhaAberta.descricao}
                    className="absolute inset-0 z-10 flex flex-col gap-5 bg-elevada p-6"
                    initial={{ opacity: 0, scale: 0.97, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={t(mola)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="texto-titulo-bloco">{linhaAberta.descricao}</p>
                        <p className="texto-codigo text-grafite">NCM {linhaAberta.ncm}</p>
                      </div>
                      <Acao variante="terciario" onClick={() => setAberto(null)}>
                        Fechar
                      </Acao>
                    </div>
                    <span aria-hidden="true" className="block h-0.5 w-16 bg-tinta" />
                    {linhaAberta.resultado.tipo === "regra" ? (
                      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2">
                        <dt className="texto-rotulo text-grafite">cClassTrib</dt>
                        <dd className="texto-codigo">{linhaAberta.resultado.cClassTrib}</dd>
                        <dt className="texto-rotulo text-grafite">Base legal</dt>
                        <dd className="texto-tabela">
                          <BaseLegal />
                        </dd>
                        <dt className="texto-rotulo text-grafite">Versão das tabelas</dt>
                        <dd className="texto-codigo">{`${VERSAO.codigo}, ${VERSAO.data}`}</dd>
                        <dt className="texto-rotulo text-grafite">Estado</dt>
                        <dd>
                          <motion.span
                            key={confirmados.has(aberto) ? "c" : "s"}
                            className="inline-block"
                            initial={
                              confirmados.has(aberto)
                                ? { scale: 1.8, rotate: -8, opacity: 0 }
                                : false
                            }
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            transition={t({ type: "spring", stiffness: 520, damping: 16 })}
                          >
                            <SeloComMoldura
                              estado={confirmados.has(aberto) ? "confirmada" : "sugerida"}
                            />
                          </motion.span>
                        </dd>
                      </dl>
                    ) : (
                      <p className="texto-corpo">
                        {linhaAberta.resultado.motivo}. No produto, a IA sugere citando a base legal
                        e a Classificação fica a revisar até você decidir.
                      </p>
                    )}
                    {linhaAberta.resultado.tipo === "regra" && !confirmados.has(aberto) && (
                      <div>
                        <Acao onClick={() => setConfirmados((c) => new Set(c).add(aberto))}>
                          Confirmar Classificação
                        </Acao>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </LayoutGroup>

      <section className="contentor flex flex-col items-start gap-6 border-t border-divisor py-16">
        <h2 className="texto-titulo-pagina">Fim do protótipo C.</h2>
        <p className="texto-corpo max-w-[56ch]">
          Motion (Framer Motion): o movimento responde ao que o visitante faz, com layout
          compartilhado e molas.
        </p>
        <Botao href="/prototipos/motion" variante="secundario">
          Voltar aos protótipos de motion
        </Botao>
      </section>
    </div>
  );
};
