import { usePathname } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ConnectionNotice } from "@/components/connection-notice";
import { OverTabBar, TabBar, TabButton } from "@/components/tab-bar";
import { refreshIfStale, useSchedule } from "@/lib/schedule";
import { spacing, useColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useColors();
  const pathname = usePathname();
  const { memberships } = useSchedule();
  // On Android a sheet or modal opens inside the tab, under the bar, so the bar steps aside for it.
  const sheetOpen =
    pathname.startsWith("/class/") ||
    ["/settings/profile", "/settings/password", "/settings/email", "/settings/sign-out"].includes(
      pathname,
    );
  const [noticeHeight, setNoticeHeight] = useState(0);

  return (
    // Any touch refreshes the schedule once it is three minutes old.
    <View style={{ flex: 1 }} onTouchStart={refreshIfStale}>
      <OverTabBar value={noticeHeight && noticeHeight + spacing.sm}>
        {/* A style here replaces the default `flex: 1`, so it has to be repeated. */}
        <Tabs style={[styles.root, { backgroundColor: colors.groupedBackground }]}>
          <TabSlot />
          {/* Floats over the screens; each scrolling screen leaves room with useTabBarSpace(). */}
          <TabList asChild>
            <TabBar tabs={2} active={pathname.startsWith("/settings") ? 1 : 0} hidden={sheetOpen}>
              <TabTrigger name="calendar" href="/" asChild>
                <TabButton
                  icon={{ ios: "calendar", android: "calendar_month", web: "calendar_month" }}
                  label="Πρόγραμμα"
                />
              </TabTrigger>
              <TabTrigger name="settings" href="/settings" asChild>
                <TabButton
                  icon={{ ios: "person.crop.circle", android: "account_circle", web: "account_circle" }}
                  focusedIcon={{
                    ios: "person.crop.circle.fill",
                    android: "account_circle",
                    web: "account_circle",
                  }}
                  label="Λογαριασμός"
                  // A nudge to the account tab, which says what is owed.
                  dot={memberships?.some((m) => m.owed_cents) && "εκκρεμεί πληρωμή"}
                />
              </TabTrigger>
            </TabBar>
          </TabList>
          {/* Over every tab, so a tab added later says it too. */}
          <ConnectionNotice hidden={sheetOpen} onHeight={setNoticeHeight} />
        </Tabs>
      </OverTabBar>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
