import { StyleSheet, Text, View } from "react-native";

import { Badge } from "@/components/badge";
import { LinkRow } from "@/components/rows";
import type { AdminMembership } from "@/lib/contract";
import { longDate } from "@/lib/dates";
import { moneyLine, stateBadge } from "@/lib/memberships";
import { typography, useColors } from "@/lib/theme";

/** One membership: plan, period and money, with its state badge; it opens in the Συνδρομή sheet. */
export function MembershipRow({ m }: { m: AdminMembership }) {
  const colors = useColors();
  return (
    <LinkRow href={`/membership/${m.id}`}>
      <View style={styles.lines}>
        <Text style={[typography.headline, { color: colors.text }]}>{m.plan_name}</Text>
        <Text style={[typography.footnote, { color: colors.textMuted }]}>
          {longDate(m.starts_on)} – {m.ends_on ? longDate(m.ends_on) : "χωρίς λήξη"}
        </Text>
        <Text style={[typography.footnote, { color: colors.textMuted }]}>{moneyLine(m)}</Text>
      </View>
      <Badge {...stateBadge(m)} />
    </LinkRow>
  );
}

const styles = StyleSheet.create({
  lines: { flex: 1, gap: 2 },
});
