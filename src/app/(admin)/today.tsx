import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { signOut } from "@/lib/session";
import { spacing } from "@/lib/theme";

// shortcut: a way out until M2 puts sign-out in Το προφίλ μου.
export default function TodayScreen() {
  return (
    <SafeAreaView edges={["bottom"]} style={styles.root}>
      <Button label="Αποσύνδεση" tone="dangerOutline" onPress={() => void signOut()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", padding: spacing.lg },
});
