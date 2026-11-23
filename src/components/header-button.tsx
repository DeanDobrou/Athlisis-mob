import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { spacing, useColors } from "@/lib/theme";

const KINDS = {
  cancel: { label: "Άκυρο", icon: { ios: "xmark", android: "close", web: "close" } },
  save: { label: "Αποθήκευση", icon: { ios: "checkmark", android: "check", web: "check" } },
} as const;

/**
 * A modal's ✕ or ✓ in the nav bar, named for screen readers, dimmed when
 * disabled, with a spinner while pending.
 */
export function HeaderButton({
  kind,
  onPress,
  disabled = false,
  pending = false,
}: {
  kind: keyof typeof KINDS;
  onPress: () => void;
  disabled?: boolean;
  pending?: boolean;
}) {
  const colors = useColors();
  if (pending) return <ActivityIndicator style={styles.button} />;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={KINDS[kind].label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={spacing.sm}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <SymbolView
        name={KINDS[kind].icon}
        size={22}
        tintColor={kind === "save" ? colors.primary : colors.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: spacing.sm },
});
