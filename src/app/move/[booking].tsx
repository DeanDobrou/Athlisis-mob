import { router, Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { Divider, LinkRow } from "@/components/rows";
import { Section } from "@/components/section";
import { showToast } from "@/components/toast";
import { TypeNames } from "@/components/type-names";
import { useAction, useGoBack } from "@/lib/action";
import { refreshAdminScreen, useAdminData } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import type { MoveTargets, WeekClass } from "@/lib/contract";
import { shortDate, weekdayShort } from "@/lib/dates";
import { spacing, typography, useColors } from "@/lib/theme";

/**
 * Moves one booking to another class of its week. The server lists only the
 * classes it would take it to, by its own rules; a full one is among them, as
 * a move may go over capacity. The toast after a move offers Αναίρεση.
 */
export default function MoveScreen() {
  const { booking } = useLocalSearchParams<{ booking: string }>();
  const colors = useColors();
  const goBack = useGoBack();
  const { data, error, refresh } = useAdminData<MoveTargets>(`/api/admin/bookings/${booking}/targets`);
  const { pending, error: moveError, run } = useAction();
  const header = (
    <Stack.Screen
      options={{
        gestureEnabled: !pending,
        headerLeft: () => (
          <HeaderButton kind="cancel" onPress={() => router.back()} disabled={pending} />
        ),
      }}
    />
  );
  if (!data) {
    return (
      <>
        {header}
        <LoadingView error={error} onRetry={() => void refresh()} />
      </>
    );
  }

  const path = `/api/admin/bookings/${booking}`;
  const { member_name: name, session_id: session } = data.booking;
  const targets = data.classes;
  const label = (c: WeekClass) => `${weekdayShort(c.day)} ${shortDate(c.day)} · ${c.start_time}`;

  function move(target: WeekClass) {
    void run(async () => {
      await api(path, { method: "PATCH", body: { session_id: target.id } });
      goBack();
      showToast(`${name} → ${label(target)}`, () =>
        api(path, { method: "PATCH", body: { session_id: session } }).then(
          refreshAdminScreen,
          (e: unknown) => showToast(errorMessage(e)),
        ),
      );
    });
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {header}
      <Text style={[typography.title, { color: colors.text }]}>{name}</Text>
      <FormMessage error={moveError} />

      <Section>
        {targets.length === 0 ? (
          <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
            Δεν υπάρχει άλλο μάθημα γι’ αυτό το μέλος αυτή την εβδομάδα.
          </Text>
        ) : (
          targets.map((c, i) => (
            <View key={c.id}>
              {i > 0 && <Divider />}
              {/* A second tap while one move is out does nothing: useAction runs one at a time. */}
              <LinkRow onPress={() => move(c)}>
                <View style={styles.grow}>
                  <Text style={[typography.headline, styles.tabular, { color: colors.text }]}>
                    {label(c)}
                  </Text>
                  <TypeNames types={c.types} style={[typography.footnote, { color: colors.textMuted }]} />
                </View>
                <Text
                  style={[
                    typography.subhead,
                    styles.semibold,
                    styles.tabular,
                    { color: c.people.length >= c.capacity ? colors.warning : colors.text },
                  ]}
                >
                  {c.people.length}/{c.capacity}
                </Text>
              </LinkRow>
            </View>
          ))
        )}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl * 2 },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  grow: { flex: 1, gap: 2 },
  semibold: { fontWeight: "600" },
  tabular: { fontVariant: ["tabular-nums"] },
});
