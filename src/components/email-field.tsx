import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { radius, spacing, typography, useColors } from "@/lib/theme";

/** The account's email in a form, shaped like a field, opening the screen that changes it. */
export function EmailField({ email, href }: { email: string; href: Href }) {
  const colors = useColors();
  const router = useRouter();

  return (
    <View style={styles.field}>
      <Text style={[typography.subhead, { color: colors.textMuted }]}>Email</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Email ${email}, αλλαγή`}
        onPress={() => router.push(href)}
        style={({ pressed }) => [
          styles.email,
          {
            backgroundColor: pressed ? colors.accent : colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text numberOfLines={1} style={[typography.body, styles.grow, { color: colors.text }]}>
          {email}
        </Text>
        <Text style={[typography.subhead, styles.change, { color: colors.primary }]}>Αλλαγή</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  email: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: 50,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    paddingHorizontal: spacing.lg,
  },
  grow: { flex: 1 },
  change: { fontWeight: "600" },
});
