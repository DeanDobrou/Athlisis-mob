import { usePathname } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { ActionSheetHost } from "@/components/action-sheet";
import { TabBar, TabButton } from "@/components/tab-bar";
import { Toaster } from "@/components/toast";
import { useColors } from "@/lib/theme";

export const unstable_settings = { anchor: "today" };

const TABS = ["today", "schedule", "memberships", "members"];

export default function AdminLayout() {
  const colors = useColors();
  const pathname = usePathname();
  const tab = TABS.indexOf(pathname.split("/")[1]);
  const [lastTab, setLastTab] = useState(0);
  if (tab !== -1 && tab !== lastTab) setLastTab(tab);
  // On Android a sheet or modal opens inside the tab, under the bar, so the bar steps aside for it.
  const sheetOpen = [
    "/members/details",
    "/members/password",
    "/members/email",
    "/members/sign-out",
  ].includes(pathname);

  return (
    <Tabs style={[styles.root, { backgroundColor: colors.groupedBackground }]}>
      <TabSlot />
      <TabList asChild>
        <TabBar
          tabs={TABS.length}
          active={tab === -1 ? lastTab : tab}
          hidden={sheetOpen}
        >
          <TabTrigger name="today" href="/today" asChild>
            <TabButton
              icon={{ ios: "list.bullet.clipboard", android: "assignment", web: "assignment" }}
              focusedIcon={{
                ios: "list.bullet.clipboard.fill",
                android: "assignment",
                web: "assignment",
              }}
              label="Σήμερα"
            />
          </TabTrigger>
          <TabTrigger name="schedule" href="/schedule" asChild>
            <TabButton
              icon={{ ios: "calendar", android: "calendar_month", web: "calendar_month" }}
              label="Πρόγραμμα"
            />
          </TabTrigger>
          <TabTrigger name="memberships" href="/memberships" asChild>
            <TabButton
              icon={{ ios: "creditcard", android: "credit_card", web: "credit_card" }}
              focusedIcon={{ ios: "creditcard.fill", android: "credit_card", web: "credit_card" }}
              label="Συνδρομές"
            />
          </TabTrigger>
          <TabTrigger name="members" href="/members" asChild>
            <TabButton
              icon={{ ios: "person.2", android: "group", web: "group" }}
              focusedIcon={{ ios: "person.2.fill", android: "group", web: "group" }}
              label="Μέλη"
            />
          </TabTrigger>
        </TabBar>
      </TabList>
      <Toaster />
      <ActionSheetHost />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
