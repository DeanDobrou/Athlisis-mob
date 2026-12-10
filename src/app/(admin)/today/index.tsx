import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
} from "react-native-reanimated";

import { Badge } from "@/components/badge";
import { Chevron } from "@/components/chevron";
import { ClassSummary, Places } from "@/components/class-summary";
import { FormMessage } from "@/components/form-screen";
import { LoadingView } from "@/components/loading-view";
import { Pill } from "@/components/pill";
import { Divider, LinkRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { AnimatedText, Text } from "@/components/text";
import { useAdminData } from "@/lib/admin";
import { useClock } from "@/lib/clock";
import type { AdminToday, TodayPay, WeekClass } from "@/lib/contract";
import { dayMonth, today, weekdayName } from "@/lib/dates";
import { euros } from "@/lib/memberships";
import { EASE_OUT_FN, SETTLE } from "@/lib/motion";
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
  // With no classes, nobody comes in to pay: the section would only say all have paid.
  const showPays = data.upcoming.length > 0 || data.finished.length > 0 || data.pays.length > 0;
  const card = (c: WeekClass) => (
    <Animated.View key={c.id} layout={SETTLE}>
      <ClassCard
        roster={c}
        phase={classPhase(c, clock)}
        open={isOpen(c.id)}
        onToggle={() => setOpen((was) => ({ ...was, [c.id]: !isOpen(c.id) }))}
      />
    </Animated.View>
  );

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      {/* What is there on arrival just appears; only what comes or goes later moves. */}
      <LayoutAnimationConfig skipEntering>
        <Text style={[typography.subhead, { color: colors.textMuted }]}>
          {weekdayName(now)} {dayMonth(now)}
        </Text>
        <FormMessage error={error} />

        {showPays && (
          <Animated.View layout={SETTLE}>
            <Section title="Πληρώνουν σήμερα">
              {data.pays.length === 0 ? (
                <AnimatedText
                  entering={FadeIn.duration(200)}
                  style={[typography.subhead, styles.empty, { color: colors.textMuted }]}
                >
                  Όσοι έρχονται σήμερα έχουν πληρώσει.
                </AnimatedText>
              ) : (
                data.pays.map((pay, i) => (
                  <Animated.View
                    key={`${pay.membership_id}-${pay.start_time}`}
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(150)}
                    layout={SETTLE}
                  >
                    {i > 0 && <Divider />}
                    <PayRow pay={pay} onCollect={() => router.push(`/membership/${pay.membership_id}`)} />
                  </Animated.View>
                ))
              )}
            </Section>
          </Animated.View>
        )}

        <Animated.View layout={SETTLE} style={styles.block}>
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
        </Animated.View>

        {data.finished.length > 0 && (
          <Animated.View layout={SETTLE} style={styles.block}>
            <SectionTitle>Ολοκληρώθηκαν σήμερα</SectionTitle>
            {data.finished.map(card)}
          </Animated.View>
        )}
      </LayoutAnimationConfig>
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
      <Pill
        label="Είσπραξη"
        tone="warning"
        accessibilityLabel={`Είσπραξη από ${pay.member_name}`}
        onPress={onCollect}
      />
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
        <Chevron open={open} size={16} />
      </Pressable>
      {open && (
        <Animated.View entering={FadeIn.duration(150).easing(EASE_OUT_FN)} exiting={FadeOut.duration(100)}>
          {booked === 0 ? (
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
          )}
          {(phase === "upcoming" || phase === "now") && (
            <>
              <Divider />
              <LinkRow
                label="Προσθήκη μέλους"
                onPress={() => router.push({ pathname: "/add/[session]", params: { session: c.id } })}
              />
            </>
          )}
        </Animated.View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  block: { gap: spacing.sm },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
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
  head: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
  },
  person: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.lg,
  },
});
