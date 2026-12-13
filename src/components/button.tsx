import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import Animated, { LayoutAnimationConfig, useReducedMotion } from "react-native-reanimated";

import { Text } from "@/components/text";
import { APPEAR, DISAPPEAR, pressScale } from "@/lib/motion";
import { radius, spacing, typography, useColors, type Colors } from "@/lib/theme";

type Tone = "primary" | "warning" | "danger" | "dangerOutline" | "plain";
const FILLS: Partial<Record<Tone, keyof Colors>> = {
  primary: "primary",
  warning: "warning",
  danger: "destructiveFill",
};

/**
 * A full-width button, dimmed when disabled, with a spinner while pending.
 * `warning` is filled amber, for taking money; `danger` is filled red,
 * `dangerOutline` is outlined in red, `plain` is text only.
 */
export function Button({
  label,
  onPress,
  disabled = false,
  pending = false,
  tone = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  pending?: boolean;
  tone?: Tone;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const fill = FILLS[tone];
  const ink = fill
    ? colors.onPrimary
    : tone === "dangerOutline"
      ? colors.destructive
      : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || pending, busy: pending }}
      disabled={disabled || pending}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.button,
            {
              backgroundColor: fill ? colors[fill] : "transparent",
              borderColor: tone === "dangerOutline" ? colors.destructive : "transparent",
              opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
            },
            pressScale(pressed, reduceMotion),
          ]}
        >
          <LayoutAnimationConfig skipEntering skipExiting>
            {pending ? (
              <Animated.View key="pending" entering={APPEAR} exiting={DISAPPEAR}>
                <ActivityIndicator color={ink} />
              </Animated.View>
            ) : (
              <Animated.View key="label" entering={APPEAR} exiting={DISAPPEAR}>
                <Text style={[typography.headline, styles.label, { color: ink }]}>{label}</Text>
              </Animated.View>
            )}
          </LayoutAnimationConfig>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  label: { textAlign: "center" },
});
