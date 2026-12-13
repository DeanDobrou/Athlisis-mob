import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { radius, spacing, typography, useColors } from "@/lib/theme";

/** Rows grouped on one card, under an optional small heading. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  const colors = useColors();
  const group = <View style={[styles.group, { backgroundColor: colors.surface }]}>{children}</View>;
  if (!title) return group;

  return (
    <View style={styles.section}>
      <SectionTitle>{title}</SectionTitle>
      {group}
    </View>
  );
}

/** A Section's small heading, for a run of cards under one title. */
export function SectionTitle({ children }: { children: string }) {
  const colors = useColors();
  return (
    <Text accessibilityRole="header" style={[typography.footnote, styles.header, { color: colors.textMuted }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: { paddingHorizontal: spacing.lg },
  group: { borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
});
