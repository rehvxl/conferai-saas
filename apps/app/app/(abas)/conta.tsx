import { useRouter } from "expo-router";
import { Switch, View } from "react-native";
import { useCores } from "../../componentes/tema";
import { Botao, Definicao, Filtros, MedidorUso, Secao, T, Tela } from "../../componentes/ui";
import { useDados } from "../../dados/estado";
import { conta } from "../../dados/ilustrativo";

// M9, Conta e Plano, só leitura: a mesma Conta e o mesmo Plano da web, sem nova assinatura (98). Não há
// compra, mudança de Plano nem preço aqui, e nenhum botão ou link leva a isso: a Assinatura é vendida só na
// web (99). Lojas têm regras sobre o que um app pode dizer a respeito; o texto pede revisão antes de publicar.
// O Switch do react-native-web usa `activeThumbColor` (e ignora `thumbColor` ligado); no aparelho vale `thumbColor`.
const corDoPolegar = (cor: string) => ({ activeThumbColor: cor }) as object;

export default function Conta() {
  const router = useRouter();
  const c = useCores();
  const {
    offline,
    definirOffline,
    notificacoes,
    definirNotificacoes,
    aparencia,
    definirAparencia,
  } = useDados();
  return (
    <Tela titulo="Conta">
      <Secao titulo="Plano">
        <Definicao rotulo="E-mail">
          <T v="corpo">{conta.email}</T>
        </Definicao>
        <Definicao rotulo="Plano">
          <T v="corpo">{conta.plano}</T>
        </Definicao>
        <T v="legenda">A Conta e o Plano são os mesmos da web.</T>
      </Secao>
      <Secao titulo="Uso no mês">
        <MedidorUso rotulo="Classificações" {...conta.uso.classificacoes} />
        <MedidorUso rotulo="Simulações" {...conta.uso.simulacoes} />
        <MedidorUso rotulo="Empresas atendidas" {...conta.uso.empresas} />
        <T v="legenda">Renova em {conta.renovaEm}.</T>
      </Secao>
      <Secao titulo="Aparência">
        <Filtros
          rotulo="Aparência"
          valor={aparencia}
          aoMudar={(v) => definirAparencia(v as "sistema" | "claro" | "escuro")}
          opcoes={[
            { valor: "sistema", rotulo: "Sistema" },
            { valor: "claro", rotulo: "Claro" },
            { valor: "escuro", rotulo: "Escuro" },
          ]}
        />
      </Secao>
      <Secao titulo="Notificações">
        <View className="min-h-12 flex-row items-center justify-between gap-3">
          <T v="corpo" className="flex-1">
            Avisar sobre Versões das tabelas, lotes e Auditorias
          </T>
          <Switch
            value={notificacoes}
            onValueChange={definirNotificacoes}
            accessibilityLabel="Avisar sobre Versões das tabelas, lotes e Auditorias"
            trackColor={{ false: c.borda, true: c.acao.fundo }}
            thumbColor={c.papel}
            {...corDoPolegar(c.papel)}
          />
        </View>
      </Secao>
      <Secao titulo="Só do protótipo">
        <View className="min-h-12 flex-row items-center justify-between gap-3">
          <T v="corpo" className="flex-1">
            Simular sem internet
          </T>
          <Switch
            value={offline}
            onValueChange={definirOffline}
            accessibilityLabel="Simular sem internet"
            trackColor={{ false: c.borda, true: c.acao.fundo }}
            thumbColor={c.papel}
            {...corDoPolegar(c.papel)}
          />
        </View>
      </Secao>
      <Botao rotulo="Sair" onPress={() => router.replace("/entrar")} />
    </Tela>
  );
}
