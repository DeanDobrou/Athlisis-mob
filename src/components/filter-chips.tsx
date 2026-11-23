import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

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
  const colors = useColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const on = option.key === value;
        const ink = on ? colors.onPrimary : colors.text;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.key)}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: on ? colors.primary : pressed ? colors.accent : colors.surface,
                borderColor: on ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[typography.subhead, styles.label, { color: ink }]}>
              {option.label}
              {option.count !== undefined && (
                <Text style={styles.count}> {option.count}</Text>
              )}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, marginHorizontal: -spacing.lg },
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 20,
  },
  label: { fontWeight: "600" },
  count: { opacity: 0.75 },
});
