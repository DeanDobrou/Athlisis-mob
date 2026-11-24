import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { showActionSheet } from "@/components/action-sheet";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { DateField } from "@/components/date-field";
import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { Divider, LinkRow, ValueRow } from "@/components/rows";
import { Section } from "@/components/section";
import { Segmented } from "@/components/segmented";
import { TextLink } from "@/components/text-link";
import { showToast } from "@/components/toast";
import { useAction, useGoBack } from "@/lib/action";
import { refreshAdminScreen, useAdminData } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import type { MembershipSheet, PaymentMethod, Plan } from "@/lib/contract";
import { addDays, longDate, shortDate, today } from "@/lib/dates";
import {
  BILLING_INTERVALS,
  euros,
  payment,
  PAYMENT_METHODS,
  preview,
  priceText,
  stateBadge,
} from "@/lib/memberships";
import { useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

const METHODS = Object.keys(PAYMENT_METHODS) as PaymentMethod[];
const STATUSES = [
  { key: "active", label: "Ενεργή" },
  { key: "inactive", label: "Ανενεργή" },
] as const;

function period(start: string, end: string | null): string {
  if (end === null) return `από ${shortDate(start)}`;
  return start.slice(0, 4) === end.slice(0, 4)
    ? `${shortDate(start)} – ${shortDate(end)}`
    : `${longDate(start)} – ${longDate(end)}`;
}

/** The Συνδρομή sheet, over any admin tab: one membership, `id` in the address. */
export default function MembershipScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { data, error, refresh } = useAdminData<MembershipSheet>(`/api/admin/memberships/${id}`);
  if (data) return <Sheet sheet={data} refresh={refresh} />;

  return (
    <View style={styles.waiting}>
      <Stack.Screen
        options={{ headerLeft: () => <HeaderButton kind="cancel" onPress={() => router.back()} /> }}
      />
      {error ? (
        <>
          <Text selectable style={[typography.body, styles.center, { color: colors.textMuted }]}>
            {error}
          </Text>
          <TextLink label="Δοκίμασε ξανά" onPress={() => void refresh()} />
        </>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}

/**
 * Collect with a payment method, or set a later pay date; switch the plan
 * before it is paid, or the status, and save with ✓; delete an unpaid one. A
 * plan or status picked here goes along with a collect or a pay date.
 * Collecting and a pay date close the sheet with Αναίρεση on a toast.
 */
function Sheet({
  sheet: { membership: m, plans },
  refresh,
}: {
  sheet: MembershipSheet;
  refresh: () => Promise<void>;
}) {
  const colors = useColors();
  const goBack = useGoBack();
  const me = useSchedule().profile;
  const { pending, error, run } = useAction();
  const scroll = useRef<ScrollView>(null);
  // A refusal shows above the card, out of sight from the rows below it.
  useEffect(() => {
    if (error) scroll.current?.scrollTo({ y: 0 });
  }, [error]);
  // Null keeps what the membership has.
  const [planId, setPlanId] = useState<string | null>(null);
  const [status, setStatus] = useState<"active" | "inactive" | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  // The day being picked under "Άλλη ημερομηνία".
  const [payDay, setPayDay] = useState<string | null>(null);

  const now = today();
  const pay = payment(m, now);
  // Paid, a new plan would rewrite what was taken; that stays on the web, where the amount shows.
  const canSwitchPlan = pay !== "paid";
  const changes = {
    ...(canSwitchPlan && planId !== null && planId !== m.plan_id && { plan_id: planId }),
    ...(status !== null && status !== m.status && { status }),
  };
  const changed = Object.keys(changes).length > 0;
  const { planName, amount, ends, visits, ofVisits } = preview(m, plans, changes.plan_id);
  const paidWith = method ?? m.method;
  const path = `/api/admin/memberships/${m.id}`;

  function patch(body: object, done: () => void) {
    void run(async () => {
      await api(path, { method: "PATCH", body: { ...changes, ...body } });
      done();
    });
  }

  /** Closes with `text` and an Αναίρεση that puts every field back as the sheet opened with it. */
  function closeWithUndo(text: string) {
    goBack();
    showToast(text, () => {
      const back = {
        plan_id: m.plan_id,
        status: m.status,
        starts_on: m.starts_on,
        method: m.method,
        amount: (m.amount_cents / 100).toFixed(2),
        // Only a collect or a pay date gets here, so it was owed or due later.
        ...(m.paid_on ? { paid_on: m.paid_on } : { paid: false }),
      };
      api(path, { method: "PATCH", body: back }).then(refreshAdminScreen, (e: unknown) =>
        showToast(errorMessage(e)),
      );
    });
  }

  const collect = () =>
    patch({ paid: true, method: paidWith }, () =>
      closeWithUndo(amount > 0 ? `Εισπράχθηκαν ${euros(amount)}.` : "Καταχωρίστηκε ως δωρεάν."),
    );
  const payOn = (day: string) =>
    patch({ paid_on: day }, () => closeWithUndo(`Θα πληρώσει στις ${shortDate(day)}.`));

  function askLater() {
    const end = ends !== null && ends > now ? ends : null;
    if (!end) return setPayDay(addDays(now, 7));
    showActionSheet({
      title: "Πότε θα πληρώσει;",
      actions: [
        { label: `Στη λήξη, ${shortDate(end)}`, onPress: () => payOn(end) },
        { label: "Άλλη ημερομηνία", onPress: () => setPayDay(end) },
      ],
    });
  }

  function askDelete() {
    const held = m.bookings_held;
    const bookings =
      held === 0
        ? ""
        : held === 1
          ? " Ακυρώνεται μαζί και η κράτησή της."
          : ` Ακυρώνονται μαζί και οι ${held} κρατήσεις της.`;
    Alert.alert(`Διαγραφή οφειλής ${euros(m.amount_cents)};`, `${m.member_name}.${bookings}`, [
      { text: "Πίσω", style: "cancel" },
      {
        text: "Διαγραφή",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            await api(path, { method: "DELETE" });
            goBack();
            showToast("Η οφειλή διαγράφηκε.");
          }),
      },
    ]);
  }

  const booking = m.first_booking;
  // Set whenever the money is not owed.
  const paidOn = m.paid_on ?? now;
  const by = m.recorded_by_name
    ? ` · από ${m.recorded_by === me?.id ? "εσένα" : m.recorded_by_name}`
    : "";
  const note = {
    owed:
      (booking
        ? `Άνοιξε με την κράτηση της ${shortDate(booking.day)} στις ${booking.start_time}.`
        : `Οφείλει ${euros(m.amount_cents)}.`) +
      (m.status === "active" ? " Μέχρι να πληρωθεί, δεν κλείνει νέες θέσεις." : ""),
    scheduled: `Θα πληρώσει στις ${shortDate(paidOn)}.`,
    paid:
      m.amount_cents === 0
        ? "Δωρεάν."
        : `Πληρώθηκε ${paidOn === now ? "σήμερα" : longDate(paidOn)} · ${euros(m.amount_cents)} · ${
            PAYMENT_METHODS[m.method]
          }${by}.`,
  }[pay];

  return (
    <ScrollView
      ref={scroll}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <Stack.Screen
        options={{
          // Picked something, or a request is out: only ✕ closes it.
          gestureEnabled: !changed && payDay === null && !pending,
          headerLeft: () => (
            <HeaderButton kind="cancel" onPress={() => router.back()} disabled={pending} />
          ),
          headerRight: () => (
            <HeaderButton
              kind="save"
              onPress={() => patch({}, goBack)}
              disabled={!changed}
              pending={pending}
            />
          ),
        }}
      />
      <FormMessage error={error} />

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.head}>
          <View style={styles.grow}>
            <Text style={[typography.title, { color: colors.text }]}>{m.member_name}</Text>
            <Text style={[typography.subhead, { color: colors.textMuted }]}>
              {planName} · {period(m.starts_on, ends)}
            </Text>
          </View>
          <Badge {...stateBadge(m)} />
        </View>
        <Text style={[typography.subhead, styles.note, { color: colors.text }]}>{note}</Text>
        {pay !== "paid" && (
          <>
            {/* Switched to a free plan, there is no money to take or wait for. */}
            {amount > 0 && (
              <Segmented
                options={METHODS.map((key) => PAYMENT_METHODS[key])}
                selected={Math.max(0, METHODS.indexOf(paidWith))}
                onChange={(i) => setMethod(METHODS[i])}
              />
            )}
            <Button
              tone="warning"
              label={amount > 0 ? `Εισπράχθηκαν ${euros(amount)}` : "Καταχώριση ως δωρεάν"}
              onPress={collect}
              disabled={pending}
            />
            {amount > 0 && pay === "scheduled" && (
              <TextLink
                label="Δεν πλήρωσε"
                onPress={() => patch({ paid: false }, refresh)}
                disabled={pending}
              />
            )}
            {amount > 0 && pay === "owed" && (
              <PayLater
                day={payDay}
                onAsk={askLater}
                onDay={setPayDay}
                onConfirm={payOn}
                min={addDays(now, 1)}
                disabled={pending}
              />
            )}
          </>
        )}
      </View>

      <View style={styles.block}>
        <Section title="Περίοδος">
          <ValueRow label="Μέλος" value={m.member_name} />
          <Divider />
          {canSwitchPlan ? (
            <PlanPicker
              plans={plans}
              chosen={changes.plan_id ?? m.plan_id}
              name={planName}
              onPick={setPlanId}
            />
          ) : (
            <ValueRow label="Πακέτο" value={planName} />
          )}
          <Divider />
          <ValueRow label="Έναρξη" value={longDate(m.starts_on)} />
          <Divider />
          <ValueRow label="Λήξη" value={ends ? longDate(ends) : "Χωρίς λήξη"} />
          <Divider />
          <ValueRow
            label="Επισκέψεις"
            value={ofVisits === null ? "Απεριόριστες" : `${visits ?? ofVisits} από ${ofVisits}`}
          />
        </Section>
        {pay === "owed" && booking && (
          <Footnote>
            Η κράτηση άνοιξε το πακέτο που είχε τελευταία. Αν θέλει άλλο, άλλαξέ το εδώ πριν
            την είσπραξη· η λήξη βγαίνει από το πακέτο.
          </Footnote>
        )}
      </View>

      <Section title="Κατάσταση">
        <View style={styles.inset}>
          <Segmented
            options={STATUSES.map((x) => x.label)}
            selected={STATUSES.findIndex((x) => x.key === (status ?? m.status))}
            onChange={(i) => setStatus(STATUSES[i].key)}
          />
        </View>
      </Section>

      {pay === "owed" && (
        <View style={styles.block}>
          <Section>
            <LinkRow label="Διαγραφή οφειλής" onPress={askDelete} destructive />
          </Section>
          <Footnote>
            Για οφειλή που δεν θα πληρωθεί. Ακυρώνει και τις κρατήσεις της που δεν έγιναν ακόμα.
          </Footnote>
        </View>
      )}
      {pay === "paid" && m.amount_cents > 0 && (
        <Footnote>
          Μια πληρωμένη συνδρομή δεν διαγράφεται: είναι η μόνη απόδειξη της πληρωμής. Αν
          χρειάζεται, κάν’ την ανενεργή.
        </Footnote>
      )}
    </ScrollView>
  );
}

/** "Θα πληρώσει αργότερα", then, for "Άλλη ημερομηνία", a date and its confirm. */
function PayLater({
  day,
  onAsk,
  onDay,
  onConfirm,
  min,
  disabled,
}: {
  day: string | null;
  onAsk: () => void;
  onDay: (day: string) => void;
  onConfirm: (day: string) => void;
  min: string;
  disabled: boolean;
}) {
  if (day === null) {
    return <TextLink label="Θα πληρώσει αργότερα" onPress={onAsk} disabled={disabled} />;
  }
  return (
    <>
      <DateField label="Θα πληρώσει στις" value={day} onChange={onDay} min={min} />
      <Button
        tone="plain"
        label={`Θα πληρώσει στις ${shortDate(day)}`}
        onPress={() => onConfirm(day)}
        disabled={disabled}
      />
    </>
  );
}

/** The Πακέτο row, opening the plans to pick from with their prices. */
function PlanPicker({
  plans,
  chosen,
  name,
  onPick,
}: {
  plans: Plan[];
  chosen: string;
  name: string;
  onPick: (id: string) => void;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Πακέτο, ${name}`}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accent }]}
      >
        <Text style={[typography.body, { color: colors.text }]}>Πακέτο</Text>
        <Text style={[typography.body, styles.value, styles.semibold, { color: colors.text }]}>
          {name}
        </Text>
        <SymbolView
          name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
          size={14}
          tintColor={colors.textMuted}
          style={open && styles.flipped}
        />
      </Pressable>
      {open &&
        plans.map((p) => (
          <View key={p.id}>
            <Divider />
            <PlanOption
              plan={p}
              on={p.id === chosen}
              onPick={() => {
                onPick(p.id);
                setOpen(false);
              }}
            />
          </View>
        ))}
    </>
  );
}

function PlanOption({ plan, on, onPick }: { plan: Plan; on: boolean; onPick: () => void }) {
  const colors = useColors();
  const visits = plan.visits === null ? "απεριόριστες" : `${plan.visits} επισκέψεις`;
  const detail = `${BILLING_INTERVALS[plan.billing_interval]} · ${visits}${
    plan.billing_interval === "one_time" ? ", χωρίς λήξη" : ""
  }`;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPick}
      style={({ pressed }) => [
        styles.row,
        styles.option,
        { backgroundColor: pressed ? colors.accent : colors.groupedBackground },
      ]}
    >
      <View style={[styles.radio, { borderColor: on ? colors.primary : colors.textMuted }]}>
        {on && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
      </View>
      <View style={styles.grow}>
        <Text style={[typography.body, on && styles.semibold, { color: colors.text }]}>
          {plan.name}
        </Text>
        <Text style={[typography.footnote, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      <Text style={[typography.subhead, styles.semibold, { color: colors.text }]}>
        {priceText(plan.price_cents)}
      </Text>
    </Pressable>
  );
}

function Footnote({ children }: { children: string | string[] }) {
  const colors = useColors();
  return (
    <Text style={[typography.footnote, styles.footnote, { color: colors.textMuted }]}>{children}</Text>
  );
}

const styles = StyleSheet.create({
  waiting: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  center: { textAlign: "center" },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xl * 2 },
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: 14, borderCurve: "continuous" },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  grow: { flex: 1, gap: 2 },
  note: { lineHeight: 21 },
  block: { gap: spacing.sm },
  // rows.tsx's row, for the Πακέτο row and the plans it opens.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  value: { flex: 1, textAlign: "right" },
  semibold: { fontWeight: "600" },
  flipped: { transform: [{ rotate: "180deg" }] },
  option: { paddingLeft: spacing.xl },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  inset: { padding: spacing.md },
  footnote: { paddingHorizontal: spacing.lg, lineHeight: 18 },
});
