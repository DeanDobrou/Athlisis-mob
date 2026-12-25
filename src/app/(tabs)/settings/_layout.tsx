import { Stack } from "expo-router";

import { groupedScreenOptions, headerUnderSheet, modalOptions, sheetOptions, useColors } from "@/lib/theme";

export default function SettingsLayout() {
  const colors = useColors();

  return (
    <Stack screenOptions={groupedScreenOptions(colors)}>
      <Stack.Screen name="index" options={{ title: "Λογαριασμός", ...headerUnderSheet }} />
      <Stack.Screen name="profile" options={{ title: "Προφίλ", ...modalOptions }} />
      <Stack.Screen name="password" options={{ title: "Αλλαγή κωδικού", ...modalOptions }} />
      <Stack.Screen name="email" options={{ title: "Αλλαγή email", ...modalOptions }} />
      <Stack.Screen
        name="memberships"
        options={{ title: "Συνδρομή", headerLargeTitleEnabled: false }}
      />
      <Stack.Screen name="sign-out" options={sheetOptions(colors)} />
    </Stack>
  );
}
