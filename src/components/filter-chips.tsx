import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import { Text } from "@/components/text";
import { spacing, typography, useColors } from "@/lib/theme";

/**
 * One choice out of a few filters, as pills in a row that scrolls sideways to
 * the screen's edges. A `count` follows its label, a little lighter.
 */
export function FilterChips<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; count?: number }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => (
        <Chip
          key={option.key}
          label={option.label}
          count={option.count}
          on={option.key === value}
          onPress={() => onChange(option.key)}
        />
      ))}
    </ScrollView>
  );
}

/**
 * One pill, filled when `on`. `before` sits ahead of the label (a class type's
 * colour dot) and a `count` follows it, a little lighter. As a `checkbox` it
 * reads as ticked or not, otherwise as a button that is selected or not.
 */
export function Chip({
  label,
  on,
  onPress,
  before,
  count,
  checkbox = false,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  before?: ReactNode;
  count?: number;
  checkbox?: boolean;
}) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole={checkbox ? "checkbox" : "button"}
      accessibilityState={checkbox ? { checked: on } : { selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: on ? colors.primary : pressed ? colors.accent : colors.surface,
          borderColor: on ? colors.primary : colors.border,
        },
      ]}
    >
      {before}
      <Text style={[typography.subhead, styles.label, { color: on ? colors.onPrimary : colors.text }]}>
        {label}
        {count !== undefined && <Text style={styles.count}> {count}</Text>}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, marginHorizontal: -spacing.lg },
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 20,
  },
  label: { fontWeight: "600" },
  count: { opacity: 0.75 },
});
