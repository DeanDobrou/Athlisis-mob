import * as Linking from "expo-linking";
import { useRouter, type Href } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { sitePage } from "@/lib/api";
import { spacing, typography, useColors } from "@/lib/theme";

/** A row that opens a screen: its label, or `children` laid out in a row, then a chevron on iOS. */
export function LinkRow({
  label,
  href,
  destructive = false,
  accessibilityHint,
  children,
}: {
  label?: string;
  href: Href;
  destructive?: boolean;
  accessibilityHint?: string;
  children?: ReactNode;
}) {
  const colors = useColors();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
    >
      {children ?? (
        <Text
          style={[
            typography.body,
            styles.grow,
            { color: destructive ? colors.destructive : colors.text },
          ]}
        >
          {label}
        </Text>
      )}
      {!destructive && process.env.EXPO_OS === "ios" && (
        <SymbolView name="chevron.right" size={14} tintColor={colors.textMuted} />
      )}
    </Pressable>
  );
}

/** A row that turns something on or off. */
export function SwitchRow({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const colors = useColors();

  return (
    <View style={[styles.row, styles.switchRow]}>
      <Text style={[typography.body, styles.grow, { color: colors.text }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.chip, true: colors.switchOn }}
        ios_backgroundColor={colors.chip}
        thumbColor={process.env.EXPO_OS === "android" ? "#FFFFFF" : undefined}
      />
    </View>
  );
}

export function WebRow({ label, path }: { label: string; path: string }) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(sitePage(path))}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
    >
      <Text style={[typography.body, styles.grow, { color: colors.text }]}>{label}</Text>
      <SymbolView
        name={{ ios: "arrow.up.right", android: "open_in_new", web: "open_in_new" }}
        size={14}
        tintColor={colors.textMuted}
      />
    </Pressable>
  );
}

export function Divider() {
  const colors = useColors();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  switchRow: { minHeight: 52, paddingVertical: spacing.sm, paddingRight: spacing.md },
  grow: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
});
