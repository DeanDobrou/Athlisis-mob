import { Stack, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { showActionSheet } from "@/components/action-sheet";
import { FilterChips } from "@/components/filter-chips";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { MembershipRow } from "@/components/membership-row";
import { Pill } from "@/components/pill";
import { Divider } from "@/components/rows";
import { Section } from "@/components/section";
import { TabList } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { showToast } from "@/components/toast";
import { refreshAdminScreen, useAdminData, useOnView } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import type { CurrentMembership, CurrentMemberships, ListedMembership, PaymentMethod } from "@/lib/contract";
import { monthOf, today } from "@/lib/dates";
import { euros, listLine, PAYMENT_METHODS } from "@/lib/memberships";
import { SETTLE } from "@/lib/motion";
import { usePages } from "@/lib/pages";
import { spacing, typography, useColors } from "@/lib/theme";

type Current = "unpaid" | "ending" | "active";
type Filter = Current | "all";

/** The chips over the current list: which rows each shows, in order, and what it says when empty. */
const CURRENT: Record<
  Current,
  { label: string; rows: (list: CurrentMembership[]) => CurrentMembership[]; empty: string }
> = {
  unpaid: {
    label: "Ανεξόφλητες",
    rows: (list) => list.filter((m) => m.state === "unpaid"),
    empty: "Κανείς δεν χρωστάει.",
  },
  ending: {
    label: "Λήγουν",
    // In the server's renewal order, the same as the web dashboard's.
    rows: (list) => list.filter((m) => m.ending !== null).sort((a, b) => (a.ending ?? 0) - (b.ending ?? 0)),
    empty: "Καμία συνδρομή δεν τελειώνει.",
  },
  active: {
    label: "Ενεργές",
    rows: (list) => list.filter((m) => m.state === "active" || m.state === "scheduled"),
    empty: "Καμία ενεργή συνδρομή.",
  },
};

const CHIPS = [
  ...(Object.keys(CURRENT) as Current[]).map((key) => ({ key, label: CURRENT[key].label })),
  { key: "all" as const, label: "Όλες" },
];

const METHODS = Object.keys(PAYMENT_METHODS) as PaymentMethod[];

/** Where a renewal starts: the day the current period ends, or today once it has. */
const renewFrom = (m: ListedMembership, now: string) => (m.ends_on && m.ends_on >= now ? m.ends_on : now);

/**
 * Memberships with this month's takings on top. The first three chips filter
 * the ones not over yet, which come at once; Όλες is the whole history, a page
 * at a time as the list nears its end. The search goes to the server when
 * submitted, so it covers history not loaded yet. A debt is collected in place,
 * an ending one renewed, and any row opens in the Συνδρομή sheet.
 */
export default function MembershipsScreen() {
  const colors = useColors();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("unpaid");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [wantAll, setWantAll] = useState(false);
  // The debt being collected, whose pill spins until the list has caught up.
  const [collecting, setCollecting] = useState<string | null>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = query ? `&q=${encodeURIComponent(query)}` : "";
  const current = useAdminData<CurrentMemberships>(`/api/admin/memberships?scope=current${search}`);
  // Every refresh goes back to the first page, so nothing loaded before it stays stale.
  const all = usePages<ListedMembership>(wantAll ? `/api/admin/memberships?scope=all${search}` : null);
  useOnView(all.refresh);
  const now = today();

  const shown =
    filter === "all"
      ? all.rows
      : current.data && CURRENT[filter].rows(current.data.memberships);

  function pick(next: Filter) {
    if (next === "all") setWantAll(true);
    setFilter(next);
  }

  /** Collects a debt today with the method picked, offering it back on the toast. */
  const askCollect = (m: ListedMembership) =>
    showActionSheet({
      title: `Είσπραξη ${euros(m.amount_cents)}`,
      message: m.member_name,
      actions: METHODS.map((method) => ({
        label: PAYMENT_METHODS[method],
        onPress: () => {
          const path = `/api/admin/memberships/${m.id}`;
          setCollecting(m.id);
          void api(path, { method: "PATCH", body: { paid: true, method } }).then(
            async () => {
              showToast(`Εισπράχθηκαν ${euros(m.amount_cents)} · ${m.member_name}`, () =>
                api(path, { method: "PATCH", body: { paid: false } }).then(
                  refreshAdminScreen,
                  (e: unknown) => showToast(errorMessage(e)),
                ),
              );
              await refreshAdminScreen();
              setCollecting(null);
            },
            (e: unknown) => {
              setCollecting(null);
              showToast(errorMessage(e));
            },
          );
        },
      })),
    });

  const header = (
    <View style={styles.header}>
      <Stack.Screen
        options={{ headerRight: () => <HeaderButton kind="add" onPress={() => router.push("/membership-form")} /> }}
      />
      {current.data && (
        <Section>
          <View style={styles.take}>
            <View style={styles.grow}>
              <Text style={[typography.body, { color: colors.text }]}>Εισπράξεις {monthOf(now)}</Text>
              <Text style={[typography.footnote, { color: colors.textMuted }]}>
                {current.data.month.payments} {current.data.month.payments === 1 ? "πληρωμή" : "πληρωμές"}
              </Text>
            </View>
            <Text style={[typography.title, styles.tabular, { color: colors.text }]}>
              {euros(current.data.month.cents)}
            </Text>
          </View>
        </Section>
      )}
      <TextField
        label="Αναζήτηση"
        placeholder="Όνομα μέλους"
        value={text}
        onChangeText={(value) => {
          setText(value);
          // The server searches once typing pauses; emptied, everyone shows again at once.
          clearTimeout(typing.current);
          if (value.trim() === "") setQuery("");
          else typing.current = setTimeout(() => setQuery(value.trim()), 300);
        }}
        returnKeyType="search"
        onSubmitEditing={() => {
          clearTimeout(typing.current);
          setQuery(text.trim());
        }}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />
      <FilterChips
        options={CHIPS}
        value={filter}
        onChange={pick}
      />
    </View>
  );

  return (
    <TabList
      data={shown ?? []}
      keyExtractor={(m) => m.id}
      extraData={collecting}
      itemLayoutAnimation={SETTLE}
      onRefresh={() => Promise.all([current.refresh(), all.refresh()])}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ItemSeparatorComponent={Separator}
      renderItem={({ item: m, index }) => {
        const line = listLine(m, filter === "ending", now);
        return (
          <Animated.View
            exiting={FadeOut.duration(150)}
            style={[
              styles.row,
              { backgroundColor: colors.surface },
              index === 0 && styles.top,
              index === (shown?.length ?? 0) - 1 && styles.bottom,
            ]}
          >
            <MembershipRow
              m={m}
              heading={m.member_name}
              line={line}
              end={
                line.action === "collect" ? (
                  <Pill
                    label="Είσπραξη"
                    tone="warning"
                    pending={collecting === m.id}
                    onPress={() => askCollect(m)}
                  />
                ) : line.action === "renew" ? (
                  <Pill
                    label="Ανανέωση"
                    tone="outline"
                    onPress={() =>
                      router.push({
                        pathname: "/membership-form",
                        params: { member: m.user_id, plan: m.plan_id, starts: renewFrom(m, now) },
                      })
                    }
                  />
                ) : undefined
              }
            />
          </Animated.View>
        );
      }}
      ListEmptyComponent={
        !shown ? (
          filter === "all" ? (
            <LoadingView error={all.error} onRetry={() => void all.retry()} />
          ) : (
            <LoadingView error={current.error} onRetry={() => void current.refresh()} />
          )
        ) : (
          <View style={[styles.row, styles.top, styles.bottom, { backgroundColor: colors.surface }]}>
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              {query
                ? "Κανένα μέλος δεν ταιριάζει."
                : filter === "all"
                  ? "Καμία συνδρομή δεν ταιριάζει."
                  : CURRENT[filter].empty}
            </Text>
          </View>
        )
      }
      ListFooterComponent={
        filter !== "all" || !all.rows ? undefined : all.loadingMore ? (
          <ActivityIndicator style={styles.more} />
        ) : all.error ? (
          <View style={styles.more}>
            <LoadingView error={all.error} onRetry={() => void all.retry()} />
          </View>
        ) : undefined
      }
      onEndReached={() => {
        if (filter === "all") all.loadMore();
      }}
      onEndReachedThreshold={0.5}
    />
  );
}

/** The line between two rows, on the card's own background. */
function Separator() {
  const colors = useColors();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <Divider />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  header: { gap: spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  take: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  grow: { flex: 1, gap: 2 },
  tabular: { fontVariant: ["tabular-nums"] },
  // Rows sit on one card, as a Section draws it: its sides inset, its ends rounded.
  row: { marginHorizontal: spacing.lg, overflow: "hidden" },
  top: { borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  bottom: { borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  more: { marginTop: spacing.lg },
});
