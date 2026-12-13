import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Divider, LinkRow, WebRow } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

/** The admin's own account: who they are, then where to change it. */
export default function AdminProfileScreen() {
  const colors = useColors();
  const { profile } = useSchedule();
  if (!profile) return null;

  return (
    <TabScroll onRefresh={refreshSchedule} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar first={profile.first_name} last={profile.last_name} size={64} />
        <View style={styles.title}>
          <Text style={[typography.title, { color: colors.text }]}>
            {profile.first_name} {profile.last_name}
          </Text>
          <Badge label="Διαχειριστής" tone="primary" />
        </View>
      </View>

      <Section>
        <LinkRow label="Στοιχεία" href="/members/details" />
        <Divider />
        <LinkRow label="Αλλαγή κωδικού" href="/members/password" />
      </Section>

      {/* Both app stores want the privacy policy reachable from inside the app. */}
      <Section>
        <WebRow label="Πολιτική απορρήτου" path="/privacy" />
      </Section>

      <Section>
        <LinkRow label="Αποσύνδεση" href="/members/sign-out" destructive />
      </Section>
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1, alignItems: "flex-start", gap: spacing.xs },
});
