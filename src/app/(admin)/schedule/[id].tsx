import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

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
import { showToast } from "@/components/toast";
import { TypeNames } from "@/components/type-names";
import { useAction, useGoBack } from "@/lib/action";
import { refreshAdminScreen, useAdminData } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import { useClock } from "@/lib/clock";
import type { CancelBookingReply, ClassDetail, NoticeReply, WeekBooking } from "@/lib/contract";
import { dayMonth, weekdayName } from "@/lib/dates";
import { euros } from "@/lib/memberships";
import { spacing, typography, useColors } from "@/lib/theme";
import { classPhase } from "@/lib/training";

export default function ClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const clock = useClock();
  const { data: c, error, refresh } = useAdminData<ClassDetail>(`/api/admin/sessions/${id}`);
  const { run } = useAction();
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

  // One at a time, so a second tap cannot copy the class twice.
  const act = (path: "copy" | "cancel" | "restore") =>
    void run(() =>
      api<NoticeReply>(`/api/admin/sessions/${c.id}/${path}`, { method: "POST" }).then(
        async (reply) => {
          await refresh();
          showToast(reply.notice);
        },
        (e: unknown) => showToast(errorMessage(e)),
      ),
    );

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

  const open = (person: WeekBooking) => {
    const actions: SheetAction[] = [];
    if (person.unpaid) {
      actions.push({
        label: "Είσπραξη",
        onPress: () => router.push(`/membership/${person.membership_id}`),
      });
    }
    if (changeable) {
      actions.push({
        label: "Μετακίνηση σε άλλο μάθημα",
        onPress: () =>
          router.push({ pathname: "/move/[booking]", params: { booking: person.id } }),
      });
      actions.push({
        label: "Ακύρωση κράτησης",
        destructive: true,
        onPress: () =>
          showActionSheet({
            title: "Είστε σίγουρος ότι θέλετε να ακυρώσετε την κράτηση;",
            actions: [
              { label: "Ακύρωση κράτησης", destructive: true, onPress: () => cancelBooking(person) },
            ],
          }),
      });
    }
    showActionSheet({ title: person.member_name, message: person.plan_name, actions });
  };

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
            c.people.map((person, i) => {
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
                <View key={person.id}>
                  {i > 0 && <Divider />}
                  {/* Over and paid, there is nothing left to do for them. */}
                  {changeable || person.unpaid ? (
                    <LinkRow
                      onPress={() => open(person)}
                      accessibilityHint={changeable ? "Είσπραξη, μετακίνηση ή ακύρωση" : "Είσπραξη"}
                    >
                      {content}
                    </LinkRow>
                  ) : (
                    <View style={styles.row}>{content}</View>
                  )}
                </View>
              );
            })
          )}
          {changeable && (
            <>
              <Divider />
              <LinkRow
                label="Προσθήκη μέλους"
                onPress={() => router.push({ pathname: "/add/[session]", params: { session: c.id } })}
              />
            </>
          )}
        </Section>
        {c.people.length > 0 && (changeable || c.people.some((p) => p.unpaid)) && (
          <Text style={[typography.footnote, styles.footnote, { color: colors.textMuted }]}>
            {changeable
              ? "Πάτα ένα όνομα για είσπραξη, μετακίνηση ή ακύρωση."
              : "Πάτα ένα όνομα που οφείλει για είσπραξη."}
          </Text>
        )}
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
            </LinkRow>
          </>
        )}
        {/* Like the roster, an ended class is a record: cancelling it would undo who came. */}
        {changeable && (
          <>
            <Divider />
            <LinkRow label="Ακύρωση μαθήματος" destructive onPress={askCancel} />
          </>
        )}
        <Divider />
        <LinkRow label="Διαγραφή μαθήματος" destructive onPress={askDelete} />
      </Section>
    </TabScroll>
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
  footnote: { paddingHorizontal: spacing.lg, lineHeight: 18 },
});
