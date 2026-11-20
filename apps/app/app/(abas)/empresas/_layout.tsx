import { Stack } from "expo-router";

export default function PilhaDeEmpresas() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}
    />
  );
}
