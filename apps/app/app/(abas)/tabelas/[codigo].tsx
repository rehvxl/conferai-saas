import { useLocalSearchParams, useRouter } from "expo-router";
import { BlocoRastreabilidade, Definicao, Secao, T, Tela } from "../../../componentes/ui";
import { codigos, VERSAO_VIGENTE } from "../../../dados/ilustrativo";
import type { NomeTabela } from "../../../dados/tipos";

// Detalhe de um código das tabelas (M7): descrição, vigência e, quando há, a base legal com o trecho à
// vista, junto da Versão das tabelas (princípio 1).
export default function Codigo() {
  const { codigo, tabela } = useLocalSearchParams<{ codigo: string; tabela: NomeTabela }>();
  const router = useRouter();
  const c = codigos[tabela ?? "ncm"]?.find((x) => x.codigo === codigo);
  if (!c)
    return (
      <Tela titulo="Código não encontrado" voltar="Tabelas" aoVoltar={() => router.back()}>
        <T>Este código não existe na Versão consultada.</T>
      </Tela>
    );
  return (
    <Tela titulo={c.codigo} voltar="Tabelas" aoVoltar={() => router.back()}>
      <T v="corpo">{c.descricao}</T>
      <BlocoRastreabilidade
        versao={VERSAO_VIGENTE}
        linhas={[
          ...(c.baseLegal
            ? [
                {
                  rotulo: "Base legal",
                  valor: (
                    <T v="tabela" className="text-nota underline">
                      {c.baseLegal.norma}, {c.baseLegal.dispositivo}
                    </T>
                  ),
                },
              ]
            : []),
          { rotulo: "Vigente desde", valor: <T v="codigo">{c.vigenteDesde}</T> },
        ]}
      />
      {c.baseLegal ? (
        <Secao titulo="Base legal">
          <T v="corpo" className="bg-painel px-3 py-2">
            “{c.baseLegal.trecho}”
          </T>
        </Secao>
      ) : (
        <Definicao rotulo="Base legal">
          <T v="legenda">Esta tabela não traz base legal por código.</T>
        </Definicao>
      )}
    </Tela>
  );
}
