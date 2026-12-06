import { SymbolView } from "expo-symbols";
import { useEffect } from "react";
import { AccessibilityInfo, ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";

import { useAboveTabBar } from "@/components/tab-bar";
import { EASE_OUT_FN } from "@/lib/motion";
import { refreshSchedule, useSchedule } from "@/lib/schedule";
import { radius, spacing, typography, useColors } from "@/lib/theme";

const NO_NETWORK = { ios: "wifi.slash", android: "wifi_off", web: "wifi_off" } as const;

/**
 * Floats over the tabs, on the tab bar, while what they show is the phone's copy because the last
 * update failed: why, and a retry. Over every tab, so no screen has to say it itself. Out of the
 * way while `hidden`, for a sheet that opens under the tab bar. `onHeight` hands its height to
 * the layout, for the room the tabs leave at their end; 0 once it has gone.
 */
export function ConnectionNotice({
  hidden,
  onHeight,
}: {
  hidden: boolean;
  onHeight: (height: number) => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const bottom = useAboveTabBar() + spacing.sm;
  const { classes, error, refreshing } = useSchedule();
  // With no copy to show, the calendar says it in the schedule's place instead.
  const shown = !!error && classes !== null && !hidden;

  useEffect(() => {
    if (shown && error) AccessibilityInfo.announceForAccessibility(error);
  }, [shown, error]);
  useEffect(() => {
    if (!shown) onHeight(0);
  }, [shown, onHeight]);

  if (!shown) return null;

  // As the toasts do: up from the tab bar and back down into it; under reduced motion, a fade.
  const entering = reduceMotion
    ? FadeIn.duration(150).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(220).easing(EASE_OUT_FN);
  const exiting = reduceMotion
    ? FadeOut.duration(150).reduceMotion(ReduceMotion.Never)
    : FadeOutDown.duration(150).easing(EASE_OUT_FN);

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
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: refreshing }}
          disabled={refreshing}
          onPress={() => void refreshSchedule()}
          style={({ pressed }) => [
            styles.retry,
            { backgroundColor: `${colors.onPrimary}1F`, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          {/* Hidden, not removed, so the button keeps its width around the spinner. */}
          <Text
            style={[
              typography.subhead,
              styles.bold,
              { color: colors.onPrimary, opacity: refreshing ? 0 : 1 },
            ]}
          >
            Δοκίμασε ξανά
          </Text>
          {refreshing && (
            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <ActivityIndicator size="small" color={colors.onPrimary} />
            </View>
          )}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Across the screen, so it can wrap on a narrow one, but only the notice itself takes touches.
  place: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    alignItems: "center",
    pointerEvents: "box-none",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingVertical: 6,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 14,
    borderCurve: "continuous",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
  },
  text: { flexShrink: 1, fontWeight: "600" },
  retry: {
    height: 36,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    borderCurve: "continuous",
  },
  bold: { fontWeight: "700" },
  center: { alignItems: "center", justifyContent: "center" },
});
