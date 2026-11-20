import { Stack } from "expo-router";

export default function PilhaDeAvisos() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}
    />
  );
}
