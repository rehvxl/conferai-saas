import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Aviso, Botao, CampoTexto, Filtros, T, Tela } from "../../../componentes/ui";
import { useDados } from "../../../dados/estado";
import {
  opcoesDeSimulacao,
  ULTIMA_SINCRONIZACAO,
  VERSAO_VIGENTE,
} from "../../../dados/ilustrativo";
import { emCentavos } from "../../../dados/simulacao";

// M6, Simulação: nova e resultado. Funciona sem internet: o motor está no aparelho, com as tabelas da
// última Versão baixada (história 100). Offline, só o salvar na Conta espera a conexão.
export default function Simulacao() {
  const router = useRouter();
  const { offline } = useDados();
  const [opcao, setOpcao] = useState(opcoesDeSimulacao[0]?.itemId ?? "");
  const [valor, setValor] = useState("1.000,00");
  const [uf, setUf] = useState("SP");
  const [tentou, setTentou] = useState(false);
  const centavos = emCentavos(valor);
  const simular = () => {
    setTentou(true);
    if (centavos === null || centavos <= 0n) return;
    router.push(`/simulacao/resultado?opcao=${opcao}&valor=${centavos}&uf=${uf}`);
  };
  return (
    <Tela titulo="Simulação">
      <Aviso tom="info" titulo="Calculada neste aparelho">
        Versão das tabelas {VERSAO_VIGENTE.id}, baixada em {ULTIMA_SINCRONIZACAO.split(" ")[0]}.
        {offline ? " Sem internet, a Simulação continua." : " Funciona também sem internet."}
      </Aviso>
      <View className="gap-1">
        <T v="rotulo">Item da Classificação</T>
        <Filtros
          rotulo="Item da Classificação"
          valor={opcao}
          aoMudar={setOpcao}
          opcoes={opcoesDeSimulacao.map((o) => ({ valor: o.itemId, rotulo: o.rotulo }))}
        />
      </View>
      <CampoTexto
        rotulo="Valor do Item"
        value={valor}
        onChangeText={setValor}
        keyboardType="decimal-pad"
        ajuda="Em reais, com vírgula nos centavos."
        erro={
          tentou && (centavos === null || centavos <= 0n)
            ? "Informe um valor, como 1.000,00."
            : undefined
        }
      />
      <View className="gap-1">
        <T v="rotulo">UF de destino</T>
        <Filtros
          rotulo="UF de destino"
          valor={uf}
          aoMudar={setUf}
          opcoes={["SP", "MG", "RJ"].map((u) => ({ valor: u, rotulo: u }))}
        />
      </View>
      <Botao variante="primario" rotulo="Simular" onPress={simular} />
    </Tela>
  );
}
