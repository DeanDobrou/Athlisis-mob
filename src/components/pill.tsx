import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { Text } from "@/components/text";
import { pressScale } from "@/lib/motion";
import { typography, useColors } from "@/lib/theme";

/**
 * A small rounded button at a row's end; with no `onPress` it only says why not.
 * While `pending` it keeps its width and shows a spinner in place of the label.
 */
export function Pill({
  label,
  tone = "muted",
  expanded,
  pending = false,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  tone?: "primary" | "warning" | "outline" | "warningOutline" | "muted";
  expanded?: boolean;
  pending?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const look = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    warning: { bg: colors.warning, fg: colors.onPrimary, border: colors.warning },
    outline: { bg: colors.surface, fg: colors.text, border: colors.text },
    warningOutline: { bg: colors.surface, fg: colors.warning, border: colors.warning },
    muted: { bg: colors.groupedBackground, fg: colors.textMuted, border: colors.groupedBackground },
  }[tone];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !onPress || pending, busy: pending, expanded }}
      disabled={!onPress || pending}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.pill,
            { backgroundColor: look.bg, borderColor: look.border, opacity: pressed ? 0.85 : 1 },
            pressScale(pressed, reduceMotion),
          ]}
        >
          {/* Hidden, not removed, so the pill keeps its width around the spinner. */}
          <Text style={[typography.subhead, styles.label, { color: look.fg, opacity: pending ? 0 : 1 }]}>
            {label}
          </Text>
          {pending && <ActivityIndicator color={look.fg} style={StyleSheet.absoluteFill} />}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 20,
  },
  label: { fontWeight: "600" },
});
