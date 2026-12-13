import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { radius, spacing, typography, useColors } from "@/lib/theme";

/** A form field: its label, then its control, then the server's `error` for it. */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: ReactNode;
}) {
  const colors = useColors();

  return (
    <View style={styles.field}>
      <Text style={[typography.subhead, { color: colors.textMuted }]}>{label}</Text>
      {children}
      {error && (
        <Text
          selectable
          accessibilityRole="alert"
          style={[typography.footnote, styles.error, { color: colors.destructive }]}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

/**
 * The bordered box a field's control is drawn as, given to the control itself
 * so a pressable one highlights all of it. Red with an error, primary while focused.
 */
export function useFieldBox({ error, focused = false }: { error?: string | null; focused?: boolean }) {
  const colors = useColors();
  return [
    styles.box,
    {
      backgroundColor: colors.surface,
      borderColor: error ? colors.destructive : focused ? colors.primary : colors.border,
    },
  ];
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: 50,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    paddingHorizontal: spacing.lg,
  },
  error: { fontWeight: "600" },
});
