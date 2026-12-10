import { SymbolView } from "expo-symbols";
import {
  memo,
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { FlatList, Pressable, StyleSheet, View, type ViewInstance } from "react-native";
import Animated, {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Text, useFontScale } from "@/components/text";
import { TypeNames } from "@/components/type-names";
import type { MemberClass } from "@/lib/contract";
import { dayMonth, weekdayName, WEEKDAYS } from "@/lib/dates";
import { EASE_OUT_FN } from "@/lib/motion";
import { typography, useColors } from "@/lib/theme";
import {
  classLook,
  classStatus,
  dayFold,
  FEW_PLACES,
  hasBooking,
  type ClassLook,
} from "@/lib/training";

const PAD = 10;
const NARROW_PAGE = 290;

export function useNarrow(width: number): boolean {
  return width / useFontScale() < NARROW_PAGE;
}

export const OUTLINE = 4;

const DATE_SIZE = 30;
const EASE = [0.32, 0.72, 0, 1] as const;
export const EASING = Easing.bezier(...EASE);
const PUSH = { duration: 250, easing: EASING };
export const RESIZE = cubicBezier(...EASE);
const SHIFT = LinearTransition.duration(250).easing(EASING);
const REVEAL = FadeIn.duration(250).easing(EASING);
const CONCEAL = FadeOut.duration(150);
const CHECK = { ios: "checkmark", android: "check", web: "check" } as const;
const CROSS = { ios: "xmark", android: "close", web: "close" } as const;
const SETTLE = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT_FN },
}).duration(260);

const WEEK = WEEKDAYS.length;

function weekOf(index: number) {
  "worklet";
  return Math.floor(index / WEEK);
}

export function WeekDays({
  days,
  selected,
  onSelect,
  byDay,
  today,
  now,
  width,
  activeId,
  onOpen,
}: {
  days: string[];
  selected: string;
  onSelect: (day: string) => void;
  byDay: Map<string, MemberClass[]>;
  today: string;
  now: Date;
  width: number;
  activeId: string | null;
  onOpen: (classId: string) => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const list = useRef<FlatList<string>>(null);
  const index = Math.max(0, days.indexOf(selected));
  const last = days.length - 1;
  const stripWidth = width - PAD * 2;
  const cell = stripWidth / WEEK;
  const weeks = days.length / WEEK;
  const listKey = `${days[0]}:${days.length}:${width}`;

  const shown = useRef(index);
  const dayPos = useSharedValue(index);
  const weekPos = useSharedValue(weekOf(index));
  const fromX = useSharedValue(0);
  const toX = useSharedValue(0);
  const [push, setPush] = useState<{ from: string; to: string; dir: number; at: number } | null>(
    null,
  );
  const visible = useRef(days[index]);
  const moving = useRef(false);
  const pushing = useRef(false);
  const held = useSharedValue(false);
  const [cardDay, setCardDay] = useState(days[index]);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const measure = useCallback((day: string, height: number) => {
    setHeights((all) => (all[day] === height ? all : { ...all, [day]: height }));
  }, []);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = useCallback((day: string) => {
    setExpanded((all) => ({ ...all, [day]: !all[day] }));
  }, []);
  const lastToday = useRef(today);
  const drawn = useRef(new Set<string>());
  const waitingFor = useRef<string | null>(null);
  const listed = useCallback((day: string, mounted: boolean) => {
    if (mounted) drawn.current.add(day);
    else drawn.current.delete(day);
    if (mounted && day === waitingFor.current) {
      waitingFor.current = null;
      setPush(null);
    }
  }, []);
  const target = heights[cardDay];
  const [lastHeight, setLastHeight] = useState(target);
  if (target !== undefined && target !== lastHeight) setLastHeight(target);

  function settle(x: number) {
    const i = Math.round(x / width);
    if (pushing.current || i === shown.current || !days[i]) return;
    shown.current = i;
    onSelect(days[i]);
  }

  const onScroll = useAnimatedScrollHandler((e) => {
    if (held.get()) return;
    const pos = Math.min(Math.max(e.contentOffset.x / width, 0), last);
    const week = weekOf(pos);
    dayPos.set(pos);
    weekPos.set(week + Math.max(0, pos - week * WEEK - (WEEK - 1)));
    if (Math.abs(e.contentOffset.x - Math.round(pos) * width) < 0.5) {
      scheduleOnRN(settle, e.contentOffset.x);
    }
  });

  function jump(i: number) {
    shown.current = i;
    visible.current = days[i];
    dayPos.set(i);
    weekPos.set(weekOf(i));
  }

  const onListReplaced = useEffectEvent(() => jump(index));
  useLayoutEffect(() => onListReplaced(), [listKey]);

  const onSelected = useEffectEvent(() => {
    const rolledOver = lastToday.current !== today;
    lastToday.current = today;
    if (index === shown.current) {
      if (!moving.current) {
        visible.current = days[index];
        setCardDay(days[index]);
      }
      return;
    }
    if (reduceMotion || rolledOver) {
      jump(index);
      list.current?.scrollToOffset({ offset: index * width, animated: false });
      setCardDay(days[index]);
      return;
    }
    shown.current = index;
    waitingFor.current = null;
    pushing.current = true;
    held.set(true);
    const from = (!moving.current && days[Math.round(dayPos.get())]) || visible.current;
    const dir = index > days.indexOf(from) ? 1 : -1;
    fromX.set(moving.current ? toX.get() : 0);
    toX.set(dir * width);
    setPush({ from, to: days[index], dir, at: index });
  });
  useLayoutEffect(() => onSelected(), [index, today]);

  const finish = useEffectEvent(() => {
    moving.current = false;
    pushing.current = false;
    held.set(false);
    jump(shown.current);
    const day = days[shown.current];
    list.current?.scrollToOffset({ offset: shown.current * width, animated: false });
    if (drawn.current.has(day)) setPush(null);
    else waitingFor.current = day;
  });

  useLayoutEffect(() => {
    if (push) return;
    fromX.set(0);
    toX.set(width);
  }, [push, width, fromX, toX]);

  const startPush = useEffectEvent((started: NonNullable<typeof push>) => {
    moving.current = true;
    visible.current = started.to;
    setCardDay(started.to);
    dayPos.set(withTiming(started.at, PUSH));
    weekPos.set(withTiming(weekOf(started.at), PUSH));
    fromX.set(withTiming(-started.dir * width, PUSH));
    toX.set(
      withTiming(0, PUSH, (done) => {
        if (done) scheduleOnRN(finish);
      }),
    );
  });
  useLayoutEffect(() => {
    if (!push) return;
    const frame = requestAnimationFrame(() => startPush(push));
    return () => cancelAnimationFrame(frame);
  }, [push]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: dayPos.get() * cell }] }));
  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: -weekPos.get() * stripWidth }],
  }));
  const leaving = useAnimatedStyle(() => ({ transform: [{ translateX: fromX.get() }] }));
  const arriving = useAnimatedStyle(() => ({ transform: [{ translateX: toX.get() }] }));

  const onWeek = weekOf(index);
  const near = [index, days.indexOf(cardDay), push ? days.indexOf(push.from) : index].map(weekOf);
  const stripWeeks = [...new Set(near.flatMap((w) => [w - 1, w, w + 1]))]
    .filter((w) => w >= 0 && w < weeks)
    .sort((a, b) => a - b);

  const page = (day: string, inList = false) => (
    <DayPage
      key={day}
      onListed={inList ? listed : undefined}
      day={day}
      classes={byDay.get(day)}
      now={now}
      width={width}
      activeId={activeId}
      onOpen={onOpen}
      onHeight={measure}
      showDone={!!expanded[day]}
      onToggle={toggle}
    />
  );

  return (
    <View>
      <View style={[styles.strip, { width: stripWidth }]}>
        <Animated.View style={[{ flexDirection: "row", width: stripWidth * weeks }, track]}>
          <Animated.View
            style={[styles.indicator, { width: cell, backgroundColor: colors.accent }, indicator]}
          />
          {stripWeeks.map((w, n) => (
            <View
              key={w}
              accessibilityElementsHidden={w !== onWeek}
              importantForAccessibility={w === onWeek ? "auto" : "no-hide-descendants"}
              style={{
                flexDirection: "row",
                marginLeft: (w - (stripWeeks[n - 1] ?? -1) - 1) * stripWidth,
              }}
            >
              {days.slice(w * WEEK, (w + 1) * WEEK).map((day, i) => (
                <StripDay
                  key={day}
                  day={day}
                  label={WEEKDAYS[i]}
                  selected={day === selected}
                  isToday={day === today}
                  past={day < today}
                  booked={hasBooking(byDay.get(day) ?? [])}
                  width={cell}
                  onSelect={onSelect}
                />
              ))}
            </View>
          ))}
        </Animated.View>
      </View>

      {/* As the month card does, the card follows the height of the day on show. */}
      <Animated.View
        style={{
          height: lastHeight,
          overflow: "hidden",
          transitionProperty: "height",
          transitionDuration: reduceMotion ? 0 : 250,
          transitionTimingFunction: RESIZE,
        }}
      >
        <Animated.FlatList
          key={listKey}
          ref={list}
          style={{ width }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pages}
          data={days}
          keyExtractor={(day) => day}
          initialScrollIndex={index}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => page(item, true)}
        />
        {push && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]}>
            <Animated.View style={[styles.layer, leaving]}>{page(push.from)}</Animated.View>
            <Animated.View style={[styles.layer, arriving]}>{page(push.to)}</Animated.View>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

/**
 * One day in the strip. Memoised with plain props, so a new selection redraws the two days it
 * moves between rather than every week the strip has drawn.
 */
const StripDay = memo(function StripDay({
  day,
  label,
  selected,
  isToday,
  past,
  booked,
  width,
  onSelect,
}: {
  day: string;
  label: string;
  selected: boolean;
  isToday: boolean;
  past: boolean;
  booked: boolean;
  width: number;
  onSelect: (day: string) => void;
}) {
  const colors = useColors();
  const scale = useFontScale();
  const ink = isToday ? colors.onPrimary : past ? colors.textMuted : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        `${weekdayName(day)} ${dayMonth(day)}` + (booked ? ", έχεις κλείσει θέση" : "")
      }
      accessibilityState={{ selected }}
      onPress={() => onSelect(day)}
      style={[styles.day, { width }]}
    >
      <Text style={[styles.weekday, { color: isToday ? colors.text : colors.textMuted }]}>
        {label}
      </Text>
      <View
        style={[
          styles.date,
          { width: DATE_SIZE * scale, height: DATE_SIZE * scale, borderRadius: (DATE_SIZE * scale) / 2 },
          isToday && { backgroundColor: colors.primary },
        ]}
      >
        <Text style={[styles.dateText, { color: ink }]}>{Number(day.slice(8))}</Text>
        {booked && <View style={[styles.bookedDot, { bottom: 2 * scale, backgroundColor: ink }]} />}
      </View>
    </Pressable>
  );
});

/** One day's classes, with the finished ones folded away. */
export const DayPage = memo(function DayPage({
  day,
  classes = [],
  now,
  width,
  activeId,
  onOpen,
  onHeight,
  showDone,
  onToggle,
  onListed,
}: {
  day: string;
  classes?: MemberClass[];
  now: Date;
  width: number;
  activeId: string | null;
  onOpen: (classId: string) => void;
  onHeight: (day: string, height: number) => void;
  showDone: boolean;
  onToggle: (day: string) => void;
  onListed?: (day: string, mounted: boolean) => void;
}) {
  const colors = useColors();
  const narrow = useNarrow(width);
  useEffect(() => {
    if (!onListed) return;
    onListed(day, true);
    return () => onListed(day, false);
  }, [day, onListed]);
  const rows = [...classes]
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
    .map((item) => {
      const status = classStatus(item, classes, now);
      return { item, status, ...classLook(status) };
    });
  const { hidden, count, booked: wasBooked } = dayFold(rows.map((r) => r.status));
  const label = count === 1 ? "1 μάθημα ολοκληρώθηκε" : `${count} μαθήματα ολοκληρώθηκαν`;
  const pageRef = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    pageRef.current?.measure((_x, _y, _width, height) => onHeight(day, height));
  });

  return (
    <View
      ref={pageRef}
      style={[styles.page, { width }]}
      onLayout={(e) => onHeight(day, e.nativeEvent.layout.height)}
    >
      {rows.length === 0 ? (
        <Text style={[typography.body, styles.empty, { color: colors.textMuted }]}>
          Δεν υπάρχουν μαθήματα αυτή τη μέρα.
        </Text>
      ) : (
        <LayoutAnimationConfig skipEntering skipExiting>
          <View style={styles.rows}>
            {hidden > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={wasBooked ? `${label}, είχες κλείσει θέση` : label}
                accessibilityState={{ expanded: showDone }}
                onPress={() => onToggle(day)}
                style={({ pressed }) => [styles.fold, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Text style={[typography.footnote, styles.bold, { color: colors.textMuted }]}>
                  {label}
                </Text>
                <View style={styles.foldEnd}>
                  {/* The member trained that day: the same check as their class's row, until it shows. */}
                  {wasBooked && !showDone && (
                    <LayoutAnimationConfig skipEntering>
                      <Capsule look="attended" />
                    </LayoutAnimationConfig>
                  )}
                  <SymbolView
                    name={
                      showDone
                        ? { ios: "chevron.up", android: "expand_less", web: "expand_less" }
                        : { ios: "chevron.down", android: "expand_more", web: "expand_more" }
                    }
                    size={14}
                    tintColor={colors.textMuted}
                  />
                </View>
              </Pressable>
            )}
            {rows.map(({ item, status, look, text }, i) =>
              i < hidden && !showDone ? null : (
                <Animated.View
                  key={item.id}
                  entering={REVEAL}
                  exiting={onListed ? CONCEAL : undefined}
                  layout={SHIFT}
                >
                  <ClassRow
                    item={item}
                    look={look}
                    text={text}
                    left={status.left}
                    narrow={narrow}
                    active={item.id === activeId}
                    onOpen={onOpen}
                  />
                </Animated.View>
              ),
            )}
          </View>
        </LayoutAnimationConfig>
      )}
    </View>
  );
});

function ClassRow({
  item,
  look,
  text,
  left,
  narrow,
  active,
  onOpen,
}: {
  item: MemberClass;
  look: ClassLook;
  text: string;
  left: number;
  narrow: boolean;
  active: boolean;
  onOpen: (classId: string) => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const past = look === "gone" || look === "attended" || look === "cancelled";
  const ink = look === "booked" ? colors.onPrimary : past ? colors.textMuted : colors.text;
  const names = item.types.map((t) => t.name).join(" και ") || "Μάθημα";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.start_time}, ${names}, ${text}`}
      onPress={() => onOpen(item.id)}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Animated.View
        style={[
          styles.row,
          narrow && styles.rowNarrow,
          {
            backgroundColor:
              look === "booked" ? colors.primary : past ? "transparent" : colors.accent,
            transitionProperty: "backgroundColor",
            transitionDuration: reduceMotion ? 0 : 320,
          },
          active && {
            outlineWidth: OUTLINE / 2,
            outlineStyle: "solid",
            outlineColor: colors.text,
            outlineOffset: OUTLINE / 2,
          },
        ]}
      >
        <Text style={[styles.time, { color: ink }]}>{item.start_time}</Text>
        <View style={styles.names}>
          <TypeNames types={item.types} stacked style={[styles.name, { color: ink }]} />
        </View>
        <LayoutAnimationConfig skipEntering>
          <Capsule key={look} look={look} left={left} text={text} narrow={narrow} />
        </LayoutAnimationConfig>
      </Animated.View>
    </Pressable>
  );
}

/**
 * The class's whole state in one chip, so the row says it once. An open class shows `text`, the
 * places as `classLook` words them, coloured by `left`. `narrow` keeps the chip small for the names
 * beside it: an open class shows just the number, a cancelled one a cross, as a booked one its check.
 */
function Capsule({
  look,
  left = 0,
  text = "",
  narrow = false,
}: {
  look: ClassLook;
  left?: number;
  text?: string;
  narrow?: boolean;
}) {
  const colors = useColors();

  if (look === "gone") return null;

  if (look === "booked" || look === "attended") {
    const booked = look === "booked";
    return (
      <Animated.View
        entering={SETTLE}
        style={[
          styles.capsule,
          styles.round,
          { backgroundColor: booked ? `${colors.onPrimary}29` : colors.chip },
        ]}
      >
        <SymbolView
          name={CHECK}
          size={16}
          tintColor={booked ? colors.onPrimary : colors.textMuted}
        />
      </Animated.View>
    );
  }

  const [background, ink] =
    look === "full"
      ? [colors.chip, colors.textMuted]
      : look === "cancelled"
        ? ["transparent", colors.textMuted]
        : left <= FEW_PLACES
          ? [colors.warningSoft, colors.warning]
          : [colors.successSoft, colors.success];

  const cross = narrow && look === "cancelled";
  return (
    <Animated.View
      entering={SETTLE}
      style={[
        styles.capsule,
        cross && styles.round,
        { backgroundColor: background },
        look === "cancelled" && { borderWidth: 1, borderStyle: "dashed", borderColor: ink },
      ]}
    >
      {cross ? (
        <SymbolView name={CROSS} size={14} tintColor={ink} />
      ) : (
        <Text style={[styles.capsuleText, { color: ink }]}>
          {narrow && look === "open" ? left : text.charAt(0).toUpperCase() + text.slice(1)}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: {
    marginHorizontal: PAD,
    marginBottom: PAD - OUTLINE,
    overflow: "hidden",
    borderRadius: 14,
  },
  indicator: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: 14 },
  day: { alignItems: "center", gap: 3, paddingTop: 8, paddingBottom: 10 },
  weekday: { fontSize: 12, fontWeight: "600" },
  date: { alignItems: "center", justifyContent: "center" },
  dateText: { fontSize: 16, fontWeight: "700", fontVariant: ["tabular-nums"] },
  bookedDot: { position: "absolute", width: 4, height: 4, borderRadius: 2 },
  pages: { alignItems: "flex-start" },
  layer: { position: "absolute", top: 0, left: 0 },
  page: { paddingHorizontal: PAD, paddingTop: OUTLINE, paddingBottom: PAD },
  empty: { paddingHorizontal: 6, paddingTop: 6, paddingBottom: 12 },
  rows: { gap: 6 },
  fold: {
    height: 44,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  foldEnd: { flexDirection: "row", alignItems: "center", gap: 10 },
  bold: { fontWeight: "600" },
  row: {
    minHeight: 60,
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  rowNarrow: { gap: 6, paddingLeft: 12, paddingRight: 8 },
  time: { minWidth: 52, fontSize: 17, fontWeight: "700", fontVariant: ["tabular-nums"] },
  names: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: "600" },
  capsule: {
    height: 28,
    paddingHorizontal: 11,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  round: { width: 28, paddingHorizontal: 0 },
  capsuleText: { fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] },
});
