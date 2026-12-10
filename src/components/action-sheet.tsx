import { useState, useSyncExternalStore } from "react";
import { ActionSheetIOS, Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/text";
import { DRAWER_FN } from "@/lib/motion";
import { onSignOut } from "@/lib/session";
import { currentColors, spacing, typography, useColors } from "@/lib/theme";

export type SheetAction = { label: string; onPress: () => void; destructive?: boolean };
type Sheet = { title?: string; message?: string; actions: SheetAction[] };

let current: Sheet | null = null;
const listeners = new Set<() => void>();

function set(next: Sheet | null) {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

onSignOut(() => set(null));

/**
 * A menu for one thing: `title` and `message` on top, then the actions, then
 * Άκυρο on its own. iOS shows its own action sheet and runs the picked action
 * once it has gone, so the action can present a sheet of its own. Android draws
 * the same in `ActionSheetHost`.
 */
export function showActionSheet(sheet: Sheet) {
  if (process.env.EXPO_OS !== "ios") return set(sheet);
  const { primary } = currentColors();
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title: sheet.title,
      message: sheet.message,
      options: [...sheet.actions.map((action) => action.label), "Άκυρο"],
      cancelButtonIndex: sheet.actions.length,
      destructiveButtonIndex: sheet.actions.flatMap((action, i) => (action.destructive ? [i] : [])),
      tintColor: primary,
      cancelButtonTintColor: primary,
    },
    (index) => sheet.actions[index]?.onPress(),
  );
}

/**
 * Where Android draws action sheets, over a dimmed screen: once, in the root
 * layout, so the admin and member apps share it. It slides up on the sheet curve, and on closing the last sheet stays
 * drawn while the Modal fades, so it never blinks away.
 */
export function ActionSheetHost() {
  const sheet = useSyncExternalStore(subscribe, () => current);
  const [shown, setShown] = useState(sheet);
  if (sheet && sheet !== shown) setShown(sheet);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  if (!shown) return null;
  const { title, message, actions } = shown;
  const close = () => set(null);

  return (
    <Modal
      visible={sheet !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Κλείσιμο"
        onPress={close}
        style={[StyleSheet.absoluteFill, styles.dim]}
      />
      <Animated.View
        entering={SlideInDown.duration(300).easing(DRAWER_FN)}
        style={[styles.sheet, { paddingBottom: insets.bottom + spacing.sm }]}
      >
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          {(title || message) && (
            <View style={styles.heading}>
              {title && (
                <Text style={[typography.footnote, styles.title, { color: colors.text }]}>
                  {title}
                </Text>
              )}
              {message && (
                <Text style={[typography.footnote, styles.center, { color: colors.textMuted }]}>
                  {message}
                </Text>
              )}
            </View>
          )}
          {actions.map((action, i) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              onPress={() => {
                close();
                action.onPress();
              }}
              style={({ pressed }) => [
                styles.item,
                (i > 0 || title || message) && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
                pressed && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  typography.body,
                  { color: action.destructive ? colors.destructive : colors.text },
                ]}
              >
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={({ pressed }) => [
            styles.group,
            styles.item,
            { backgroundColor: pressed ? colors.accent : colors.surface },
          ]}
        >
          <Text style={[typography.headline, styles.bold, { color: colors.text }]}>Άκυρο</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: "rgba(20, 23, 26, 0.45)" },
  sheet: { position: "absolute", left: spacing.sm, right: spacing.sm, bottom: 0, gap: spacing.sm },
  group: { borderRadius: 14, borderCurve: "continuous", overflow: "hidden" },
  heading: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, gap: 2 },
  title: { fontWeight: "600", textAlign: "center" },
  center: { textAlign: "center", lineHeight: 18 },
  item: { height: 56, alignItems: "center", justifyContent: "center" },
  bold: { fontWeight: "700" },
});
