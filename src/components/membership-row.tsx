import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Badge } from "@/components/badge";
import { LinkRow } from "@/components/rows";
import { Text } from "@/components/text";
import type { AdminMembership } from "@/lib/contract";
import { longDate, shortDate } from "@/lib/dates";
import { moneyLine, stateBadge } from "@/lib/memberships";
import { typography, useColors } from "@/lib/theme";

/**
 * One membership: plan, period and money, with its state badge; it opens in the
 * Συνδρομή sheet. A list of everyone's gives a `heading` (the member), which
 * moves the plan onto the period line in short dates, and may swap the money
 * `line` and the badge (`end`).
 */
export function MembershipRow({
  m,
  heading,
  line,
  end,
}: {
  m: AdminMembership;
  heading?: string;
  line?: { text: string; warn: boolean };
  end?: ReactNode;
}) {
  const colors = useColors();
  const { text, warn } = line ?? { text: moneyLine(m), warn: false };
  return (
    <LinkRow href={`/membership/${m.id}`}>
      <View style={styles.lines}>
        <Text style={[typography.headline, { color: colors.text }]}>{heading ?? m.plan_name}</Text>
        <Text style={[typography.footnote, { color: colors.textMuted }]}>
          {heading
            ? `${m.plan_name} · ${shortDate(m.starts_on)} – ${m.ends_on ? shortDate(m.ends_on) : "χωρίς λήξη"}`
            : `${longDate(m.starts_on)} – ${m.ends_on ? longDate(m.ends_on) : "χωρίς λήξη"}`}
        </Text>
        <Text
          style={[typography.footnote, warn ? [styles.semibold, { color: colors.warning }] : { color: colors.textMuted }]}
        >
          {text}
        </Text>
      </View>
      {end ?? <Badge {...stateBadge(m)} />}
    </LinkRow>
  );
}

const styles = StyleSheet.create({
  lines: { flex: 1, gap: 2 },
  semibold: { fontWeight: "600" },
});
