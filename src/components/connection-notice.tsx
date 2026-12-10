import { SymbolView } from "expo-symbols";
import { useEffect } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { useAboveTabBar } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { useTabBarMotion } from "@/components/toast";
import { useSchedule } from "@/lib/schedule";
import { spacing, typography, useColors } from "@/lib/theme";

const NO_NETWORK = { ios: "wifi.slash", android: "wifi_off", web: "wifi_off" } as const;

/**
 * Floats over the tabs, on the tab bar, while what they show is the phone's copy because the last
 * update failed, and says why. Pulling a tab down retries, and so does the network coming back.
 * Over every tab, so no screen has to say it itself. Out of the way while `hidden`, for a sheet
 * that opens under the tab bar. `onHeight` hands its height to the layout, for the room the tabs
 * leave at their end; 0 once it has gone.
 */
export function ConnectionNotice({
  hidden,
  onHeight,
}: {
  hidden: boolean;
  onHeight: (height: number) => void;
}) {
  const colors = useColors();
  // As the toasts come and go.
  const { entering, exiting } = useTabBarMotion();
  const bottom = useAboveTabBar() + spacing.sm;
  const { classes, error } = useSchedule();
  // With no copy to show, the calendar says it in the schedule's place instead.
  const shown = !!error && classes !== null && !hidden;

  useEffect(() => {
    if (shown && error) AccessibilityInfo.announceForAccessibility(error);
  }, [shown, error]);
  useEffect(() => {
    if (!shown) onHeight(0);
  }, [shown, onHeight]);

  if (!shown) return null;

  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
      style={[styles.place, { bottom }]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[styles.notice, { backgroundColor: colors.primary }]}
      >
        <SymbolView name={NO_NETWORK} size={18} tintColor={colors.onPrimary} />
        <Text style={[typography.subhead, styles.text, { color: colors.onPrimary }]}>{error}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Nothing in it to press, so a drag that starts on it still scrolls, or pulls, the tab beneath.
  place: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    alignItems: "center",
    pointerEvents: "none",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderCurve: "continuous",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
  },
  text: { flexShrink: 1, fontWeight: "600" },
});
