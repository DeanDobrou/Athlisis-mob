import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import type { Membership, PastMembership } from "@/lib/contract";
import { longDate, today } from "@/lib/dates";
import { euros, groupMemberships, PAYMENT_METHODS, standing } from "@/lib/memberships";
import { usePages } from "@/lib/pages";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

type Line = { text: string; tone?: "muted" | "warning" | "danger" };

/** Every membership: running, upcoming, still owed, and the paid history page by page. */
export default function MembershipsScreen() {
  const colors = useColors();
  const { memberships } = useSchedule();
  const history = usePages<PastMembership>("/api/user-profile/memberships");
  const now = today();

  // The first page, on opening; pulling down loads it again.
  const loadHistory = history.refresh;
  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const groups = memberships && groupMemberships(memberships, now);
  const owed = (m: Membership): Line[] =>
    m.owed_cents === null ? [] : [{ text: `Οφείλεις ${euros(m.owed_cents)}`, tone: "danger" }];

  return (
    <TabScroll
      onRefresh={() => Promise.all([refreshSchedule(), history.refresh()])}
      contentContainerStyle={styles.content}
    >
      {groups && (
        <Section title="Τρέχουσα">
          {groups.current.length === 0 ? (
            <Row title="Καμία ενεργή συνδρομή" lines={[]} />
          ) : (
            groups.current.map((m) => {
              const state = standing(m, now);
              return (
                <Row
                  key={m.id}
                  title={m.plan_name}
                  lines={[{ text: state.text, tone: state.ending ? "warning" : "muted" }, ...owed(m)]}
                />
              );
            })
          )}
        </Section>
      )}

      {groups && groups.upcoming.length > 0 && (
        <Section title="Επόμενες">
          {groups.upcoming.map((m) => (
            <Row
              key={m.id}
              title={m.plan_name}
              lines={[
                {
                  text:
                    `Ξεκινά ${longDate(m.starts_on)}` +
                    (m.ends_on ? ` · έως ${longDate(m.ends_on)}` : ""),
                },
                ...owed(m),
              ]}
            />
          ))}
        </Section>
      )}

      {groups && groups.unpaidPast.length > 0 && (
        <Section title="Ανεξόφλητες">
          {groups.unpaidPast.map((m) => (
            <Row
              key={m.id}
              title={m.plan_name}
              lines={[
                { text: m.ends_on ? `Έληξε ${longDate(m.ends_on)}` : "Ολοκληρώθηκε" },
                ...owed(m),
              ]}
            />
          ))}
        </Section>
      )}

      <Section title="Ιστορικό">
        {(history.rows ?? []).map((m) => (
          <Row
            key={m.id}
            title={m.plan_name}
            lines={[
              {
                text: m.ends_on
                  ? `${longDate(m.starts_on)} – ${longDate(m.ends_on)}`
                  : `Από ${longDate(m.starts_on)}`,
              },
              {
                text:
                  m.amount_cents === 0
                    ? "Δωρεάν"
                    :
                    `Πληρώθηκε ${longDate(m.paid_on)} · ${euros(m.amount_cents)} · ${m.method === "other" ? "Άλλος τρόπος" : PAYMENT_METHODS[m.method]
                    }`,
              },
            ]}
          />
        ))}
        {history.loading || (!history.rows && !history.error) ? (
          <View style={styles.row}>
            <ActivityIndicator />
          </View>
        ) : history.error ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void history.retry()}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
          >
            <Text selectable style={[typography.subhead, { color: colors.destructive }]}>
              {history.error}
            </Text>
            <Text style={[typography.body, { color: colors.text }]}>Δοκίμασε ξανά</Text>
          </Pressable>
        ) : history.next ? (
          <Pressable
            accessibilityRole="button"
            onPress={history.loadMore}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
          >
            <Text style={[typography.body, { color: colors.text }]}>Περισσότερα</Text>
          </Pressable>
        ) : (
          history.rows?.length === 0 && <Row title="Δεν υπάρχει ιστορικό ακόμη." lines={[]} muted />
        )}
      </Section>
    </TabScroll>
  );
}

function Row({ title, lines, muted }: { title: string; lines: Line[]; muted?: boolean }) {
  const colors = useColors();
  const tones = { muted: colors.textMuted, warning: colors.warning, danger: colors.destructive };
  return (
    <View style={[styles.row, styles.divided, { borderColor: colors.border }]}>
      <Text style={[muted ? typography.body : typography.headline, { color: muted ? colors.textMuted : colors.text }]}>
        {title}
      </Text>
      {lines.map((line) => (
        <Text
          key={line.text}
          style={[
            typography.subhead,
            line.tone && line.tone !== "muted" && styles.bold,
            { color: tones[line.tone ?? "muted"] },
          ]}
        >
          {line.text}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 2 },
  // A hairline above each row; the group's clipping hides the first one.
  divided: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: -StyleSheet.hairlineWidth },
  bold: { fontWeight: "600" },
});
