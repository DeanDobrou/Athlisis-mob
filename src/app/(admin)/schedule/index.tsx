import { Stack, useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/button";
import { ClassSummary, Places } from "@/components/class-summary";
import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { TabScroll } from "@/components/tab-scroll";
import { showToast } from "@/components/toast";
import { useAction } from "@/lib/action";
import { useAdminData } from "@/lib/admin";
import { useClock } from "@/lib/clock";
import { api } from "@/lib/api";
import type { AdminWeek, WeekClass } from "@/lib/contract";
import {
  addDays,
  dayMonth,
  firstTrainingDay,
  today,
  weekdayName,
  WEEKDAYS,
  weekStart,
  weekTitle,
} from "@/lib/dates";
import { spacing, typography, useColors } from "@/lib/theme";
import { classPhase, type ClassPhase } from "@/lib/training";

export default function ScheduleScreen() {
  const colors = useColors();
  const router = useRouter();
  const now = today();
  const clock = useClock();
  const [day, setDay] = useState(() => firstTrainingDay(now));
  const [showPast, setShowPast] = useState(false);
  const week = weekStart(day);
  const { data, error, refresh } = useAdminData<AdminWeek>(`/api/admin/week?start=${week}`);
  const { pending, error: copyError, setError: setCopyError, run } = useAction();

  function pick(next: string) {
    setDay(next);
    setShowPast(false);
    setCopyError(null);
  }


  function copy() {
    void run(async () => {
      await api("/api/admin/week/copy", { body: { start: week } });
      showToast("Η εβδομάδα αντιγράφηκε.");
      await refresh();
    });
  }

  // The server copies into any week; a past one would gain classes nobody can attend.
  const canCopy = week >= weekStart(now);
  const classes = data?.classes;
  const byDay = new Map<string, WeekClass[]>();
  for (const c of classes ?? []) byDay.set(c.day, [...(byDay.get(c.day) ?? []), c]);
  const onDay = byDay.get(day) ?? [];
  const past = day === now ? onDay.filter((c) => classPhase(c, clock) === "ended") : [];
  const shown = showPast ? onDay : onDay.filter((c) => !past.includes(c));

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              kind="add"
              onPress={() => router.push({ pathname: "/class-form", params: { day } })}
            />
          ),
        }}
      />
      <View style={styles.weekNav}>
        <Arrow
          label="Προηγούμενη εβδομάδα"
          icon={{ ios: "chevron.left", android: "chevron_left", web: "chevron_left" }}
          onPress={() => pick(addDays(day, -7))}
        />
        <Text style={[typography.headline, styles.weekTitle, { color: colors.text }]}>
          {weekTitle(week)}
        </Text>
        <Arrow
          label="Επόμενη εβδομάδα"
          icon={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }}
          onPress={() => pick(addDays(day, 7))}
        />
      </View>
      <DayStrip week={week} day={day} now={now} byDay={byDay} onPick={pick} />
      <FormMessage error={copyError ?? (data ? error : null)} />

      {!classes ? (
        <LoadingView error={error} onRetry={() => void refresh()} />
      ) : onDay.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.surface }]}>
          <Text style={[typography.headline, { color: colors.text }]}>Δεν υπάρχουν μαθήματα</Text>
          {classes.length === 0 && canCopy && (
            <View style={styles.copy}>
              <Button label="Αντιγραφή προηγούμενης εβδομάδας" onPress={copy} pending={pending} />
            </View>
          )}
        </View>
      ) : (
        <View style={styles.cards}>
          {past.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showPast }}
              onPress={() => setShowPast((shownBefore) => !shownBefore)}
              style={styles.pastToggle}
            >
              <Text style={[typography.subhead, styles.semibold, { color: colors.textMuted }]}>
                Ολοκληρώθηκαν σήμερα ({past.length})
              </Text>
              <SymbolView
                name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
                size={14}
                tintColor={colors.textMuted}
                style={showPast && styles.flipped}
              />
            </Pressable>
          )}
          {shown.map((c) => (
            <ClassCard key={c.id} c={c} phase={classPhase(c, clock)} />
          ))}
        </View>
      )}
    </TabScroll>
  );
}

function Arrow({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: SymbolViewProps["name"];
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, pressed && { backgroundColor: colors.accent }]}
    >
      <SymbolView name={icon} size={20} tintColor={colors.text} />
    </Pressable>
  );
}

/** Monday to Friday of `week`, each with its date and how many classes it has. */
function DayStrip({
  week,
  day,
  now,
  byDay,
  onPick,
}: {
  week: string;
  day: string;
  now: string;
  byDay: Map<string, WeekClass[]>;
  onPick: (day: string) => void;
}) {
  const colors = useColors();

  return (
    <View style={styles.strip}>
      {WEEKDAYS.map((short, i) => {
        const date = addDays(week, i);
        const on = date === day;
        const count = byDay.get(date)?.length ?? 0;
        const ink = on ? colors.onPrimary : colors.text;
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${weekdayName(date)} ${dayMonth(date)}, ${
              count === 0 ? "χωρίς μαθήματα" : `${count} ${count === 1 ? "μάθημα" : "μαθήματα"}`
            }`}
            onPress={() => onPick(date)}
            style={[styles.day, { backgroundColor: on ? colors.primary : colors.surface }]}
          >
            <Text style={[typography.footnote, styles.semibold, { color: ink }]}>{short}</Text>
            <Text
              style={[
                styles.date,
                { color: ink, textDecorationLine: date === now ? "underline" : "none" },
              ]}
            >
              {Number(date.slice(8))}
            </Text>
            <Text style={[styles.meta, { color: on ? ink : colors.textMuted }]}>
              {count === 0 ? "—" : `${count} μαθ.`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A class with its places and who is booked, a debtor's name in amber. */
function ClassCard({ c, phase }: { c: WeekClass; phase: ClassPhase }) {
  const colors = useColors();
  const router = useRouter();
  const cancelled = phase === "cancelled";

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/schedule/[id]", params: { id: c.id } })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? colors.accent : colors.surface },
      ]}
    >
      <View style={styles.cardHead}>
        <ClassSummary c={c} phase={phase} />
        <Places c={c} />
      </View>
      {cancelled || c.people.length === 0 ? (
        <Text style={[typography.footnote, { color: colors.textMuted }]}>
          {cancelled
            ? "Οι κρατήσεις ακυρώθηκαν και οι επισκέψεις επιστράφηκαν."
            : "Καμία κράτηση ακόμα"}
        </Text>
      ) : (
        <View style={styles.names}>
          {c.people.map((person) => (
            <View
              key={person.id}
              accessible
              accessibilityLabel={person.unpaid ? `${person.member_name}, οφείλει` : person.member_name}
              style={[
                styles.name,
                { backgroundColor: person.unpaid ? colors.warningSoft : colors.groupedBackground },
              ]}
            >
              {person.unpaid && <View style={[styles.dot, { backgroundColor: colors.warning }]} />}
              <Text
                style={[
                  typography.footnote,
                  person.unpaid ? styles.semibold : styles.medium,
                  { color: person.unpaid ? colors.warning : colors.text },
                ]}
              >
                {person.member_name}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  weekNav: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  weekTitle: { flex: 1, textAlign: "center" },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  strip: { flexDirection: "row", gap: 6, marginTop: -spacing.sm },
  day: {
    flex: 1,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  date: { fontSize: 20, fontWeight: "700", fontVariant: ["tabular-nums"] },
  meta: { fontSize: 11 },
  semibold: { fontWeight: "600" },
  medium: { fontWeight: "500" },
  // The card centres its text; the button still takes the card's full width.
  copy: { alignSelf: "stretch" },
  empty: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  cards: { gap: spacing.md },
  pastToggle: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: spacing.lg,
  },
  flipped: { transform: [{ rotate: "180deg" }] },
  card: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  names: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: spacing.xs,
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
