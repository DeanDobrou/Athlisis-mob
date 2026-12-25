/**
 * What the gym server sends, as this app reads it. Kept by hand in step with
 * the server (crossfit-gym-app): each type names the one it copies, so a
 * change there has one place to land here. Fields the app never reads are
 * left out.
 */

/** lib/class-sessions.ts SessionType. `icon` is missing from a schedule stored before the server sent it. */
export type ClassType = { id: string; name: string; color_hex: string | null; icon?: string | null };

/** A booking that holds a place: lib/bookings.ts HOLDS_A_PLACE. */
export type Booking = { id: string; status: "booked" | "checked_in" | "no_show" };

/** lib/class-sessions.ts MemberClass. */
export type MemberClass = {
  id: string;
  day: string;
  start_time: string;
  end_time: string;
  capacity: number;
  status: "scheduled" | "cancelled";
  is_past: boolean;
  types: ClassType[];
  booked: number;
  my_booking: Booking | null;
};

/** lib/memberships.ts MemberMembership. */
export type Membership = {
  id: string;
  plan_name: string;
  starts_on: string;
  ends_on: string | null;
  visits_remaining: number | null;
  owed_cents: number | null;
};

export type PaymentMethod = "cash" | "pos_terminal" | "other";

export type MembershipState = "active" | "unpaid" | "completed" | "scheduled" | "upcoming" | "inactive";

export type PastMembership = {
  id: string;
  plan_name: string;
  starts_on: string;
  ends_on: string | null;
  amount_cents: number;
  method: PaymentMethod;
  paid_on: string;
};

export type Plan = {
  id: string;
  name: string;
  price_cents: number;
  billing_interval: "monthly" | "yearly" | "one_time";
  visits: number | null;
};

export type AdminMembership = {
  id: string;
  plan_id: string;
  plan_name: string;
  member_name: string;
  status: "active" | "inactive";
  starts_on: string;
  ends_on: string | null;
  visits_remaining: number | null;
  amount_cents: number;
  method: PaymentMethod;
  paid_on: string | null;
  state: MembershipState;
};

export type MembershipDetail = AdminMembership & {
  plan_visits: number | null;
  recorded_by: string | null;
  recorded_by_name: string | null;
  bookings_held: number;
  first_booking: { day: string; start_time: string } | null;
};

export type MembershipSheet = { membership: MembershipDetail; plans: Plan[] };

export type WeekBooking = {
  id: string;
  member_name: string;
  first_name: string;
  last_name: string;
  membership_id: string;
  plan_name: string;
  unpaid: boolean;
};

export type WeekClass = {
  id: string;
  day: string;
  start_time: string;
  end_time: string;
  capacity: number;
  status: "scheduled" | "cancelled";
  is_past: boolean;
  types: ClassType[];
  people: WeekBooking[];
};

export type AdminWeek = { start: string; classes: WeekClass[] };

export type ClassDetail = WeekClass & { notes: string | null };

export type ClassChoices = {
  types: ClassType[];
  slots: { start: string; end: string }[];
  /** What a new class starts with, named as a class names them. */
  default: Pick<ClassDetail, "start_time" | "end_time" | "capacity">;
};

export type Candidate = {
  user_id: string;
  member_name: string;
  first_name: string;
  last_name: string;
  status: "ok" | "booked" | "owes" | "same_day" | "never" | "free" | "overlap" | "no_coverage";
  owed?: { id: string; amount_cents: number };
  opens?: { id: string; name: string; price_cents: number };
  overlap?: string;
};

export type CandidatesReply = { candidates: Candidate[] };

export type AdminBookReply = { id: string; membership_id: string; created_membership: boolean };

export type MoveTargets = {
  booking: { id: string; member_name: string; session_id: string };
  classes: WeekClass[];
};

export type CancelBookingReply = { membership_id: string; unpaid_left_cents: number | null };

export type AdminMember = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: "member" | "admin";
  status: "active" | "inactive";
  date_of_birth: string | null;
  created_at: string;
  covering: {
    plan_name: string;
    starts_on: string;
    ends_on: string | null;
    visits_remaining: number | null;
  } | null;
  owed: { id: string; amount_cents: number; starts_on: string } | null;
  last_plan: { plan_name: string; starts_on: string } | null;
  last_visit: string | null;
};

export type ListedMember = AdminMember & { quiet: boolean };

export type AdminMembers = { members: ListedMember[] };

export type ListedMembership = AdminMembership & { user_id: string };

export type CurrentMembership = ListedMembership & { ending: number | null };

export type CurrentMemberships = {
  memberships: CurrentMembership[];
  month: { cents: number; payments: number };
};

export type MemberCard = { member: AdminMember; memberships: AdminMembership[] };

export type NewMemberReply = { id: string; welcome: "sent" | "failed" | null };

export type NoticeReply = { notice: string };

export type TodayPay = {
  membership_id: string;
  member_name: string;
  plan_name: string;
  amount_cents: number;
  start_time: string;
};

export type AdminToday = { pays: TodayPay[]; upcoming: WeekClass[]; finished: WeekClass[] };

/** lib/members.ts Member, as the member sees their own. */
export type Profile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  date_of_birth: string | null;
  role: "member" | "admin";
};

/** GET /api/sync. An older server leaves memberships and profile out. */
export type SyncData = {
  classes: MemberClass[];
  memberships?: Membership[];
  profile?: Profile;
};

/** POST /api/auth/login: signed in, or a first password to choose. */
export type LoginReply = { token: string } | { setPasswordToken: string };

/** The replies that sign in: set-password, reset-password, a password change. */
export type TokenReply = { token: string };

/** POST /api/user-profile/email/confirm: the address the account now uses. */
export type EmailReply = { email: string };

/** POST /api/bookings. */
export type BookReply = { id: string };

/** DELETE /api/bookings/:id. `notice` says what the member still owes. */
export type CancelReply = { notice?: string };
