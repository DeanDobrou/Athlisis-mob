import { Pressable, StyleSheet, Text } from "react-native";

import { typography, useColors } from "@/lib/theme";

/** A small rounded button at a row's end; with no `onPress` it only says why not. */
export function Pill({
  label,
  tone = "muted",
  expanded,
  onPress,
}: {
  label: string;
  tone?: "primary" | "warning" | "outline" | "warningOutline" | "muted";
  expanded?: boolean;
  onPress?: () => void;
}) {
  const colors = useColors();
  const look = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    warning: { bg: colors.warning, fg: colors.onPrimary, border: colors.warning },
    outline: { bg: colors.surface, fg: colors.text, border: colors.text },
    warningOutline: { bg: colors.surface, fg: colors.warning, border: colors.warning },
    muted: { bg: colors.groupedBackground, fg: colors.textMuted, border: colors.groupedBackground },
  }[tone];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress, expanded }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: look.bg, borderColor: look.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={[typography.subhead, styles.label, { color: look.fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 20,
  },
  label: { fontWeight: "600" },
});
