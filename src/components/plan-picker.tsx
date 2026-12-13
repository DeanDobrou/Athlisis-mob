import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Divider } from "@/components/rows";
import { Text } from "@/components/text";
import type { Plan } from "@/lib/contract";
import { BILLING_INTERVALS, priceText } from "@/lib/memberships";
import { spacing, typography, useColors } from "@/lib/theme";

/** The Πακέτο row, opening the plans to pick from with their prices. */
export function PlanPicker({
  plans,
  chosen,
  name,
  onPick,
}: {
  plans: Plan[];
  chosen: string;
  name: string;
  onPick: (id: string) => void;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Πακέτο, ${name}`}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
      >
        <Text style={[typography.body, { color: colors.text }]}>Πακέτο</Text>
        <Text style={[typography.body, styles.value, styles.semibold, { color: colors.text }]}>
          {name}
        </Text>
        <SymbolView
          name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
          size={14}
          tintColor={colors.textMuted}
          style={open && styles.flipped}
        />
      </Pressable>
      {open &&
        plans.map((p) => (
          <View key={p.id}>
            <Divider />
            <PlanOption
              plan={p}
              on={p.id === chosen}
              onPick={() => {
                onPick(p.id);
                setOpen(false);
              }}
            />
          </View>
        ))}
    </>
  );
}

function PlanOption({ plan, on, onPick }: { plan: Plan; on: boolean; onPick: () => void }) {
  const colors = useColors();
  const visits = plan.visits === null ? "απεριόριστες" : `${plan.visits} επισκέψεις`;
  const detail = `${BILLING_INTERVALS[plan.billing_interval]} · ${visits}${
    plan.billing_interval === "one_time" ? ", χωρίς λήξη" : ""
  }`;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPick}
      style={({ pressed }) => [
        styles.row,
        styles.option,
        { backgroundColor: pressed ? colors.accent : colors.groupedBackground },
      ]}
    >
      <View style={[styles.radio, { borderColor: on ? colors.primary : colors.textMuted }]}>
        {on && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
      </View>
      <View style={styles.grow}>
        <Text style={[typography.body, on && styles.semibold, { color: colors.text }]}>
          {plan.name}
        </Text>
        <Text style={[typography.footnote, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      <Text style={[typography.subhead, styles.semibold, { color: colors.text }]}>
        {priceText(plan.price_cents)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // rows.tsx's row, for the Πακέτο row and the plans it opens.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  value: { flex: 1, textAlign: "right" },
  semibold: { fontWeight: "600" },
  flipped: { transform: [{ rotate: "180deg" }] },
  option: { paddingLeft: spacing.xl },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  grow: { flex: 1, gap: 2 },
});
