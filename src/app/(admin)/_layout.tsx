import { Stack } from "expo-router";

import { groupedScreenOptions, useColors } from "@/lib/theme";

// shortcut: one screen until M2 replaces this with the four admin tabs.
export default function AdminLayout() {
  const colors = useColors();

  return (
    <Stack screenOptions={groupedScreenOptions(colors)}>
      <Stack.Screen name="today" options={{ title: "Σήμερα" }} />
    </Stack>
  );
}
