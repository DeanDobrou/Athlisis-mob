import { useState, type ReactNode } from "react";
import { RefreshControl, ScrollView, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type FlatListPropsWithLayout } from "react-native-reanimated";

import { useTabBarSpace } from "@/components/tab-bar";
import { useColors } from "@/lib/theme";

/** Pull to refresh, waiting on `onRefresh`, styled the same on every tab. */
function usePullToRefresh(onRefresh: () => Promise<unknown>) {
  const colors = useColors();
  const [pulling, setPulling] = useState(false);

  async function pull() {
    setPulling(true);
    await onRefresh();
    setPulling(false);
  }

  return (
    <RefreshControl
      refreshing={pulling}
      onRefresh={pull}
      tintColor={colors.primary}
      // Android draws its arrow in a bubble: white with a dark arrow in both themes, since
      // the dark theme's light `primary` vanished on the system's pale bubble.
      colors={["#14171A"]}
      progressBackgroundColor="#FFFFFF"
    />
  );
}

/** A tab's scrolling screen: pulled down it refreshes, and its end clears the floating tab bar. */
export function TabScroll({
  onRefresh,
  contentContainerStyle,
  children,
}: {
  onRefresh: () => Promise<unknown>;
  contentContainerStyle: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const tabBarSpace = useTabBarSpace();
  const refreshControl = usePullToRefresh(onRefresh);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[contentContainerStyle, { paddingBottom: tabBarSpace }]}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}

/**
 * TabScroll as a list that draws only the rows on screen, for a list that grows
 * long. `itemLayoutAnimation` moves the rows left when one goes.
 */
export function TabList<T>({
  onRefresh,
  contentContainerStyle,
  ...list
}: FlatListPropsWithLayout<T> & { onRefresh: () => Promise<unknown> }) {
  const tabBarSpace = useTabBarSpace();
  const refreshControl = usePullToRefresh(onRefresh);

  return (
    <Animated.FlatList
      {...list}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[contentContainerStyle, { paddingBottom: tabBarSpace }]}
      refreshControl={refreshControl}
    />
  );
}
