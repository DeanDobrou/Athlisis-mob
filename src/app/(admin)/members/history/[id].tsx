import { useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { LoadingView } from "@/components/loading-view";
import { MembershipRow } from "@/components/membership-row";
import { Divider } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { useAdminData } from "@/lib/admin";
import type { AdminMembership, MemberCard } from "@/lib/contract";
import { spacing, typography, useColors } from "@/lib/theme";

/** Every membership a member has had, newest first, a card per year; each opens in the Συνδρομή sheet. */
export default function MembershipHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { data, error, refresh } = useAdminData<MemberCard>(`/api/admin/members/${id}`);
  if (!data) return <LoadingView error={error} onRetry={() => void refresh()} />;

  const years = new Map<string, AdminMembership[]>();
  for (const m of data.memberships) {
    const year = m.starts_on.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), m]);
  }

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      <Text style={[typography.title, { color: colors.text }]}>
        {data.member.first_name} {data.member.last_name}
      </Text>
      {[...years].map(([year, list]) => (
        <Section key={year} title={year}>
          {list.map((m, i) => (
            <View key={m.id}>
              {i > 0 && <Divider />}
              <MembershipRow m={m} />
            </View>
          ))}
        </Section>
      ))}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
});
