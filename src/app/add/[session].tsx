import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { FormHeader } from "@/components/form-screen";
import { LoadingView } from "@/components/loading-view";
import { Pill } from "@/components/pill";
import { Divider } from "@/components/rows";
import { Section } from "@/components/section";
import { Segmented } from "@/components/segmented";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { useAction } from "@/lib/action";
import { useAdminData } from "@/lib/admin";
import { api } from "@/lib/api";
import type {
  AdminBookReply,
  Candidate,
  CandidatesReply,
  ClassDetail,
  PaymentMethod,
} from "@/lib/contract";
import { dayMonth, weekdayName } from "@/lib/dates";
import { euros, PAYMENT_METHODS } from "@/lib/memberships";
import { EASE_OUT_FN, SETTLE } from "@/lib/motion";
import { match } from "@/lib/search";
import { spacing, typography, useColors } from "@/lib/theme";

const METHODS = Object.keys(PAYMENT_METHODS) as PaymentMethod[];
// Who can't be added (another class that day, no plan to open) goes last, greyed out;
// the rest keep the server's order, so a row never jumps away after a tap.
const LAST: Partial<Record<Candidate["status"], number>> = { same_day: 1, free: 2, overlap: 2 };
const muted = (m: Candidate) => LAST[m.status] !== undefined;

/** What each member's line says under their name. */
function standing(m: Candidate): string {
  switch (m.status) {
    case "ok":
      return "Έχει κάλυψη";
    case "booked":
      return "Είναι ήδη στο μάθημα";
    case "owes":
      return `Οφείλει ${euros(m.owed?.amount_cents ?? 0)}`;
    case "same_day":
      return "Έχει άλλο μάθημα εκείνη τη μέρα";
    case "never":
      return "Δεν είχε ποτέ συνδρομή";
    case "free":
      return "Χωρίς κάλυψη · το τελευταίο του πακέτο ήταν δωρεάν";
    case "overlap":
      return `Χωρίς κάλυψη · μια νέα συνδρομή επικαλύπτεται με τη ${m.overlap ?? ""}`;
    case "no_coverage":
      return `Χωρίς κάλυψη · ανοίγει ${m.opens?.name ?? ""}`;
  }
}

/**
 * Adds members to one class, for walk-ins at the door. Active members are
 * listed with what adding them would do, by the server's rules: add straight
 * away, open a plan to pay now or later, or collect a debt first. Someone who
 * never had a membership is left out: that starts on the Μέλη and Συνδρομές
 * tabs. The sheet stays open to add more; ✕ closes it.
 */
export default function AddScreen() {
  const { session } = useLocalSearchParams<{ session: string }>();
  const colors = useColors();
  const cls = useAdminData<ClassDetail>(`/api/admin/sessions/${session}`);
  const list = useAdminData<CandidatesReply>(`/api/admin/sessions/${session}/candidates`);
  const { pending, error, run } = useAction();
  const [q, setQ] = useState("");
  // The member whose options are open, and the one the last action was for.
  const [open, setOpen] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  // The last payment taken here, offered back: the sheet stays open, so no toast
  // can show, and the Συνδρομή sheet has no undo once a membership is paid.
  const [taken, setTaken] = useState<{ user: string; membership: string; cents: number } | null>(
    null,
  );
  const header = <FormHeader pending={pending} />;
  if (!cls.data || !list.data) {
    return (
      <>
        {header}
        <LoadingView
          error={cls.error ?? list.error}
          onRetry={() => {
            void cls.refresh();
            void list.refresh();
          }}
        />
      </>
    );
  }

  const c = cls.data;
  const free = c.capacity - c.people.length;
  const full = free <= 0;
  const found = match(q);
  const shown = list.data.candidates
    .filter((m) => m.status !== "never" && found(m.member_name))
    .sort((a, b) => (LAST[a.status] ?? 0) - (LAST[b.status] ?? 0));

  const book = (userId: string) =>
    api<AdminBookReply>("/api/admin/bookings", { body: { user_id: userId, session_id: c.id } });
  /** Collects `membershipId` for `userId`, and offers it back under their row. */
  async function pay(userId: string, membershipId: string, cents: number) {
    await api(`/api/admin/memberships/${membershipId}`, {
      method: "PATCH",
      body: { paid: true, method },
    });
    setTaken({ user: userId, membership: membershipId, cents });
  }

  /** Runs `steps` for one member, then reloads the class and the list, whatever happened. */
  function act(userId: string, steps: () => Promise<unknown>) {
    // One at a time, so an error lands under the member it was for.
    if (pending) return;
    setActing(userId);
    setTaken(null);
    void run(async () => {
      await steps();
      setOpen(null);
    }).then(() => {
      void cls.refresh();
      void list.refresh();
    });
  }

  function toggle(userId: string) {
    setOpen(open === userId ? null : userId);
    setMethod("cash");
  }

  const methodPicker = (
    <Segmented
      options={METHODS.map((key) => PAYMENT_METHODS[key])}
      selected={METHODS.indexOf(method)}
      onChange={(i) => setMethod(METHODS[i])}
    />
  );

  function panel(m: Candidate) {
    if (m.status === "no_coverage" && m.opens) {
      const price = euros(m.opens.price_cents);
      return (
        <>
          <Text style={[typography.subhead, { color: colors.text }]}>
            Δεν έχει κάλυψη εκείνη τη μέρα. Ανοίγει νέο {m.opens.name}.
          </Text>
          {methodPicker}
          <Button
            label={`Πληρώνει τώρα ${price}`}
            onPress={() =>
              act(m.user_id, async () => {
                const booked = await book(m.user_id);
                await pay(m.user_id, booked.membership_id, m.opens?.price_cents ?? 0);
              })
            }
            pending={pending}
          />
          <Button
            tone="plain"
            label={`Θα πληρώσει μετά · οφειλή ${price}`}
            onPress={() => act(m.user_id, () => book(m.user_id))}
            disabled={pending}
          />
        </>
      );
    }
    if (m.status === "owes" && m.owed) {
      const owed = m.owed;
      return (
        <>
          <Text style={[typography.subhead, { color: colors.text }]}>
            Χρωστάει {euros(owed.amount_cents)}. Νέα κράτηση γίνεται μόλις πληρώσει.
          </Text>
          {methodPicker}
          <Button
            tone="warning"
            label={`Εισπράχθηκαν ${euros(owed.amount_cents)} · Προσθήκη`}
            onPress={() =>
              act(m.user_id, async () => {
                await pay(m.user_id, owed.id, owed.amount_cents);
                await book(m.user_id);
              })
            }
            pending={pending}
          />
        </>
      );
    }
    return null;
  }

  /** The button at the end of a member's row: add, open their options, or why not. */
  function action(m: Candidate) {
    if (m.status === "booked") {
      return <Text style={[typography.subhead, styles.bold, { color: colors.text }]}>Στο μάθημα</Text>;
    }
    if (m.status === "same_day") return <Pill label="Έχει μάθημα" />;
    if (m.status === "free" || m.status === "overlap" || m.status === "never") return null;
    if (full) return <Pill label="Γεμάτο" />;
    if (m.status === "ok") {
      return (
        <Pill
          label="Προσθήκη"
          tone="primary"
          pending={pending && acting === m.user_id}
          onPress={() => act(m.user_id, () => book(m.user_id))}
        />
      );
    }
    const label = m.status === "owes" ? "Οφειλή" : "Προσθήκη";
    return (
      <Pill
        label={label}
        tone={m.status === "owes" ? "warningOutline" : "outline"}
        expanded={open === m.user_id}
        onPress={() => toggle(m.user_id)}
      />
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {header}
      <View style={styles.head}>
        <Text style={[typography.title, { color: colors.text }]}>Προσθήκη στο {c.start_time}</Text>
        <Text style={[typography.subhead, { color: colors.textMuted }]}>
          {weekdayName(c.day)} {dayMonth(c.day)}
          {c.types.length > 0 ? ` · ${c.types.map((t) => t.name).join(", ")}` : ""}
        </Text>
        <Text style={[typography.subhead, styles.semibold, { color: full ? colors.warning : colors.text }]}>
          {full ? "Γεμάτο" : free === 1 ? "1 ελεύθερη θέση" : `${free} ελεύθερες θέσεις`}
        </Text>
      </View>
      <TextField
        label="Αναζήτηση μέλους"
        placeholder="Όνομα"
        value={q}
        onChangeText={setQ}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />

      <Section>
        {shown.length === 0 ? (
          <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
            Κανένα μέλος δεν ταιριάζει.
          </Text>
        ) : (
          shown.map((m, i) => {
            const expanded = open === m.user_id && !full;
            return (
              <Animated.View key={m.user_id} layout={SETTLE}>
                {i > 0 && <Divider />}
                <View style={styles.row}>
                  <View style={muted(m) && styles.faded}>
                    <Avatar first={m.first_name} last={m.last_name} size={40} />
                  </View>
                  <View style={styles.grow}>
                    <Text style={[typography.headline, { color: muted(m) ? colors.textMuted : colors.text }]}>
                      {m.member_name}
                    </Text>
                    <Text
                      style={[
                        typography.footnote,
                        m.status === "owes" && styles.semibold,
                        { color: m.status === "owes" ? colors.warning : colors.textMuted },
                      ]}
                    >
                      {standing(m)}
                    </Text>
                  </View>
                  {action(m)}
                </View>
                {expanded && (
                  <Animated.View
                    entering={FadeIn.duration(150).easing(EASE_OUT_FN)}
                    exiting={FadeOut.duration(100)}
                    style={[styles.panel, { backgroundColor: colors.groupedBackground }]}
                  >
                    {panel(m)}
                  </Animated.View>
                )}
                {taken?.user === m.user_id && (
                  <Animated.View entering={FadeIn.duration(200)} style={styles.taken}>
                    <Text style={[typography.footnote, styles.semibold, { color: colors.text }]}>
                      Εισπράχθηκαν {euros(taken.cents)}
                    </Text>
                    <TextLink
                      label="Αναίρεση"
                      disabled={pending}
                      onPress={() =>
                        // Back to owed; the booking stays.
                        act(taken.user, () =>
                          api(`/api/admin/memberships/${taken.membership}`, {
                            method: "PATCH",
                            body: { paid: false },
                          }),
                        )
                      }
                    />
                  </Animated.View>
                )}
                {acting === m.user_id && error && (
                  <Text
                    selectable
                    accessibilityRole="alert"
                    style={[typography.footnote, styles.error, { color: colors.destructive }]}
                  >
                    {error}
                  </Text>
                )}
              </Animated.View>
            );
          })
        )}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl * 2 },
  head: { gap: 2 },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  grow: { flex: 1, gap: 2 },
  faded: { opacity: 0.45 },
  semibold: { fontWeight: "600" },
  bold: { fontWeight: "700" },
  panel: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  error: { fontWeight: "600", paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  taken: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
});
