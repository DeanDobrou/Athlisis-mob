import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { spacing, useColors } from "@/lib/theme";

const KINDS = {
  cancel: { label: "Άκυρο", size: 22, icon: { ios: "xmark", android: "close", web: "close" } },
  save: { label: "Αποθήκευση", size: 22, icon: { ios: "checkmark", android: "check", web: "check" } },
  // A filled circle, a little larger, so it reads as the screen's main button.
  add: {
    label: "Προσθήκη",
    size: 28,
    icon: { ios: "plus.circle.fill", android: "add_circle", web: "add_circle" },
  },
  edit: { label: "Επεξεργασία", size: 22, icon: { ios: "pencil", android: "edit", web: "edit" } },
} as const;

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
        size={KINDS[kind].size}
        tintColor={kind === "save" ? colors.primary : colors.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: spacing.sm },
});
