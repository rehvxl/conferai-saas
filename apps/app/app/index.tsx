import { Redirect } from "expo-router";

// Sem sessão guardada, o app abre na tela de entrada (M1).
export default function Inicio() {
  return <Redirect href="/entrar" />;
}
