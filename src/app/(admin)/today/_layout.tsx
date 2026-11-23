import { Stack } from "expo-router";

import { groupedScreenOptions, useColors } from "@/lib/theme";

export default function TodayLayout() {
  const colors = useColors();

  return (
    <Stack screenOptions={groupedScreenOptions(colors)}>
      <Stack.Screen name="index" options={{ title: "Σήμερα" }} />
    </Stack>
  );
}
