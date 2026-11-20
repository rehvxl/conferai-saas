import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { useCores, useMargens, usePlataforma } from "../componentes/tema";
import { Aviso, Botao, CampoTexto, T } from "../componentes/ui";

// M1, Entrar. E-mail e senha, Google e, só no iPhone, Apple (história 94: "o login nativo do iPhone").
// No Android o provedor Apple não existe como login nativo, então o botão não aparece. Não há cadastro
// nem Assinatura aqui: a Conta e o Plano nascem na web (história 99).
const Simbolo = ({ tamanho = 56 }: { tamanho?: number }) => {
  const c = useCores();
  return (
    <Svg
      viewBox="0 0 200 200"
      width={tamanho}
      height={tamanho}
      accessibilityLabel="Conferai"
      role="img"
    >
      <Rect x="14" y="14" width="172" height="172" fill="none" strokeWidth="8" stroke={c.marca} />
      <Rect x="28" y="28" width="144" height="144" fill="none" strokeWidth="4" stroke={c.marca} />
      <Path
        transform="translate(56 -4.5) scale(.95)"
        d="M81.2 81.9 A42 42 0 1 0 81.2 138.1"
        fill="none"
        strokeWidth="16"
        strokeLinecap="butt"
        stroke={c.tinta}
      />
    </Svg>
  );
};

export default function Entrar() {
  const router = useRouter();
  const p = usePlataforma();
  const m = useMargens();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [tentou, setTentou] = useState(false);
  const entrar = () => {
    setTentou(true);
    if (email.trim() && senha) router.replace("/empresas");
  };
  return (
    <ScrollView
      className="flex-1 bg-papel"
      contentContainerClassName="gap-6 px-4 pb-8"
      contentContainerStyle={{ paddingTop: m.top + 24 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-3">
        <Simbolo />
        <T v="titulo" accessibilityRole="header">
          Entrar no Conferai
        </T>
        <T v="legenda">Use a mesma Conta da web. O app serve a quem já tem Plano.</T>
      </View>

      <View className="gap-3">
        {/* Os dois provedores são secundários (contorno, estilo que a HIG de Sign in with Apple permite): o primário da tela é Entrar, um por tela. */}
        {p === "ios" ? (
          <Botao rotulo="Entrar com a Apple" onPress={() => router.replace("/empresas")} />
        ) : null}
        <Botao rotulo="Entrar com o Google" onPress={() => router.replace("/empresas")} />
      </View>

      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-divisor" />
        <T v="legenda">ou com e-mail e senha</T>
        <View className="h-px flex-1 bg-divisor" />
      </View>

      <View className="gap-4">
        <CampoTexto
          rotulo="E-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          erro={tentou && !email.trim() ? "Informe o e-mail da sua Conta." : undefined}
        />
        <CampoTexto
          rotulo="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          erro={tentou && !senha ? "Informe a senha." : undefined}
        />
        <Botao variante="primario" rotulo="Entrar" onPress={entrar} />
        <Botao variante="fantasma" rotulo="Esqueci a senha" onPress={() => undefined} />
      </View>

      <Aviso tom="info" titulo="O app é para quem já tem Conta e Plano">
        Não há cadastro nem compra de Assinatura aqui.
      </Aviso>
      <View style={{ height: m.bottom }} />
    </ScrollView>
  );
}
