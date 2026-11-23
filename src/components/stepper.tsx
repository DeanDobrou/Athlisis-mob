import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { spacing, typography, useColors } from "@/lib/theme";

/**
 * A number set one step at a time with − and +, kept between `min` and `max`.
 * Screen readers get one adjustable control named `label`, swiped up and down.
 */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = Infinity,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  const colors = useColors();
  const step = (by: number) => {
    const next = value + by;
    if (next >= min && next <= max) onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: String(value) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      style={[styles.stepper, { backgroundColor: colors.groupedBackground }]}
    >
      <StepButton
        icon={{ ios: "minus", android: "remove", web: "remove" }}
        disabled={value <= min}
        onPress={() => step(-1)}
      />
      <Text style={[typography.headline, styles.value, { color: colors.text }]}>{value}</Text>
      <StepButton
        icon={{ ios: "plus", android: "add", web: "add" }}
        disabled={value >= max}
        onPress={() => step(1)}
      />
    </View>
  );
}

function StepButton({
  icon,
  disabled,
  onPress,
}: {
  icon: { ios: "minus" | "plus"; android: "remove" | "add"; web: "remove" | "add" };
  disabled: boolean;
  onPress: () => void;
}) {
  const colors = useColors();

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && { backgroundColor: colors.accent },
        { opacity: disabled ? 0.3 : 1 },
      ]}
    >
      <SymbolView name={icon} size={18} tintColor={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    padding: 2,
    borderRadius: 10,
  },
  button: {
    width: 44,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: spacing.sm,
  },
  value: { minWidth: 28, textAlign: "center", fontWeight: "700", fontVariant: ["tabular-nums"] },
});
