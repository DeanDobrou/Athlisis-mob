import Constants from "expo-constants";
import { StyleSheet, View } from "react-native";

import { Divider, LinkRow, WebRow } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import type { Membership } from "@/lib/contract";
import { longDate, today } from "@/lib/dates";
import { euros, groupMemberships, standing } from "@/lib/memberships";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

export default function AccountScreen() {
  const colors = useColors();
  const { memberships, profile } = useSchedule();

  return (
    <TabScroll onRefresh={refreshSchedule} contentContainerStyle={styles.content}>
      {memberships && <MembershipCard memberships={memberships} />}

      <Section>
        {profile && (
          <>
            <LinkRow label="Προφίλ" href="/settings/profile" />
            <Divider />
          </>
        )}
        <LinkRow label="Αλλαγή κωδικού" href="/settings/password" />
      </Section>

      {/* Both app stores want the privacy policy reachable from inside the app. */}
      <Section>
        <WebRow label="Πολιτική απορρήτου" path="/privacy" />
        <Divider />
        <WebRow label="Διαγραφή λογαριασμού" path="/privacy#delete" />
      </Section>

      <Section>
        <LinkRow label="Αποσύνδεση" href="/settings/sign-out" destructive />
      </Section>

      <Text style={[typography.footnote, styles.version, { color: colors.textMuted }]}>
        Athlisis {Constants.expoConfig?.version}
      </Text>
    </TabScroll>
  );
}

/**
 * One card for the member's memberships, however many there are: the one
 * running now, the next one, and everything owed added up. The rest is a tap away.
 */
function MembershipCard({ memberships }: { memberships: Membership[] }) {
  const colors = useColors();
  const now = today();
  const { current, upcoming, owedCents } = groupMemberships(memberships, now);
  const main = current[0];
  const state = main && standing(main, now);
  const others = current.length - 1;
  const muted = [typography.subhead, { color: colors.textMuted }];

  return (
    <Section title="Συνδρομή">
      <LinkRow
        href="/settings/memberships"
        accessibilityHint="Δες όλες τις συνδρομές και το ιστορικό"
      >
        <View style={[styles.grow, styles.lines]}>
          <Text style={[typography.headline, { color: colors.text }]}>
            {main ? main.plan_name : "Καμία ενεργή συνδρομή"}
          </Text>
          {state && (
            <Text
              style={[
                typography.subhead,
                state.ending && styles.bold,
                { color: state.ending ? colors.warning : colors.textMuted },
              ]}
            >
              {state.text}
            </Text>
          )}
          {others > 0 && (
            <Text style={muted}>
              +{others} ακόμη {others === 1 ? "ενεργή" : "ενεργές"}
            </Text>
          )}
          {upcoming[0] && (
            <Text style={muted}>
              Επόμενη: {upcoming[0].plan_name} από {longDate(upcoming[0].starts_on)}
            </Text>
          )}
          {owedCents > 0 && (
            <Text style={[typography.subhead, styles.bold, { color: colors.destructive }]}>
              Οφειλή {euros(owedCents)}
            </Text>
          )}
        </View>
      </LinkRow>
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  grow: { flex: 1 },
  lines: { gap: 2 },
  bold: { fontWeight: "600" },
  version: { textAlign: "center" },
});
