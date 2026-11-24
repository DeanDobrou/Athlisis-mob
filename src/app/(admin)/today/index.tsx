import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "@/components/badge";
import { ClassSummary, Places } from "@/components/class-summary";
import { FormMessage } from "@/components/form-screen";
import { LoadingView } from "@/components/loading-view";
import { Divider, LinkRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { useAdminData } from "@/lib/admin";
import { useClock } from "@/lib/clock";
import type { AdminToday, TodayPay, WeekClass } from "@/lib/contract";
import { dayMonth, today, weekdayName } from "@/lib/dates";
import { euros } from "@/lib/memberships";
import { classPhase, type ClassPhase } from "@/lib/training";
import { spacing, typography, useColors } from "@/lib/theme";

export default function TodayScreen() {
  const colors = useColors();
  const router = useRouter();
  const { data, error, refresh } = useAdminData<AdminToday>("/api/admin/today");
  // Left open at the door: a class turns Τώρα and a late booker shows up without a pull.
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => void refresh(), 60_000);
      return () => clearInterval(timer);
    }, [refresh]),
  );
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const clock = useClock();
  if (!data) return <LoadingView error={error} onRetry={() => void refresh()} />;

  const now = today();
  const next = data.upcoming.find((c) => c.status !== "cancelled")?.id;
  const isOpen = (id: string) => open[id] ?? id === next;
  const card = (c: WeekClass) => (
    <ClassCard
      key={c.id}
      roster={c}
      phase={classPhase(c, clock)}
      open={isOpen(c.id)}
      onToggle={() => setOpen((was) => ({ ...was, [c.id]: !isOpen(c.id) }))}
    />
  );

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      <Text style={[typography.subhead, { color: colors.textMuted }]}>
        {weekdayName(now)} {dayMonth(now)}
      </Text>
      <FormMessage error={error} />

      <View style={styles.block}>
        <Section title="Πληρώνουν σήμερα">
          {data.pays.length === 0 ? (
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              Όσοι έρχονται σήμερα έχουν πληρώσει.
            </Text>
          ) : (
            data.pays.map((pay, i) => (
              <View key={`${pay.membership_id}-${pay.start_time}`}>
                {i > 0 && <Divider />}
                <PayRow pay={pay} onCollect={() => router.push(`/membership/${pay.membership_id}`)} />
              </View>
            ))
          )}
        </Section>
        <Text style={[typography.footnote, styles.footnote, { color: colors.textMuted }]}>
          Έρχονται σήμερα χωρίς πληρωμένη συνδρομή. Η κράτησή τους την άνοιξε ήδη· εδώ την
          εξοφλείς.
        </Text>
      </View>

      <View style={styles.block}>
        <SectionTitle>Μαθήματα σήμερα</SectionTitle>
        {data.upcoming.length === 0 ? (
          <Section>
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              {data.finished.length === 0
                ? "Δεν υπάρχουν μαθήματα σήμερα."
                : "Τα σημερινά μαθήματα τελείωσαν."}
            </Text>
          </Section>
        ) : (
          data.upcoming.map(card)
        )}
      </View>

      {data.finished.length > 0 && (
        <View style={styles.block}>
          <SectionTitle>Ολοκληρώθηκαν σήμερα</SectionTitle>
          {data.finished.map(card)}
        </View>
      )}
    </TabScroll>
  );
}

function PayRow({ pay, onCollect }: { pay: TodayPay; onCollect: () => void }) {
  const colors = useColors();

  return (
    <View style={styles.pay}>
      <View style={styles.grow}>
        <Text style={[typography.headline, { color: colors.text }]}>{pay.member_name}</Text>
        <Text style={[typography.footnote, styles.semibold, { color: colors.warning }]}>
          {pay.start_time} · Οφείλει {euros(pay.amount_cents)} · {pay.plan_name}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Είσπραξη από ${pay.member_name}`}
        onPress={onCollect}
        style={({ pressed }) => [
          styles.collect,
          { backgroundColor: colors.warning, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <Text style={[typography.subhead, styles.bold, { color: colors.onPrimary }]}>Είσπραξη</Text>
      </Pressable>
    </View>
  );
}

/** A class: its time, types and places, opening to who is booked on it. */
function ClassCard({
  roster: c,
  phase,
  open,
  onToggle,
}: {
  roster: WeekClass;
  phase: ClassPhase;
  open: boolean;
  onToggle: () => void;
}) {
  const colors = useColors();
  const router = useRouter();
  const booked = c.people.length;

  return (
    <Section>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.head, pressed && { backgroundColor: colors.accent }]}
      >
        <ClassSummary c={c} phase={phase} />
        <Places c={c} />
        <SymbolView
          name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
          size={16}
          tintColor={colors.textMuted}
          style={open && styles.flipped}
        />
      </Pressable>
      {open &&
        (booked === 0 ? (
          <>
            <Divider />
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              Καμία κράτηση.
            </Text>
          </>
        ) : (
          c.people.map((person) => (
            <View key={person.id}>
              <Divider />
              <View style={styles.person}>
                <Text style={[typography.body, styles.grow, { color: colors.text }]}>
                  {person.member_name}
                </Text>
                {person.unpaid && <Badge label="οφείλει" tone="warningSoft" />}
              </View>
            </View>
          ))
        ))}
      {open && (phase === "upcoming" || phase === "now") && (
        <>
          <Divider />
          <LinkRow
            label="Προσθήκη μέλους"
            onPress={() => router.push({ pathname: "/add/[session]", params: { session: c.id } })}
          />
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  block: { gap: spacing.sm },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  footnote: { paddingHorizontal: spacing.lg, lineHeight: 18 },
  pay: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
  },
  grow: { flex: 1, gap: 2 },
  semibold: { fontWeight: "600" },
  bold: { fontWeight: "700" },
  collect: { height: 44, justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: 22 },
  head: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
  },
  flipped: { transform: [{ rotate: "180deg" }] },
  person: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.lg,
  },
});
