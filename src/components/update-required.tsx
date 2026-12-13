import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { Linking, Platform, StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { spacing, typography, useColors } from "@/lib/theme";

const STORE_PAGE = Platform.select({
  ios: "https://apps.apple.com/app/id6828026459",
  default: "https://play.google.com/store/apps/details?id=gr.athlisis.app",
});

export function UpdateRequired() {
  const colors = useColors();

  return (
    <View style={[styles.screen, { backgroundColor: colors.groupedBackground }]}>
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <SymbolView
          name={{ ios: "arrow.down.app", android: "system_update", web: "system_update" }}
          size={28}
          tintColor={colors.primary}
        />
      </View>
      <Text style={[typography.title, styles.center, { color: colors.text }]}>
        Νέα έκδοση διαθέσιμη
      </Text>
      <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>
        Ενημέρωσε την εφαρμογή για να συνεχίσεις.
      </Text>
      <View style={styles.action}>
        <Button label="Ενημέρωση" onPress={() => void Linking.openURL(STORE_PAGE).catch(() => {})} />
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  center: { textAlign: "center" },
  action: { alignSelf: "stretch", marginTop: spacing.md },
});
