import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from "react-native-reanimated";

import { showActionSheet, type SheetAction } from "@/components/action-sheet";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { PhaseBadge } from "@/components/class-summary";
import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { Divider, LinkRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { showToast } from "@/components/toast";
import { TypeNames } from "@/components/type-names";
import { useAction, useGoBack } from "@/lib/action";
import { peek, refreshAdminScreen, useAdminData } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import { useClock } from "@/lib/clock";
import type { CancelBookingReply, ClassDetail, NoticeReply, WeekBooking } from "@/lib/contract";
import { dayMonth, weekdayName } from "@/lib/dates";
import { euros } from "@/lib/memberships";
import { SETTLE } from "@/lib/motion";
import { spacing, typography, useColors } from "@/lib/theme";
import { classPhase } from "@/lib/training";

export default function ClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const clock = useClock();
  const { data, error, refresh } = useAdminData<ClassDetail>(`/api/admin/sessions/${id}`);
  // Opened from a week card, the card is drawn until the class itself arrives.
  const c = data ?? peek<ClassDetail>(`class:${id}`);
  const { pending, run } = useAction();
  // Which of the class's own actions is running, for the spinner in its row.
  const [acting, setActing] = useState<"copy" | "cancel" | "restore" | null>(null);
  const goBack = useGoBack();
  if (!c) return <LoadingView error={error} onRetry={() => void refresh()} />;

  const phase = classPhase(c, clock);
  const cancelled = phase === "cancelled";
  // Once a class is over its roster is a record of who came: with check-in off a
  // booking there still reads as booked, and the server would let it move or go.
  const changeable = phase === "upcoming" || phase === "now";

  // Every outcome is a toast, failures too: the roster can be long, and a line
  // at the top would be out of sight.
  function cancelBooking(person: WeekBooking) {
    void api<CancelBookingReply>(`/api/admin/bookings/${person.id}`, { method: "DELETE" }).then(
      async (left) => {
        await refresh();
        if (left.unpaid_left_cents === null) {
          showToast(`Ακυρώθηκε η κράτηση · ${person.member_name}`);
          return;
        }
        showToast(
          `Η ανεξόφλητη συνδρομή (${euros(left.unpaid_left_cents)}) έμεινε χωρίς κρατήσεις και μπλοκάρει νέες.`,
          () =>
            api(`/api/admin/memberships/${left.membership_id}`, { method: "DELETE" }).then(
              () => {
                showToast("Η οφειλή διαγράφηκε.");
                refreshAdminScreen();
              },
              (e: unknown) => showToast(errorMessage(e)),
            ),
          "Διαγραφή",
        );
      },
      (e: unknown) => showToast(errorMessage(e)),
    );
  }

  // The swipe's Ακύρωση sits next to Μετακίνηση and has no undo, so it asks once, by name.
  const askCancelBooking = (person: WeekBooking) =>
    showActionSheet({
      title: `${person.member_name} · ${c.start_time}`,
      actions: [{ label: "Ακύρωση κράτησης", destructive: true, onPress: () => cancelBooking(person) }],
    });

  const move = (person: WeekBooking) =>
    router.push({ pathname: "/move/[booking]", params: { booking: person.id } });

  // One at a time, so a second tap cannot copy the class twice.
  const act = (path: "copy" | "cancel" | "restore") => {
    setActing(path);
    void run(() =>
      api<NoticeReply>(`/api/admin/sessions/${c.id}/${path}`, { method: "POST" }).then(
        async (reply) => {
          await refresh();
          showToast(reply.notice);
        },
        (e: unknown) => showToast(errorMessage(e)),
      ),
    );
  };

  const askCancel = () =>
    showActionSheet({
      title: `Να ακυρωθεί το μάθημα ${c.start_time};`,
      message:
        "Ακυρώνονται και οι κρατήσεις του και οι επισκέψεις επιστρέφουν στα μέλη. Ανεξόφλητες συνδρομές που έγιναν μόνο γι' αυτό διαγράφονται. Αν το επαναφέρεις, οι κρατήσεις δεν επιστρέφουν.",
      actions: [{ label: "Ακύρωση μαθήματος", destructive: true, onPress: () => act("cancel") }],
    });

  const askDelete = () =>
    showActionSheet({
      title: `Διαγραφή του μαθήματος ${c.start_time};`,
      message: "Γίνεται μόνο για μάθημα χωρίς κρατήσεις.",
      actions: [
        {
          label: "Διαγραφή μαθήματος",
          destructive: true,
          onPress: () =>
            void run(() =>
              api(`/api/admin/sessions/${c.id}`, { method: "DELETE" }).then(
                () => {
                  goBack();
                  showToast("Το μάθημα διαγράφηκε.");
                },
                (e: unknown) => showToast(errorMessage(e)),
              ),
            ),
        },
      ],
    });

  // The red item is itself the confirmation, with the name and time in the title.
  const open = (person: WeekBooking) => {
    const actions: SheetAction[] = [];
    if (person.unpaid) {
      actions.push({
        label: "Είσπραξη",
        onPress: () => router.push(`/membership/${person.membership_id}`),
      });
    }
    if (changeable) {
      actions.push({ label: "Μετακίνηση σε άλλο μάθημα", onPress: () => move(person) });
      actions.push({ label: "Ακύρωση κράτησης", destructive: true, onPress: () => cancelBooking(person) });
    }
    showActionSheet({
      title: `${person.member_name} · ${c.start_time}`,
      message: person.plan_name,
      actions,
    });
  };

  const spinner = (path: "copy" | "cancel" | "restore") =>
    pending && acting === path ? <ActivityIndicator /> : null;

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              kind="edit"
              onPress={() => router.push({ pathname: "/class-form", params: { id: c.id } })}
            />
          ),
        }}
      />
      <View style={styles.head}>
        <View style={styles.titleRow}>
          <Text style={[typography.largeTitle, styles.tabular, { color: colors.text }]}>
            {c.start_time}–{c.end_time}
          </Text>
          <PhaseBadge phase={phase} />
        </View>
        <Text style={[typography.subhead, { color: colors.textMuted }]}>
          {weekdayName(c.day)} {dayMonth(c.day)}
        </Text>
        <TypeNames types={c.types} style={[typography.subhead, { color: colors.text }]} />
        {c.notes && (
          <Text selectable style={[typography.subhead, styles.note, { color: colors.textMuted }]}>
            Σημείωση: {c.notes}
          </Text>
        )}
      </View>
      <FormMessage error={error} />

      <View style={styles.block}>
        <SectionTitle>
          {cancelled ? "Κρατήσεις" : `Κρατήσεις · ${c.people.length} από ${c.capacity} θέσεις`}
        </SectionTitle>
        <Section>
          {c.people.length === 0 ? (
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              {cancelled
                ? "Οι κρατήσεις ακυρώθηκαν και οι επισκέψεις επιστράφηκαν."
                : "Καμία κράτηση."}
            </Text>
          ) : (
            // Rows already there just appear; one that leaves fades and the rest close up.
            <LayoutAnimationConfig skipEntering>
              {c.people.map((person, i) => {
                const content = (
                  <>
                    <Avatar first={person.first_name} last={person.last_name} size={36} />
                    <View style={styles.person}>
                      <Text style={[typography.headline, { color: colors.text }]}>
                        {person.member_name}
                      </Text>
                      <Text style={[typography.footnote, { color: colors.textMuted }]}>
                        {person.plan_name}
                      </Text>
                    </View>
                    {person.unpaid && <Badge label="οφείλει" tone="warningSoft" />}
                  </>
                );
                return (
                  <Animated.View
                    key={person.id}
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(150)}
                    layout={SETTLE}
                  >
                    {i > 0 && <Divider />}
                    {changeable ? (
                      <SwipeRow onMove={() => move(person)} onCancel={() => askCancelBooking(person)}>
                        <LinkRow
                          onPress={() => open(person)}
                          accessibilityHint="Είσπραξη, μετακίνηση ή ακύρωση"
                        >
                          {content}
                        </LinkRow>
                      </SwipeRow>
                    ) : person.unpaid ? (
                      // Over and paid, there is nothing left to do for them.
                      <LinkRow onPress={() => open(person)} accessibilityHint="Είσπραξη">
                        {content}
                      </LinkRow>
                    ) : (
                      <View style={styles.row}>{content}</View>
                    )}
                  </Animated.View>
                );
              })}
            </LayoutAnimationConfig>
          )}
          {changeable && (
            <Animated.View layout={SETTLE}>
              <Divider />
              <LinkRow
                label="Προσθήκη μέλους"
                onPress={() => router.push({ pathname: "/add/[session]", params: { session: c.id } })}
              />
            </Animated.View>
          )}
        </Section>
      </View>

      <Section title="Μάθημα">
        <LinkRow onPress={() => act("copy")}>
          <View style={styles.person}>
            <Text style={[typography.body, { color: colors.text }]}>
              Αντιγραφή στην επόμενη ελεύθερη ώρα
            </Text>
            <Text style={[typography.footnote, { color: colors.textMuted }]}>
              Ίδιοι τύποι, θέσεις και σημείωση
            </Text>
          </View>
          {spinner("copy")}
        </LinkRow>
        {cancelled && (
          <>
            <Divider />
            <LinkRow onPress={() => act("restore")}>
              <View style={styles.person}>
                <Text style={[typography.body, { color: colors.text }]}>Επαναφορά μαθήματος</Text>
                <Text style={[typography.footnote, { color: colors.textMuted }]}>
                  Οι κρατήσεις που ακυρώθηκαν δεν επιστρέφουν
                </Text>
              </View>
              {spinner("restore")}
            </LinkRow>
          </>
        )}
        {/* Like the roster, an ended class is a record: cancelling it would undo who came. */}
        {changeable && (
          <>
            <Divider />
            <LinkRow onPress={askCancel} destructive>
              <Text style={[typography.body, styles.person, { color: colors.destructive }]}>
                Ακύρωση μαθήματος
              </Text>
              {spinner("cancel")}
            </LinkRow>
          </>
        )}
        <Divider />
        <LinkRow label="Διαγραφή μαθήματος" destructive onPress={askDelete} />
      </Section>
    </TabScroll>
  );
}

/**
 * A roster row that slides left to show Μετακίνηση and Ακύρωση, the same two
 * the tap menu offers; tapping either closes it first.
 */
function SwipeRow({
  onMove,
  onCancel,
  children,
}: {
  onMove: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  const colors = useColors();

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight
      overshootFriction={8}
      renderRightActions={(_progress, _translation, swipeable) => (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              swipeable.close();
              onMove();
            }}
            style={({ pressed }) => [styles.action, { backgroundColor: colors.textMuted, opacity: pressed ? 0.8 : 1 }]}
          >
            <Text style={[typography.subhead, styles.actionLabel, { color: colors.onPrimary }]}>Μετακίνηση</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              swipeable.close();
              onCancel();
            }}
            style={({ pressed }) => [styles.action, { backgroundColor: colors.destructiveFill, opacity: pressed ? 0.8 : 1 }]}
          >
            <Text style={[typography.subhead, styles.actionLabel, { color: "#FFFFFF" }]}>Ακύρωση</Text>
          </Pressable>
        </View>
      )}
    >
      {/* The row covers its actions until it slides. */}
      <View style={{ backgroundColor: colors.surface }}>{children}</View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  head: { gap: spacing.xs },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  tabular: { fontVariant: ["tabular-nums"] },
  note: { marginTop: spacing.xs, lineHeight: 21 },
  block: { gap: spacing.sm },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  person: { flex: 1, gap: 2 },
  // rows.tsx's row, for a name with nothing to open.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  actions: { flexDirection: "row" },
  action: { width: 96, alignItems: "center", justifyContent: "center" },
  actionLabel: { fontWeight: "600" },
});
