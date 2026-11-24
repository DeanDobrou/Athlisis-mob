import { StyleSheet, Text, View } from "react-native";

import { Badge } from "@/components/badge";
import { TypeNames } from "@/components/type-names";
import type { WeekClass } from "@/lib/contract";
import { spacing, typography, useColors } from "@/lib/theme";
import type { ClassPhase } from "@/lib/training";

/** A class's hours, with a Τώρα or Ακυρώθηκε badge by its `phase`, greyed once over or cancelled; its types underneath. */
export function ClassSummary({ c, phase }: { c: WeekClass; phase: ClassPhase }) {
  const colors = useColors();
  const faded = phase === "ended" || phase === "cancelled";

  return (
    <View style={styles.summary}>
      <View style={styles.time}>
        <Text
          style={[
            typography.headline,
            styles.bold,
            styles.tabular,
            { color: faded ? colors.textMuted : colors.text },
          ]}
        >
          {c.start_time} – {c.end_time}
        </Text>
        <PhaseBadge phase={phase} />
      </View>
      <TypeNames types={c.types} style={[typography.footnote, { color: colors.textMuted }]} />
    </View>
  );
}

/** Τώρα for a class running, Ακυρώθηκε for a cancelled one, nothing otherwise. */
export function PhaseBadge({ phase }: { phase: ClassPhase }) {
  if (phase === "now") return <Badge label="Τώρα" tone="primary" />;
  if (phase === "cancelled") return <Badge label="Ακυρώθηκε" tone="muted" />;
  return null;
}

/** How many places a class has taken, in amber with Γεμάτο once there are none left; nothing for a cancelled one. */
export function Places({ c }: { c: WeekClass }) {
  const colors = useColors();
  if (c.status === "cancelled") return null;
  const booked = c.people.length;
  const full = booked >= c.capacity;

  return (
    <View
      accessible
      accessibilityLabel={`${booked} από ${c.capacity} θέσεις${full ? ", γεμάτο" : ""}`}
      style={[styles.places, { backgroundColor: full ? colors.warningSoft : colors.groupedBackground }]}
    >
      <Text
        style={[
          typography.subhead,
          styles.semibold,
          styles.tabular,
          { color: full ? colors.warning : colors.text },
        ]}
      >
        {full ? "Γεμάτο " : ""}
        {booked}/{c.capacity}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flex: 1, gap: 4 },
  time: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  bold: { fontWeight: "700" },
  semibold: { fontWeight: "600" },
  tabular: { fontVariant: ["tabular-nums"] },
  places: { paddingHorizontal: 10, paddingVertical: spacing.xs, borderRadius: 12 },
});
