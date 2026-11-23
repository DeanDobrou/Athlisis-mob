import { StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { LinkRow } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

export default function MembersScreen() {
  const colors = useColors();
  const { profile } = useSchedule();

  return (
    <TabScroll onRefresh={refreshSchedule} contentContainerStyle={styles.content}>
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
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  lines: { flex: 1, gap: 2 },
});
