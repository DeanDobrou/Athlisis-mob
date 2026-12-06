import { Stack, useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  LayoutAnimationConfig,
  useReducedMotion,
} from "react-native-reanimated";

import { Button } from "@/components/button";
import { Chevron } from "@/components/chevron";
import { ClassSummary, Places } from "@/components/class-summary";
import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { TabScroll } from "@/components/tab-scroll";
import { AnimatedText, Text, useFontScale } from "@/components/text";
import { showToast } from "@/components/toast";
import { useAction } from "@/lib/action";
import { prefetch, seed, useAdminData } from "@/lib/admin";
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
import { EASE_OUT, EASE_OUT_FN, SETTLE } from "@/lib/motion";
import { spacing, typography, useColors } from "@/lib/theme";
import { classPhase, type ClassPhase } from "@/lib/training";

const DAY_GAP = 6;
/** A day's tile at the phone's usual font size; taller as its text grows. */
const TILE_HEIGHT = 64;
const weekPath = (week: string) => `/api/admin/week?start=${week}` as const;

/** The training day `by` days on from `day`, skipping the weekend. */
function stepDay(day: string, by: 1 | -1): string {
  const next = addDays(day, by);
  const weekday = WEEKDAYS.findIndex((_, i) => addDays(weekStart(next), i) === next);
  return weekday === -1 ? addDays(next, by * 2) : next;
}

export default function ScheduleScreen() {
  const colors = useColors();
  const router = useRouter();
  const now = today();
  const clock = useClock();
  const [day, setDay] = useState(() => firstTrainingDay(now));
  // Which way the last move went, so the new day slides in from that side.
  const [forward, setForward] = useState(true);
  const [showPast, setShowPast] = useState(false);
  const week = weekStart(day);
  const { data, error, refresh } = useAdminData<AdminWeek>(weekPath(week));
  const { pending, error: copyError, setError: setCopyError, run } = useAction();

  // Once a week is in, the weeks either side come too, so the arrows answer at once.
  useEffect(() => {
    if (!data) return;
    prefetch(weekPath(addDays(week, -7)));
    prefetch(weekPath(addDays(week, 7)));
  }, [data, week]);

  function pick(next: string) {
    if (next === day) return;
    setForward(next > day);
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

  // A sideways swipe over the classes moves a day; up and down still scroll.
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .failOffsetY([-15, 15])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 50 || Math.abs(e.velocityX) > 500) {
        pick(stepDay(day, e.translationX < 0 ? 1 : -1));
      }
    });

  // The server copies into any week; a past one would gain classes nobody can attend.
  const canCopy = week >= weekStart(now);
  const classes = data?.classes;
  const byDay = new Map<string, WeekClass[]>();
  for (const c of classes ?? []) byDay.set(c.day, [...(byDay.get(c.day) ?? []), c]);
  const onDay = byDay.get(day) ?? [];
  const past = day === now ? onDay.filter((c) => classPhase(c, clock) === "ended") : [];
  const shown = onDay.filter((c) => !past.includes(c));
  const slide = (forward ? FadeInRight : FadeInLeft).duration(200).easing(EASE_OUT_FN);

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
      <LayoutAnimationConfig skipEntering>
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
        <Animated.View key={week} entering={slide} style={styles.stripPlace}>
          <DayStrip week={week} day={day} now={now} byDay={classes && byDay} onPick={pick} />
        </Animated.View>
        <FormMessage error={copyError ?? (data ? error : null)} />

        {/* The gesture holds on to a view that stays; the day's cards inside it change. */}
        <GestureDetector gesture={swipe}>
          <View>
            <Animated.View key={day} entering={slide} style={styles.cards}>
              {!classes ? (
                error ? (
                  <LoadingView error={error} onRetry={() => void refresh()} />
                ) : (
                  <Placeholders />
                )
              ) : onDay.length === 0 ? (
                <View style={[styles.empty, { backgroundColor: colors.surface }]}>
                  <Text style={[typography.headline, { color: colors.text }]}>Δεν υπάρχουν μαθήματα</Text>
                  {classes.length === 0 && canCopy && (
                    <View style={styles.stretch}>
                      <Button label="Αντιγραφή προηγούμενης εβδομάδας" onPress={copy} pending={pending} />
                    </View>
                  )}
                  {day >= now && (
                    <View style={styles.stretch}>
                      <Button
                        label="Νέο μάθημα"
                        tone={classes.length === 0 && canCopy ? "plain" : "primary"}
                        onPress={() => router.push({ pathname: "/class-form", params: { day } })}
                      />
                    </View>
                  )}
                </View>
              ) : (
                <>
                  {past.length > 0 && (
                    <PastToggle count={past.length} open={showPast} onToggle={() => setShowPast((was) => !was)} />
                  )}
                  {showPast &&
                    past.map((c) => (
                      <Animated.View key={c.id} entering={FadeIn.duration(150)} exiting={FadeOut.duration(100)}>
                        <ClassCard c={c} phase={classPhase(c, clock)} />
                      </Animated.View>
                    ))}
                  {shown.map((c) => (
                    <Animated.View key={c.id} layout={SETTLE}>
                      <ClassCard c={c} phase={classPhase(c, clock)} />
                    </Animated.View>
                  ))}
                </>
              )}
            </Animated.View>
          </View>
        </GestureDetector>
      </LayoutAnimationConfig>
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

/**
 * Monday to Friday of `week`, each with its date and how many classes it has,
 * the selected one under a thumb that slides to it. Until the week has come,
 * `byDay` is undefined and the counts stay blank: "—" would say no classes.
 */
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
  byDay: Map<string, WeekClass[]> | undefined;
  onPick: (day: string) => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const tileHeight = TILE_HEIGHT * useFontScale();
  const [width, setWidth] = useState(0);
  const cell = (width - DAY_GAP * 4) / 5;
  const selected = WEEKDAYS.findIndex((_, i) => addDays(week, i) === day);
  const transition = {
    transitionProperty: "color",
    transitionDuration: 200,
    transitionTimingFunction: EASE_OUT,
  } as const;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* The tiles sit under the thumb, and the labels over it. */}
      <View style={[StyleSheet.absoluteFill, styles.strip, styles.passThrough]}>
        {WEEKDAYS.map((short) => (
          <View key={short} style={[styles.tile, { backgroundColor: colors.surface }]} />
        ))}
      </View>
      {width > 0 && selected !== -1 && (
        <Animated.View
          style={[
            styles.thumb,
            styles.passThrough,
            {
              width: cell,
              backgroundColor: colors.primary,
              transform: [{ translateX: selected * (cell + DAY_GAP) }],
              transitionProperty: "transform",
              transitionDuration: reduceMotion ? 0 : 200,
              transitionTimingFunction: EASE_OUT,
            },
          ]}
        />
      )}
      <View style={styles.strip}>
        {WEEKDAYS.map((short, i) => {
          const date = addDays(week, i);
          const on = date === day;
          const count = byDay?.get(date)?.length ?? 0;
          const ink = on ? colors.onPrimary : colors.text;
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${weekdayName(date)} ${dayMonth(date)}${date === now ? ", σήμερα" : ""}${
                !byDay ? "" : count === 0 ? ", χωρίς μαθήματα" : `, ${count} ${count === 1 ? "μάθημα" : "μαθήματα"}`
              }`}
              onPress={() => onPick(date)}
              style={({ pressed }) => [
                styles.tile,
                { minHeight: tileHeight },
                pressed && (on ? styles.pressedOn : { backgroundColor: colors.accent }),
              ]}
            >
              {date === now && <View style={[styles.today, { backgroundColor: ink }]} />}
              <AnimatedText style={[typography.footnote, styles.semibold, { color: ink }, transition]}>
                {short}
              </AnimatedText>
              <AnimatedText style={[styles.date, { color: ink }, transition]}>
                {Number(date.slice(8))}
              </AnimatedText>
              <AnimatedText style={[styles.meta, { color: on ? ink : colors.textMuted }, transition]}>
                {!byDay ? " " : count === 0 ? "—" : `${count} μαθ.`}
              </AnimatedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The cards' outline while the week is on its way, so nothing jumps when it comes. */
function Placeholders() {
  const colors = useColors();
  return (
    <>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={[styles.bar, { width: "40%", height: 16, backgroundColor: colors.chip }]} />
          <View style={[styles.bar, { width: "28%", height: 12, backgroundColor: colors.chip }]} />
          <View style={[styles.bar, { width: "75%", height: 24, backgroundColor: colors.chip }]} />
        </View>
      ))}
    </>
  );
}

function PastToggle({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      style={styles.pastToggle}
    >
      <Text style={[typography.subhead, styles.semibold, { color: colors.textMuted }]}>
        Ολοκληρώθηκαν σήμερα ({count})
      </Text>
      <Chevron open={open} size={14} />
    </Pressable>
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
      onPress={() => {
        // The class screen draws from this card at once; its own fetch adds the note. A key
        // of its own, not the class's address, so the class form never opens from it.
        seed(`class:${c.id}`, { ...c, notes: null });
        router.push({ pathname: "/schedule/[id]", params: { id: c.id } });
      }}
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
  stripPlace: { marginTop: -spacing.sm },
  strip: { flexDirection: "row", gap: DAY_GAP },
  passThrough: { pointerEvents: "none" },
  // The tiles under the thumb, and the thumb itself, take the height of the labelled ones.
  tile: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  thumb: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: 14, borderCurve: "continuous" },
  pressedOn: { opacity: 0.85 },
  today: { position: "absolute", top: 6, width: 4, height: 4, borderRadius: 2 },
  date: { fontSize: 20, fontWeight: "700", fontVariant: ["tabular-nums"] },
  meta: { fontSize: 11 },
  semibold: { fontWeight: "600" },
  medium: { fontWeight: "500" },
  // The card centres its text; the buttons still take the card's full width.
  stretch: { alignSelf: "stretch" },
  empty: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  cards: { gap: spacing.md, minHeight: 240 },
  pastToggle: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: spacing.lg,
  },
  card: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  bar: { borderRadius: 6 },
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
