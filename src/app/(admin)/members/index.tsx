import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { FilterChips } from "@/components/filter-chips";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { Divider, LinkRow } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { seed, useAdminData } from "@/lib/admin";
import type { AdminMembers, ListedMember } from "@/lib/contract";
import { shortDate, today } from "@/lib/dates";
import { memberLine } from "@/lib/memberships";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { memberMatches } from "@/lib/search";
import { spacing, typography, useColors } from "@/lib/theme";

type Line = { text: string; owes: boolean };
type Filter = "all" | "quiet" | "inactive" | "admins";

/** Each chip: who it holds, the line under the list, and its own second line per member, if any. */
const FILTERS: Record<
  Filter,
  { label: string; hint?: string; test: (m: ListedMember) => boolean; line?: (m: ListedMember) => Line }
> = {
  all: { label: "Όλα", test: () => true },
  quiet: {
    label: "Χωρίς προπόνηση 7+ ημέρες",
    hint: "Έχουν κάλυψη αλλά δεν έχουν έρθει εδώ και μια εβδομάδα, ούτε έχουν κλείσει θέση.",
    test: (m) => m.quiet,
    line: (m) => ({
      text: m.last_visit ? `Τελευταία προπόνηση ${shortDate(m.last_visit)}` : "Καμία προπόνηση ακόμα",
      owes: false,
    }),
  },
  inactive: {
    label: "Ανενεργά",
    hint: "Δεν συνδέονται και δεν κλείνουν θέση. Το ιστορικό τους μένει.",
    test: (m) => m.status === "inactive",
  },
  admins: {
    label: "Διαχειριστές",
    hint: "Βλέπουν αυτή τη διαχείριση στην εφαρμογή.",
    test: (m) => m.role === "admin",
  },
};

export default function MembersScreen() {
  const colors = useColors();
  const router = useRouter();
  const { profile } = useSchedule();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const { data, error, refresh } = useAdminData<AdminMembers>("/api/admin/members");
  const now = today();
  const chip = FILTERS[filter];
  const found = memberMatches(q);
  const shown = data?.members.filter((m) => chip.test(m) && found(m));

  return (
    <TabScroll onRefresh={() => Promise.all([refresh(), refreshSchedule()])} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{ headerRight: () => <HeaderButton kind="add" onPress={() => router.push("/member-form")} /> }}
      />
      {profile && (
        <Section>
          <LinkRow href="/members/profile">
            <Avatar first={profile.first_name} last={profile.last_name} size={44} />
            <View style={styles.lines}>
              <Text style={[typography.headline, { color: colors.text }]}>
                {profile.first_name} {profile.last_name}
              </Text>
              <Text style={[typography.footnote, { color: colors.textMuted }]}>
                Το προφίλ μου · κωδικός, αποσύνδεση
              </Text>
            </View>
          </LinkRow>
        </Section>
      )}

      <TextField
        label="Αναζήτηση"
        placeholder="Όνομα ή email"
        value={q}
        onChangeText={setQ}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />
      <View style={styles.block}>
        <FilterChips
          options={(Object.keys(FILTERS) as Filter[]).map((key) => ({ key, label: FILTERS[key].label }))}
          value={filter}
          onChange={setFilter}
        />
        {chip.hint && (
          <Text style={[typography.footnote, styles.hint, { color: colors.textMuted }]}>{chip.hint}</Text>
        )}
      </View>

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
                <MemberRow m={m} self={m.id === profile?.id} line={chip.line?.(m) ?? memberLine(m, now)} />
              </View>
            ))
          )}
        </Section>
      )}
    </TabScroll>
  );
}

/** A member with their initials, name and `line`, and a Διαχειριστής or Ανενεργό badge; the admin is Εσύ. */
function MemberRow({ m, self, line: given }: { m: ListedMember; self: boolean; line: Line }) {
  const colors = useColors();
  const router = useRouter();
  const inactive = m.status === "inactive";
  const line = self ? { text: `Εσύ · ${m.email}`, owes: false } : given;

  return (
    <LinkRow
      onPress={() => {
        if (self) return router.push("/members/profile");
        // The card draws its header from this row at once; the memberships follow.
        seed(`member:${m.id}`, m);
        router.push({ pathname: "/members/[id]", params: { id: m.id } });
      }}
    >
      <Avatar first={m.first_name} last={m.last_name} size={40} />
      <View style={styles.lines}>
        <Text style={[typography.headline, { color: inactive ? colors.textMuted : colors.text }]}>
          {m.first_name} {m.last_name}
        </Text>
        <Text
          style={[
            typography.footnote,
            line.owes && styles.semibold,
            { color: line.owes ? colors.warning : colors.textMuted },
          ]}
        >
          {line.text}
        </Text>
      </View>
      {m.role === "admin" && <Badge label="Διαχειριστής" tone="primary" />}
      {inactive && <Badge label="Ανενεργό" tone="muted" />}
    </LinkRow>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  lines: { flex: 1, gap: 2 },
  block: { gap: spacing.sm },
  hint: { paddingHorizontal: spacing.lg, lineHeight: 18 },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  semibold: { fontWeight: "600" },
});
