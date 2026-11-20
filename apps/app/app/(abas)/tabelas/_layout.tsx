import { Stack } from "expo-router";

export default function PilhaDeTabelas() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}
    />
  );
}
