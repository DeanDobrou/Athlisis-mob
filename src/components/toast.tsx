import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

import { useAboveTabBar } from "@/components/tab-bar";
import { onSignOut } from "@/lib/session";
import { radius, spacing, typography, useColors } from "@/lib/theme";

type Toast = { id: number; text: string; undo?: () => void; label: string };

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
let screenReader = false;
void AccessibilityInfo.isScreenReaderEnabled().then((on) => (screenReader = on));
AccessibilityInfo.addEventListener("screenReaderChanged", (on) => (screenReader = on));

function set(next: Toast | null) {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

onSignOut(() => {
  clearTimeout(timer);
  set(null);
});

/**
 * Says `text` over the tab bar for a few seconds, replacing any toast before it.
 * With `undo`, it also offers a button, Αναίρεση unless `label` says otherwise,
 * which hides it and calls `undo`.
 */
export function showToast(text: string, undo?: () => void, label = "Αναίρεση") {
  clearTimeout(timer);
  set({ id: (current?.id ?? 0) + 1, text, undo, label });
  AccessibilityInfo.announceForAccessibility(text);
  timer = setTimeout(() => set(null), screenReader ? 15_000 : undo ? 5000 : 4000);
}

/** Where toasts appear: once, over the tabs, after the tab bar. */
export function Toaster() {
  const toast = useSyncExternalStore(subscribe, () => current);
  const colors = useColors();
  const bottom = useAboveTabBar() + spacing.md;
  if (!toast) return null;

  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown}
      exiting={FadeOutDown}
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        { bottom, paddingRight: toast.undo ? 6 : spacing.lg, backgroundColor: colors.primary },
      ]}
    >
      <Text style={[typography.subhead, styles.text, { color: colors.onPrimary }]}>
        {toast.text}
      </Text>
      {toast.undo && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            clearTimeout(timer);
            set(null);
            toast.undo?.();
          }}
          style={({ pressed }) => [
            styles.undo,
            { backgroundColor: `${colors.onPrimary}1F`, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={[typography.subhead, styles.bold, { color: colors.onPrimary }]}>
            {toast.label}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 6,
    paddingLeft: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
  },
  text: { flex: 1, fontWeight: "600", lineHeight: 20 },
  undo: {
    height: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderCurve: "continuous",
  },
  bold: { fontWeight: "700" },
});
