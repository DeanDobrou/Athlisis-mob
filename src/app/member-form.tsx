import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { DateField } from "@/components/date-field";
import { FormMessage, ROOM_FOR_RULES, SettingsForm } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { PasswordRules } from "@/components/password-rules";
import { SwitchRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { Segmented } from "@/components/segmented";
import { TextField } from "@/components/text-field";
import { showToast } from "@/components/toast";
import { useAction, useGoBack } from "@/lib/action";
import { useAdminData } from "@/lib/admin";
import { api } from "@/lib/api";
import type { AdminMember, MemberCard, NewMemberReply } from "@/lib/contract";
import { today } from "@/lib/dates";
import { spacing, typography, useColors } from "@/lib/theme";

const ROLES = [
  { key: "member", label: "Μέλος" },
  { key: "admin", label: "Διαχειριστής" },
] as const;
const STATUSES = [
  { key: "active", label: "Ενεργό" },
  { key: "inactive", label: "Ανενεργό" },
] as const;

/** A new member, or with `id` an existing one to edit, as a modal over the tabs. */
export default function MemberFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id ? <Edit id={id} /> : <MemberForm member={null} />;
}

function Edit({ id }: { id: string }) {
  const { data, error, refresh } = useAdminData<MemberCard>(`/api/admin/members/${id}`);
  if (data) return <MemberForm member={data.member} />;
  return (
    <>
      <Stack.Screen
        options={{
          title: "Επεξεργασία",
          headerLeft: () => <HeaderButton kind="cancel" onPress={() => router.back()} />,
        }}
      />
      <LoadingView error={error} onRetry={() => void refresh()} />
    </>
  );
}

/**
 * Name, email, phone and birth date, the role, then for a new member the
 * welcome email (a new admin sets a password instead) and for an existing one a
 * new password and the status. The server's refusals show under their field.
 */
function MemberForm({ member }: { member: AdminMember | null }) {
  const colors = useColors();
  const goBack = useGoBack();
  const { pending, error, errorFor, run } = useAction([
    "first_name",
    "last_name",
    "email",
    "phone",
    "date_of_birth",
    "password",
  ]);
  // What the form opens with: the member, or a blank active member.
  const initial = {
    first_name: member?.first_name ?? "",
    last_name: member?.last_name ?? "",
    email: member?.email ?? "",
    phone: member?.phone ?? "",
    date_of_birth: member?.date_of_birth ?? "",
    role: member?.role ?? "member",
    status: member?.status ?? "active",
  };
  const [first, setFirst] = useState(initial.first_name);
  const [last, setLast] = useState(initial.last_name);
  const [email, setEmail] = useState(initial.email);
  const [phone, setPhone] = useState(initial.phone);
  const [birth, setBirth] = useState<string | null>(initial.date_of_birth || null);
  const [role, setRole] = useState<AdminMember["role"]>(initial.role);
  const [status, setStatus] = useState<AdminMember["status"]>(initial.status);
  const [password, setPassword] = useState("");
  const [welcome, setWelcome] = useState(true);

  // A new member's status goes too: the server creates every member active anyway.
  const fields = {
    first_name: first.trim(),
    last_name: last.trim(),
    email: email.trim(),
    phone: phone.trim(),
    date_of_birth: birth ?? "",
    role,
    status,
  };
  const changed = password !== "" || JSON.stringify(fields) !== JSON.stringify(initial);
  const ready = fields.first_name !== "" && fields.last_name !== "" && fields.email !== "";
  const newAdmin = !member && role === "admin";

  function save() {
    void run(async () => {
      const body = { ...fields, ...(password && { password }) };
      if (member) {
        await api(`/api/admin/members/${member.id}`, { method: "PATCH", body });
        goBack();
        showToast("Τα στοιχεία αποθηκεύτηκαν.");
        return;
      }
      const made = await api<NewMemberReply>("/api/admin/members", {
        body: { ...body, send_welcome_email: role === "member" && welcome },
      });
      goBack();
      showToast(
        {
          sent: "Το μέλος προστέθηκε και του στάλθηκε email καλωσορίσματος.",
          failed: "Το μέλος προστέθηκε, αλλά το email καλωσορίσματος δεν στάλθηκε.",
          none: "Το μέλος προστέθηκε.",
        }[made.welcome ?? "none"],
      );
    });
  }

  return (
    <SettingsForm bottomOffset={ROOM_FOR_RULES}>
      <Stack.Screen
        options={{
          title: member ? "Επεξεργασία" : "Νέο μέλος",
          gestureEnabled: !changed && !pending,
          headerLeft: () => <HeaderButton kind="cancel" onPress={() => router.back()} disabled={pending} />,
          headerRight: () => <HeaderButton kind="save" onPress={save} disabled={!ready} pending={pending} />,
        }}
      />
      <TextField label="Όνομα" value={first} onChangeText={setFirst} maxLength={100} autoCapitalize="words" error={errorFor("first_name")} />
      <TextField label="Επώνυμο" value={last} onChangeText={setLast} maxLength={100} autoCapitalize="words" error={errorFor("last_name")} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        maxLength={255}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errorFor("email")}
      />
      <TextField
        label="Τηλέφωνο (προαιρετικό)"
        value={phone}
        onChangeText={setPhone}
        maxLength={30}
        keyboardType="phone-pad"
        error={errorFor("phone")}
      />
      <DateField
        label="Ημερομηνία γέννησης (προαιρετική)"
        value={birth}
        onChange={setBirth}
        max={today()}
        error={errorFor("date_of_birth")}
      />

      <View style={styles.block}>
        <SectionTitle>Ρόλος</SectionTitle>
        <Segmented
          options={ROLES.map((r) => r.label)}
          selected={ROLES.findIndex((r) => r.key === role)}
          onChange={(i) => setRole(ROLES[i].key)}
        />
      </View>

      {!member && role === "member" && (
        <View style={styles.block}>
          <Section>
            <SwitchRow label="Email καλωσορίσματος" value={welcome} onChange={setWelcome} />
          </Section>
          <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
            {welcome
              ? "Παίρνει email με προσωρινό κωδικό και οδηγίες για την πρώτη σύνδεση. Τον δικό του κωδικό τον διαλέγει στην εφαρμογή."
              : "Χωρίς email δεν έχει τρόπο να συνδεθεί. Μπορείς να το στείλεις αργότερα από την καρτέλα του."}
          </Text>
        </View>
      )}

      {(newAdmin || member) && (
        <View style={styles.block}>
          <TextField
            label={member ? "Νέος κωδικός (κενό: μένει ο ίδιος)" : "Κωδικός"}
            secret
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            error={errorFor("password")}
          />
          {password !== "" && <PasswordRules password={password} />}
          {newAdmin && (
            <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
              Ο διαχειριστής βλέπει όλη τη διαχείριση, εδώ και στον υπολογιστή.
            </Text>
          )}
        </View>
      )}

      {member && (
        <View style={styles.block}>
          <SectionTitle>Κατάσταση</SectionTitle>
          <Segmented
            options={STATUSES.map((s) => s.label)}
            selected={STATUSES.findIndex((s) => s.key === status)}
            onChange={(i) => setStatus(STATUSES[i].key)}
          />
          <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
            {status === "active"
              ? "Συνδέεται στην εφαρμογή και κλείνει θέσεις."
              : "Δεν συνδέεται και δεν κλείνει θέσεις. Οι συνδρομές και οι κρατήσεις του μένουν στο ιστορικό."}
          </Text>
        </View>
      )}

      {!member && (
        <Text style={[typography.footnote, styles.note, { color: colors.textMuted }]}>
          Μετά την αποθήκευση, φτιάξε την πρώτη συνδρομή από τις Συνδρομές.
        </Text>
      )}
      <FormMessage error={error} />
    </SettingsForm>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
  note: { paddingHorizontal: spacing.lg, lineHeight: 18 },
});
