import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import {
  Aviso,
  BlocoRastreabilidade,
  Botao,
  Definicao,
  Secao,
  SeloEstado,
  T,
  Tela,
} from "../../../componentes/ui";
import { useDados } from "../../../dados/estado";
import {
  opcoesDeSimulacao,
  ULTIMA_SINCRONIZACAO,
  VERSAO_VIGENTE,
} from "../../../dados/ilustrativo";
import { aplicarBps, moeda, percentual } from "../../../dados/simulacao";

const Linha = ({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) => (
  <View className="flex-row items-baseline justify-between gap-3 border-b border-divisor py-2">
    <T v="corpo" className="flex-1">
      {rotulo}
    </T>
    <T v={forte ? "numeroGrande" : "numero"}>{valor}</T>
  </View>
);

// Resultado da Simulação (M6): base legal e Versão na primeira dobra, memória de cálculo logo abaixo, e a
// origem dita em texto: neste aparelho, com as tabelas da Versão baixada.
export default function Resultado() {
  const { opcao, valor, uf } = useLocalSearchParams<{
    opcao: string;
    valor: string;
    uf?: string;
  }>();
  const router = useRouter();
  const { offline } = useDados();
  const [salva, setSalva] = useState(false);
  const o = opcoesDeSimulacao.find((x) => x.itemId === opcao) ?? opcoesDeSimulacao[0];
  if (!o) return null;
  const base = BigInt(valor ?? "100000");
  const cbsBps = Math.floor((o.cbsBps * (10000 - o.reducaoBps)) / 10000);
  const ibsBps = Math.floor((o.ibsBps * (10000 - o.reducaoBps)) / 10000);
  const cbs = aplicarBps(base, BigInt(cbsBps));
  const ibs = aplicarBps(base, BigInt(ibsBps));
  return (
    <Tela titulo="Resultado" voltar="Simulação" aoVoltar={() => router.back()}>
      <View className="gap-2">
        <T v="bloco">{o.rotulo}</T>
        <SeloEstado estado={o.estado} />
      </View>
      {o.estado !== "confirmada" ? (
        <Aviso titulo="Item com Classificação apenas sugerida">
          O resultado vale para a sugestão. Confirme a Classificação do Item antes de usar o número.
        </Aviso>
      ) : null}
      <BlocoRastreabilidade
        versao={VERSAO_VIGENTE}
        linhas={[
          {
            rotulo: "Base legal",
            valor: (
              <T v="tabela" className="text-nota underline">
                {o.baseLegal.norma}, {o.baseLegal.dispositivo}
              </T>
            ),
          },
          { rotulo: "cClassTrib", valor: <T v="codigo">{o.cClassTrib}</T> },
          {
            rotulo: "Cálculo",
            valor: <T>Neste aparelho, tabelas baixadas em {ULTIMA_SINCRONIZACAO.split(" ")[0]}</T>,
          },
        ]}
      />
      <Secao titulo="Totais">
        <Linha rotulo="CBS" valor={moeda(cbs)} />
        <Linha rotulo="IBS" valor={moeda(ibs)} />
        <Linha rotulo="Imposto Seletivo" valor={moeda(0n)} />
        <Linha rotulo="Devido" valor={moeda(cbs + ibs)} forte />
      </Secao>
      <Secao titulo="Memória de cálculo">
        <Definicao rotulo="Base">
          <T v="numero">{moeda(base)}</T>
        </Definicao>
        <Definicao rotulo="Destino">
          <T v="numero">{uf ?? "SP"}</T>
        </Definicao>
        <Definicao rotulo="CBS">
          <T v="numero">
            {percentual(cbsBps)}
            {o.reducaoBps ? `, com redução de ${percentual(o.reducaoBps).replace("00%", "%")}` : ""}
          </T>
        </Definicao>
        <Definicao rotulo="IBS">
          <T v="numero">{percentual(ibsBps)}</T>
        </Definicao>
      </Secao>
      {offline ? (
        <Aviso titulo="Sem internet">
          A Simulação fica neste aparelho e é salva na Conta quando houver conexão.
        </Aviso>
      ) : (
        <Botao
          rotulo={salva ? "Simulação salva na Conta" : "Salvar na Conta"}
          disabled={salva}
          onPress={() => setSalva(true)}
        />
      )}
      <T v="legenda">Valores de exemplo do protótipo: nenhum foi conferido contra a Receita.</T>
    </Tela>
  );
}
