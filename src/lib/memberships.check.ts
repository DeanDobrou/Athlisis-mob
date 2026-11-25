import {
  cardMemberships,
  groupMemberships,
  listLine,
  memberLine,
  moneyLine,
  newPayment,
  payment,
  periodEnd,
  preview,
  standing,
  stateBadge,
  type PayChoice,
} from "@/lib/memberships";
import type { Membership, MembershipDetail, Plan } from "@/lib/contract";

const check = (ok: boolean, message: string) => {
  if (!ok) throw new Error(message);
};

const now = "2026-10-13";
const m = (extra: Partial<Membership>): Membership => ({
  id: "1",
  plan_name: "Unlimited",
  starts_on: "2026-10-01",
  ends_on: "2026-11-01",
  visits_remaining: null,
  owed_cents: null,
  ...extra,
});

const groups = groupMemberships(
  [
    m({ id: "pack", ends_on: null, visits_remaining: 6 }),
    m({ id: "month", ends_on: "2026-10-31" }),
    m({ id: "next", starts_on: "2026-11-01", ends_on: "2026-12-01", owed_cents: 5000 }),
    m({ id: "old", starts_on: "2026-08-01", ends_on: "2026-09-01", owed_cents: 4000 }),
    m({ id: "empty pack", starts_on: "2026-09-01", ends_on: null, visits_remaining: 0, owed_cents: 2000 }),
  ],
  now,
);
check(groups.current.map((x) => x.id).join() === "month,pack", "running now, the soonest to end first");
check(groups.upcoming.map((x) => x.id).join() === "next", "starting later");
check(groups.unpaidPast.map((x) => x.id).join() === "old,empty pack", "ended but still owed");
check(groups.owedCents === 11000, "every debt adds up");

check(standing(m({ ends_on: "2026-10-31" }), now).text === "Ενεργή έως 31/10/2026", "a period with time to go");
const soon = standing(m({ ends_on: "2026-10-18" }), now);
check(soon.text === "Λήγει σε 5 μέρες" && soon.ending, "a period ending within a week");
check(standing(m({ ends_on: "2026-10-13" }), now).text === "Λήγει σήμερα", "a period ending today");
const pack = standing(m({ ends_on: null, visits_remaining: 2 }), now);
check(pack.text === "2 επισκέψεις ακόμη" && pack.ending, "a pack with two visits left");
check(!standing(m({ ends_on: null, visits_remaining: 6 }), now).ending, "a pack with plenty left");
check(standing(m({ ends_on: null }), now).text === "Χωρίς λήξη", "open-ended and unlimited");

check(periodEnd("2026-10-19", "monthly") === "2026-11-19", "a month on, the same date");
check(periodEnd("2026-12-15", "monthly") === "2027-01-15", "a month on, into the next year");
check(periodEnd("2027-01-31", "monthly") === "2027-02-28", "a month on, clamped to February's last day");
check(periodEnd("2028-02-29", "yearly") === "2029-02-28", "a year on from a leap day");
check(periodEnd("2026-10-19", "one_time") === null, "a visit pack has no end");

check(stateBadge({ state: "upcoming", starts_on: "2026-10-27" }).label === "Ξεκινά 27/10", "upcoming names its start");
check(stateBadge({ state: "unpaid", starts_on: "2026-10-01" }).tone === "warning", "unpaid stands out");

check(payment({ paid_on: null }, now) === "owed", "no pay date is owed");
check(payment({ paid_on: "2026-10-30" }, now) === "scheduled", "a later pay date is scheduled");
check(payment({ paid_on: now }, now) === "paid", "paid today is paid");
check(payment({ paid_on: "2026-09-01" }, now) === "paid", "an earlier pay date is paid");

const sheet: MembershipDetail = {
  id: "7",
  plan_id: "month",
  plan_name: "Μηνιαίο",
  member_name: "Μέλος",
  status: "active",
  starts_on: "2026-10-19",
  ends_on: "2026-11-19",
  visits_remaining: null,
  amount_cents: 5000,
  method: "cash",
  paid_on: null,
  state: "unpaid",
  plan_visits: null,
  recorded_by: null,
  recorded_by_name: null,
  bookings_held: 3,
  first_booking: null,
};
const plans: Plan[] = [
  { id: "month", name: "Μηνιαίο", price_cents: 6000, billing_interval: "monthly", visits: null },
  { id: "pack", name: "Πακέτο 10", price_cents: 7000, billing_interval: "one_time", visits: 10 },
  { id: "two", name: "Πακέτο 2", price_cents: 2000, billing_interval: "one_time", visits: 2 },
  { id: "year", name: "Ετήσιο", price_cents: 40000, billing_interval: "yearly", visits: null },
];
const same = preview(sheet, plans);
check(same.amount === 5000 && same.ends === "2026-11-19" && same.planName === "Μηνιαίο", "no new plan keeps what it has");
check(preview(sheet, plans, "month").amount === 5000, "its own plan keeps its amount, not today's price");
const toPack = preview(sheet, plans, "pack");
check(toPack.amount === 7000 && toPack.ends === null, "a pack brings its price and no end date");
check(toPack.visits === 7 && toPack.ofVisits === 10, "a pack's visits less the bookings already on it");
check(preview(sheet, plans, "two").visits === 0, "never fewer than no visits");
check(preview(sheet, plans, "year").ends === "2027-10-19", "a yearly plan ends a year from the same start");

const plain = { owed: null, covering: null, last_plan: null };
const month = { plan_name: "3 per week", starts_on: "2026-10-01", ends_on: "2026-11-01", visits_remaining: null };
check(
  memberLine({ ...plain, owed: { id: "1", amount_cents: 6000, starts_on: now }, covering: month }, now).owes,
  "a debt comes first, even with cover",
);
check(
  memberLine({ ...plain, owed: { id: "1", amount_cents: 6000, starts_on: "2026-10-01" } }, now).text.endsWith("από 1/10"),
  "an older debt says since when",
);
check(memberLine({ ...plain, covering: month }, now).text === "3 per week · ως 1/11", "cover until its end");
check(
  memberLine({ ...plain, covering: { ...month, ends_on: null, visits_remaining: 1 } }, now).text === "3 per week · 1 επίσκεψη ακόμα",
  "a pack counts its visits",
);
check(memberLine({ ...plain, last_plan: { plan_name: "3 per week", starts_on: "2026-01-01" } }, now).text.startsWith("Χωρίς κάλυψη"), "lapsed");
check(memberLine(plain, now).text === "Δεν είχε ποτέ συνδρομή", "never had one");

// A member's card: what still matters, and the latest finished one for context.
const row = (id: string, state: MembershipDetail["state"]): MembershipDetail => ({ ...sheet, id, state });
const onCard = cardMemberships([
  row("next", "upcoming"),
  row("now", "active"),
  row("owed", "unpaid"),
  row("last", "completed"),
  row("older", "completed"),
  row("off", "inactive"),
]);
check(onCard.shown.map((m) => m.id).join() === "next,now,owed,last", "current ones and the latest finished, newest first");
check(onCard.rest === 2, "the rest wait in the history");
check(cardMemberships([]).rest === 0, "nothing to show, nothing left");

check(moneyLine({ ...sheet, amount_cents: 0 }) === "Δωρεάν", "a free one is Δωρεάν");
check(moneyLine({ ...sheet, paid_on: null }).startsWith("Οφείλει"), "an unpaid one is owed");
check(
  moneyLine({ ...sheet, paid_on: null, state: "inactive" }).endsWith("· απλήρωτη"),
  "an inactive unpaid one is not a debt",
);
check(
  moneyLine({ ...sheet, paid_on: "2026-10-30", state: "scheduled" }).endsWith("θα πληρώσει 30/10"),
  "a later pay date",
);
check(
  moneyLine({ ...sheet, paid_on: "2026-10-01", state: "completed" }).endsWith("Μετρητά 1/10"),
  "paid, with how and when",
);

// A new membership's payment, as its form offers and sends it, on 13/10.
const pay = (pick: PayChoice, ends: string | null, { free = false, payDay = "2026-10-20" } = {}) =>
  newPayment(pick, { ends, payDay, free, now });
const sent = (p: ReturnType<typeof pay>) => JSON.stringify(p.fields);
check(sent(pay("today", "2026-11-13")) === JSON.stringify({ paid: true }), "paid today is collected");
check(sent(pay("end", "2026-11-13")) === JSON.stringify({ paid_on: "2026-11-13" }), "paying at a later end sends that day");
const pastEnd = pay("end", "2026-10-01");
check(!pastEnd.choices.some((c) => c.key === "end"), "an end already past is not offered");
check(pastEnd.chosen === "unpaid" && sent(pastEnd) === "{}", "picked before the end moved back, it is owed, never paid");
check(pay("end", now).chosen === "unpaid", "an end today is not offered either");
check(pay("end", null).chosen === "unpaid", "a pack has no end to pay at");
check(sent(pay("date", null)) === JSON.stringify({ paid_on: "2026-10-20" }), "a day picked is sent");
check(sent(pay("date", null, { payDay: now })) === "{}", "a day picked that is not after today leaves it owed");
check(pay("date", null).firstPayDay === "2026-10-14", "the first day to pick is tomorrow");
check(sent(pay("unpaid", "2026-11-13")) === "{}", "unpaid sends nothing");
check(sent(pay("unpaid", null, { free: true })) === JSON.stringify({ paid: true }), "a free one is stored paid either way");

// A Συνδρομές row: its line and its button, on 13/10.
const owedRow = listLine({ ...sheet, state: "unpaid" }, true, now);
check(owedRow.text.startsWith("Οφείλει") && owedRow.action === "collect", "a debt is collected, even under Λήγουν");
const ends = (extra: Partial<MembershipDetail>) => listLine({ ...sheet, state: "active", ...extra }, true, now);
check(ends({ ends_on: "2026-11-01" }).text === "Λήγει 1/11" && ends({}).action === "renew", "under Λήγουν, its end to renew from");
check(ends({ ends_on: "2026-10-10" }).text === "Έληξε 10/10", "an end already past");
check(ends({ ends_on: null, visits_remaining: 2 }).text === "2 επισκέψεις ακόμα", "a pack counts its visits");
check(ends({ ends_on: null, visits_remaining: 0 }).text === "Τελείωσαν οι επισκέψεις", "a used-up pack");
const plainRow = listLine({ ...sheet, state: "active", paid_on: "2026-10-01" }, false, now);
check(plainRow.text.endsWith("Μετρητά 1/10") && !plainRow.warn && plainRow.action === null, "elsewhere the money, no button");
