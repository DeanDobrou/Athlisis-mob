import type { BadgeTone } from "@/components/badge";
import type {
  AdminMember,
  AdminMembership,
  Membership,
  MembershipDetail,
  MembershipState,
  PaymentMethod,
  Plan,
} from "@/lib/contract";
import { addDays, longDate, shortDate } from "@/lib/dates";

const money = new Intl.NumberFormat("el-GR", { style: "currency", currency: "EUR" });

export const euros = (cents: number) => money.format(cents / 100);

export const priceText = (cents: number) => (cents === 0 ? "Δωρεάν" : euros(cents));

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  cash: "Μετρητά",
  pos_terminal: "Κάρτα",
  other: "Άλλο",
};

export const BILLING_INTERVALS: Record<Plan["billing_interval"], string> = {
  monthly: "Μηνιαίο",
  yearly: "Ετήσιο",
  one_time: "Εφάπαξ",
};

/** Within this many days, or visits, a membership shows as running out. */
const ENDING_DAYS = 7;
const ENDING_VISITS = 2;

const daysUntil = (day: string, now: string) =>
  Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${now}T00:00:00Z`)) / 86_400_000);

/** Over: a period that has ended, or a pack with no end date and no visits left. */
const isOver = (m: Membership, now: string) =>
  m.ends_on !== null ? m.ends_on < now : m.visits_remaining === 0;

/**
 * The member's memberships as the account screens group them: running now
 * (the soonest to end first), starting later, and ended but still owed. The
 * server sends nothing else; ended paid ones come from the history instead.
 */
export function groupMemberships(list: Membership[], now: string) {
  return {
    current: list
      .filter((m) => m.starts_on <= now && !isOver(m, now))
      .sort((a, b) => (a.ends_on ?? "9999").localeCompare(b.ends_on ?? "9999")),
    upcoming: list
      .filter((m) => m.starts_on > now)
      .sort((a, b) => a.starts_on.localeCompare(b.starts_on)),
    unpaidPast: list.filter((m) => m.starts_on <= now && isOver(m, now)),
    owedCents: list.reduce((sum, m) => sum + (m.owed_cents ?? 0), 0),
  };
}

/** How a running membership stands, in one line, and whether it is running out. */
export function standing(m: Membership, now: string): { text: string; ending: boolean } {
  const days = m.ends_on === null ? null : daysUntil(m.ends_on, now);
  const soon = days !== null && days <= ENDING_DAYS;
  const end =
    m.ends_on === null || days === null
      ? null
      : days === 0
        ? "λήγει σήμερα"
        : soon
          ? `λήγει σε ${days} ${days === 1 ? "μέρα" : "μέρες"}`
          : `έως ${longDate(m.ends_on)}`;

  if (m.visits_remaining !== null) {
    const n = m.visits_remaining;
    const visits = n === 0 ? "Χωρίς άλλες επισκέψεις" : `${n} ${n === 1 ? "επίσκεψη" : "επισκέψεις"} ακόμη`;
    return { text: end ? `${visits} · ${end}` : visits, ending: soon || n <= ENDING_VISITS };
  }
  if (end === null) return { text: "Χωρίς λήξη", ending: false };
  return { text: soon ? end[0].toUpperCase() + end.slice(1) : `Ενεργή ${end}`, ending: soon };
}

const BADGES: Record<Exclude<MembershipState, "upcoming">, { label: string; tone: BadgeTone }> = {
  active: { label: "Ενεργή", tone: "primary" },
  unpaid: { label: "Ανεξόφλητη", tone: "warning" },
  scheduled: { label: "Προγραμματισμένη", tone: "outline" },
  completed: { label: "Ολοκληρωμένη", tone: "neutral" },
  inactive: { label: "Ανενεργή", tone: "muted" },
};

export function stateBadge(m: { state: MembershipState; starts_on: string }) {
  return m.state === "upcoming"
    ? { label: `Ξεκινά ${shortDate(m.starts_on)}`, tone: "outline" as const }
    : BADGES[m.state];
}

export function periodEnd(start: string, interval: Plan["billing_interval"]): string | null {
  if (interval === "one_time") return null;
  const [year, month, day] = start.split("-").map(Number);
  const target = month - 1 + (interval === "monthly" ? 1 : 12);
  const lastDay = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, target, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function payment(m: { paid_on: string | null }, now: string): "owed" | "scheduled" | "paid" {
  return m.paid_on === null ? "owed" : m.paid_on > now ? "scheduled" : "paid";
}

export function preview(m: MembershipDetail, plans: Plan[], planId?: string) {
  const plan = planId === m.plan_id ? undefined : plans.find((p) => p.id === planId);
  if (!plan) {
    return {
      planName: m.plan_name,
      amount: m.amount_cents,
      ends: m.ends_on,
      visits: m.visits_remaining,
      ofVisits: m.plan_visits,
    };
  }
  return {
    planName: plan.name,
    amount: plan.price_cents,
    ends: periodEnd(m.starts_on, plan.billing_interval),
    visits: plan.visits === null ? null : Math.max(0, plan.visits - m.bookings_held),
    ofVisits: plan.visits,
  };
}

/**
 * A member's coverage in one line, as the Μέλη list shows it: a debt first, in
 * amber (`owes`), then what covers them today, then what they last had.
 */
export function memberLine(
  m: Pick<AdminMember, "owed" | "covering" | "last_plan">,
  now: string,
): { text: string; owes: boolean } {
  if (m.owed) {
    const since = m.owed.starts_on === now ? "σήμερα" : shortDate(m.owed.starts_on);
    return { text: `Οφείλει ${euros(m.owed.amount_cents)} · από ${since}`, owes: true };
  }
  if (m.covering) {
    const n = m.covering.visits_remaining;
    const left =
      n !== null
        ? `${n} ${n === 1 ? "επίσκεψη" : "επισκέψεις"} ακόμα`
        : m.covering.ends_on
          ? `ως ${shortDate(m.covering.ends_on)}`
          : "χωρίς λήξη";
    return { text: `${m.covering.plan_name} · ${left}`, owes: false };
  }
  if (m.last_plan) {
    return { text: `Χωρίς κάλυψη · τελευταίο: ${m.last_plan.plan_name}`, owes: false };
  }
  return { text: "Δεν είχε ποτέ συνδρομή", owes: false };
}

/**
 * What a membership cost and how it stands, by the server's own state: free,
 * owed (or only unpaid, once inactive), due on a later day, or paid and how.
 */
export function moneyLine(m: AdminMembership): string {
  const amount = euros(m.amount_cents);
  if (m.amount_cents === 0) return "Δωρεάν";
  if (m.paid_on === null) return m.state === "inactive" ? `${amount} · απλήρωτη` : `Οφείλει ${amount}`;
  const how = m.state === "scheduled" ? "θα πληρώσει" : PAYMENT_METHODS[m.method];
  return `${amount} · ${how} ${shortDate(m.paid_on)}`;
}

/**
 * Which of a member's memberships their card shows: everything not over or
 * inactive, and the latest that is, for context. `rest` is how many are left
 * for the history. The server sends them newest first, and the order holds.
 */
export function cardMemberships(list: AdminMembership[]) {
  const over = (m: AdminMembership) => m.state === "completed" || m.state === "inactive";
  const latestOver = list.find(over);
  const shown = list.filter((m) => !over(m) || m === latestOver);
  return { shown, rest: list.length - shown.length };
}

/**
 * A Συνδρομές row's line and button: a debt to collect, under Λήγουν the end
 * to renew from, otherwise the money with no button. `warn` lines are amber.
 */
export function listLine(
  m: AdminMembership,
  renewing: boolean,
  now: string,
): { text: string; warn: boolean; action: "collect" | "renew" | null } {
  if (m.state === "unpaid") return { text: `Οφείλει ${euros(m.amount_cents)}`, warn: true, action: "collect" };
  if (!renewing) return { text: moneyLine(m), warn: false, action: null };
  const n = m.visits_remaining;
  const text = m.ends_on
    ? `${m.ends_on < now ? "Έληξε" : "Λήγει"} ${shortDate(m.ends_on)}`
    : n === 0
      ? "Τελείωσαν οι επισκέψεις"
      : `${n} ${n === 1 ? "επίσκεψη" : "επισκέψεις"} ακόμα`;
  return { text, warn: true, action: "renew" };
}

/** How a new membership is paid, as its form offers it. */
export type PayChoice = "today" | "end" | "date" | "unpaid";

/**
 * A new membership's payment, as its form offers and sends it: the `choices`,
 * the one in force for the `pick`, the `fields` to send (collected today, a
 * later pay date, or nothing, which leaves it owed) and the first day a pay
 * date may be. A pay date must be after today, or it would read as money
 * already taken: so paying at the end is offered only for an end still to
 * come, a pick no longer offered falls back to owed, and so does a day picked
 * that is not after today. A free one is stored paid either way.
 */
export function newPayment(
  pick: PayChoice,
  { ends, payDay, free, now }: { ends: string | null; payDay: string; free: boolean; now: string },
) {
  const endLater = ends !== null && ends > now ? ends : null;
  const choices: { key: PayChoice; label: string }[] = [
    { key: "today", label: "Πληρώθηκε σήμερα" },
    ...(endLater ? [{ key: "end" as const, label: `Θα πληρώσει στη λήξη, ${longDate(endLater)}` }] : []),
    { key: "date", label: "Άλλη ημερομηνία" },
    { key: "unpaid", label: "Ανεξόφλητη" },
  ];
  const chosen = choices.some((c) => c.key === pick) ? pick : "unpaid";
  const later = chosen === "end" ? endLater : chosen === "date" && payDay > now ? payDay : null;
  const fields: { paid: true } | { paid_on: string } | Record<string, never> =
    free || chosen === "today" ? { paid: true } : later ? { paid_on: later } : {};
  return { choices, chosen, fields, firstPayDay: addDays(now, 1) };
}
