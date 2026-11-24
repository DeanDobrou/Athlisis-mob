import { Stack } from "expo-router";

import { groupedScreenOptions, useColors } from "@/lib/theme";

export default function ScheduleLayout() {
  const colors = useColors();

  return (
    <Stack screenOptions={groupedScreenOptions(colors)}>
      <Stack.Screen name="index" options={{ title: "Πρόγραμμα" }} />
      <Stack.Screen name="[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
