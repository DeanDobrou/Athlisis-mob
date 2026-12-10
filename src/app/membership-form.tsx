import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { DateField } from "@/components/date-field";
import { FormHeader, FormMessage, ROOM_FOR_BUTTON, SettingsForm } from "@/components/form-screen";
import { LoadingView } from "@/components/loading-view";
import { PlanPicker } from "@/components/plan-picker";
import { Divider, LinkRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { Segmented } from "@/components/segmented";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { showToast } from "@/components/toast";
import { useAction, useGoBack } from "@/lib/action";
import { useAdminData } from "@/lib/admin";
import { api, sitePage } from "@/lib/api";
import type { AdminMembers, MemberCard, PaymentMethod, Plan } from "@/lib/contract";
import { addDays, longDate, today } from "@/lib/dates";
import { newPayment, PAYMENT_METHODS, periodEnd, type PayChoice } from "@/lib/memberships";
import { memberMatches } from "@/lib/search";
import { spacing, typography, useColors } from "@/lib/theme";

type Params = { member?: string; plan?: string; starts?: string };

const METHODS = Object.keys(PAYMENT_METHODS) as PaymentMethod[];
const STATUSES = [
  { key: "active", label: "Ενεργή" },
  { key: "inactive", label: "Ανενεργή" },
] as const;

/** Cents as the form field writes them, 6000 as 60,00. */
const amountText = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

const TITLE = "Νέα συνδρομή";

/**
 * A new membership, as a modal over the tabs: for `member` when the screen that
 * opened it knows who (a member's card, Ανανέωση, with its `plan` and `starts`),
 * otherwise the member is picked first.
 */
export default function MembershipFormScreen() {
  const params = useLocalSearchParams<Params>();
  const [memberId, setMemberId] = useState(params.member ?? null);
  if (!memberId) return <MemberPicker onPick={setMemberId} />;
  return (
    <Loader
      memberId={memberId}
      plan={params.plan}
      starts={params.starts}
      onChangeMember={params.member ? undefined : () => setMemberId(null)}
    />
  );
}

function MemberPicker({ onPick }: { onPick: (id: string) => void }) {
  const colors = useColors();
  const [q, setQ] = useState("");
  const { data, error, refresh } = useAdminData<AdminMembers>("/api/admin/members");
  const shown = data?.members.filter(memberMatches(q));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <FormHeader title={TITLE} />
      <TextField
        label="Μέλος"
        placeholder="Όνομα ή email"
        value={q}
        onChangeText={setQ}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />
      {!shown ? (
        <LoadingView error={error} onRetry={() => void refresh()} />
      ) : (
        <Section>
          {shown.length === 0 ? (
            <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
              Κανένα μέλος δεν ταιριάζει.
            </Text>
          ) : (
            shown.map((m, i) => (
              <View key={m.id}>
                {i > 0 && <Divider />}
                <LinkRow onPress={() => onPick(m.id)}>
                  <Avatar first={m.first_name} last={m.last_name} size={36} />
                  <Text style={[typography.body, styles.grow, { color: colors.text }]}>
                    {m.first_name} {m.last_name}
                  </Text>
                </LinkRow>
              </View>
            ))
          )}
        </Section>
      )}
    </ScrollView>
  );
}

function Loader({
  memberId,
  plan,
  starts,
  onChangeMember,
}: {
  memberId: string;
  plan?: string;
  starts?: string;
  onChangeMember?: () => void;
}) {
  const card = useAdminData<MemberCard>(`/api/admin/members/${memberId}`);
  const plans = useAdminData<{ plans: Plan[] }>("/api/admin/plans");
  const noPlans = plans.data?.plans.length === 0;
  // An empty list a failed refresh left behind may be out of date (say, a plan just made on
  // the site), so the error and its retry show instead.
  if (noPlans && !plans.error) return <NoPlans />;
  if (!noPlans && card.data && plans.data) {
    return (
      <MembershipForm
        card={card.data}
        plans={plans.data.plans}
        plan={plan}
        starts={starts}
        onChangeMember={onChangeMember}
      />
    );
  }
  return (
    <>
      <FormHeader title={TITLE} />
      <LoadingView
        error={card.error ?? plans.error}
        onRetry={() => {
          void card.refresh();
          void plans.refresh();
        }}
      />
    </>
  );
}

/**
 * No plan to sell yet. Plans are made on the site; coming back to the app
 * fetches them again, so the form opens once there is one.
 */
function NoPlans() {
  const colors = useColors();
  return (
    <>
      <FormHeader title={TITLE} />
      <View style={styles.noPlans}>
        <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>
          Δεν υπάρχει κανένα πακέτο ακόμα. Πρόσθεσε πρώτα ένα πακέτο για να καταχωρίσεις συνδρομή.
        </Text>
        <TextLink
          label="Νέο πακέτο στον ιστότοπο"
          onPress={() => void Linking.openURL(sitePage("/plans/create"))}
        />
      </View>
    </>
  );
}

/**
 * The plan, its start and price, how it is paid, and its status. The overlap
 * refusal shows under the start date, the price's under the price.
 */
function MembershipForm({
  card: { member, memberships },
  plans,
  plan: givenPlan,
  starts: givenStarts,
  onChangeMember,
}: {
  card: MemberCard;
  plans: Plan[];
  plan?: string;
  starts?: string;
  onChangeMember?: () => void;
}) {
  const colors = useColors();
  const goBack = useGoBack();
  const { pending, error, errorFor, run } = useAction(["starts_on", "amount", "plan_id", "paid_on"]);
  const now = today();
  const firstPlan =
    plans.find((p) => p.id === givenPlan) ??
    plans.find((p) => p.id === memberships[0]?.plan_id) ??
    plans[0];
  const [planId, setPlanId] = useState(firstPlan.id);
  const [starts, setStarts] = useState(givenStarts ?? now);
  const [amount, setAmount] = useState(amountText(firstPlan.price_cents));
  const [pick, setPick] = useState<PayChoice>("today");
  const [payDay, setPayDay] = useState(addDays(now, 7));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [status, setStatus] = useState<"active" | "inactive">("active");

  const plan = plans.find((p) => p.id === planId) ?? firstPlan;
  const ends = periodEnd(starts, plan.billing_interval);
  const free = amount.trim() !== "" && Number(amount.replace(",", ".")) === 0;
  const pay = newPayment(pick, { ends, payDay, free, now });

  function save() {
    void run(async () => {
      await api("/api/admin/memberships", {
        body: {
          user_id: member.id,
          plan_id: plan.id,
          status,
          starts_on: starts,
          amount: amount.trim(),
          method,
          ...pay.fields,
        },
      });
      goBack();
      showToast("Η συνδρομή καταχωρίστηκε.");
    });
  }

  return (
    <SettingsForm bottomOffset={ROOM_FOR_BUTTON}>
      <FormHeader
        title={TITLE}
        pending={pending}
        save={{ onPress: save, disabled: amount.trim() === "" }}
      />

      <Section title="Μέλος">
        <View style={styles.member}>
          <Avatar first={member.first_name} last={member.last_name} size={36} />
          <View style={styles.grow}>
            <Text style={[typography.headline, { color: colors.text }]}>
              {member.first_name} {member.last_name}
            </Text>
            {member.covering && (
              <Text style={[typography.footnote, { color: colors.textMuted }]}>
                Τωρινή: {member.covering.plan_name}
                {member.covering.ends_on ? `, ως ${longDate(member.covering.ends_on)}` : ""}
              </Text>
            )}
          </View>
          {onChangeMember && <TextLink label="Αλλαγή" onPress={onChangeMember} />}
        </View>
      </Section>

      <Section>
        <PlanPicker
          plans={plans}
          chosen={plan.id}
          name={plan.name}
          onPick={(id) => {
            setPlanId(id);
            setAmount(amountText(plans.find((p) => p.id === id)?.price_cents ?? 0));
          }}
        />
      </Section>

      <View style={styles.block}>
        <DateField label="Έναρξη" value={starts} onChange={setStarts} error={errorFor("starts_on")} />
        <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
          {ends ? `Λήγει ${longDate(ends)}.` : "Χωρίς ημερομηνία λήξης."}
        </Text>
      </View>

      <TextField
        label="Τιμή (€)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        error={errorFor("amount")}
      />

      {!free && (
        <View style={styles.block}>
          <SectionTitle>Πληρωμή</SectionTitle>
          <Section>
            {pay.choices.map((c, i) => (
              <View key={c.key}>
                {i > 0 && <Divider />}
                <Choice label={c.label} on={pay.chosen === c.key} onPick={() => setPick(c.key)} />
              </View>
            ))}
          </Section>
          {pay.chosen === "date" && (
            <DateField
              label="Θα πληρώσει στις"
              value={payDay}
              onChange={setPayDay}
              min={pay.firstPayDay}
              error={errorFor("paid_on")}
            />
          )}
          {pay.chosen !== "unpaid" && (
            <Segmented
              options={METHODS.map((key) => PAYMENT_METHODS[key])}
              selected={METHODS.indexOf(method)}
              onChange={(i) => setMethod(METHODS[i])}
            />
          )}
        </View>
      )}

      <View style={styles.block}>
        <SectionTitle>Κατάσταση</SectionTitle>
        <Segmented
          options={STATUSES.map((s) => s.label)}
          selected={STATUSES.findIndex((s) => s.key === status)}
          onChange={(i) => setStatus(STATUSES[i].key)}
        />
        <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
          {status === "active"
            ? "Καλύπτει τις μέρες της περιόδου."
            : "Δεν καλύπτει καμία μέρα. Χρήσιμο για παύση."}
        </Text>
      </View>
      <FormMessage error={error ?? errorFor("plan_id")} />
    </SettingsForm>
  );
}

/** One of the payment choices, ticked when chosen. */
function Choice({ label, on, onPick }: { label: string; on: boolean; onPick: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPick}
      style={({ pressed }) => [styles.choice, pressed && { backgroundColor: colors.accent }]}
    >
      <Text style={[typography.body, styles.grow, { color: colors.text }]}>{label}</Text>
      {on && (
        <SymbolView
          name={{ ios: "checkmark", android: "check", web: "check" }}
          size={16}
          tintColor={colors.primary}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl * 2 },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  noPlans: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  center: { textAlign: "center" },
  grow: { flex: 1, gap: 2 },
  block: { gap: spacing.sm },
  note: { paddingHorizontal: spacing.lg, lineHeight: 18 },
  member: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
