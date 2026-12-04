import { Stack } from "expo-router";

import { groupedScreenOptions, modalOptions, sheetOptions, useColors } from "@/lib/theme";

export default function MembersLayout() {
  const colors = useColors();

  return (
    <Stack screenOptions={groupedScreenOptions(colors)}>
      <Stack.Screen name="index" options={{ title: "Μέλη" }} />
      <Stack.Screen name="[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="history/[id]" options={{ title: "Συνδρομές", headerLargeTitleEnabled: false }} />
      <Stack.Screen
        name="profile"
        options={{ title: "Το προφίλ μου", headerLargeTitleEnabled: false }}
      />
      <Stack.Screen name="details" options={{ title: "Στοιχεία", ...modalOptions }} />
      <Stack.Screen name="email" options={{ title: "Αλλαγή email", ...modalOptions }} />
      <Stack.Screen name="password" options={{ title: "Αλλαγή κωδικού", ...modalOptions }} />
      <Stack.Screen name="sign-out" options={sheetOptions(colors)} />
    </Stack>
  );
}
