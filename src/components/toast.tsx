import { useEffect, useSyncExternalStore } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useAboveTabBar } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { EASE_OUT_FN } from "@/lib/motion";
import { onSignOut } from "@/lib/session";
import { radius, spacing, typography, useColors } from "@/lib/theme";

type Toast = { id: number; text: string; undo?: () => void; label: string; waiting: boolean };

let current: Toast | null = null;
const listeners = new Set<() => void>();
let screenReader = false;
void AccessibilityInfo.isScreenReaderEnabled().then((on) => (screenReader = on));
AccessibilityInfo.addEventListener("screenReaderChanged", (on) => (screenReader = on));

// The toast's time left, which stops while it is held or the app is away.
let timer: ReturnType<typeof setTimeout> | undefined;
let left = 0;
let since = 0;
let running = false;

function set(next: Toast | null) {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function hide() {
  clearTimeout(timer);
  running = false;
  set(null);
}

function resume() {
  if (running || !current || left === Infinity) return;
  running = true;
  since = Date.now();
  timer = setTimeout(hide, left);
}

function pause() {
  if (!running) return;
  clearTimeout(timer);
  running = false;
  left -= Date.now() - since;
}

AppState.addEventListener("change", (state) => (state === "active" ? resume() : pause()));

onSignOut(hide);

function show(toast: Omit<Toast, "id">, ms: number) {
  pause();
  set({ ...toast, id: (current?.id ?? 0) + 1 });
  AccessibilityInfo.announceForAccessibility(toast.text);
  left = ms;
  resume();
}

/**
 * Says `text` over the tab bar for a few seconds, replacing any toast before it.
 * With `undo`, it also offers a button, Αναίρεση unless `label` says otherwise,
 * which hides it and calls `undo`.
 */
export function showToast(text: string, undo?: () => void, label = "Αναίρεση") {
  show({ text, undo, label, waiting: false }, screenReader ? 15_000 : undo ? 5000 : 4000);
}

/** Says `text` with a spinner until the next toast replaces it, for a request that takes a while. */
export function showWaitingToast(text: string) {
  show({ text, label: "", waiting: true }, Infinity);
}

/**
 * How what floats on the tab bar comes and goes, a toast or the connection notice: up out of
 * the bar and back down into it. Under reduced motion it fades without moving.
 */
export function useTabBarMotion() {
  const reduceMotion = useReducedMotion();
  return reduceMotion
    ? {
        entering: FadeIn.duration(150).reduceMotion(ReduceMotion.Never),
        exiting: FadeOut.duration(150).reduceMotion(ReduceMotion.Never),
      }
    : {
        entering: FadeInDown.duration(220).easing(EASE_OUT_FN),
        exiting: FadeOutDown.duration(150).easing(EASE_OUT_FN),
      };
}

/**
 * Where toasts appear: once, over the tabs, after the tab bar. A new toast
 * swaps the words in place; holding one stops its clock, and a flick down
 * sends it away.
 */
export function Toaster() {
  const toast = useSyncExternalStore(subscribe, () => current);
  const colors = useColors();
  const { entering, exiting } = useTabBarMotion();
  const bottom = useAboveTabBar() + spacing.md;
  const drag = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.get() }] }));

  // Each toast starts where it belongs, whatever the last one was dragged to.
  useEffect(() => {
    drag.set(0);
  }, [toast?.id, drag]);

  const pan = usePanGesture({
    activeOffsetY: [-10, 10],
    onBegin: () => scheduleOnRN(pause),
    onUpdate: (e) => {
      // Down follows the finger; up meets friction.
      drag.set(e.translationY > 0 ? e.translationY : e.translationY * 0.2);
    },
    onDeactivate: (e) => {
      if (e.translationY > 40 || e.velocityY > 500) {
        drag.set(withTiming(160, { duration: 150 }, () => scheduleOnRN(hide)));
      } else {
        drag.set(withSpring(0, { duration: 300, dampingRatio: 1 }));
        scheduleOnRN(resume);
      }
    },
    onFinalize: (e) => {
      if (e.canceled) scheduleOnRN(resume);
    },
  });

  if (!toast) return null;

  return (
    <Animated.View entering={entering} exiting={exiting} style={[styles.place, { bottom }]}>
      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            { paddingRight: toast.undo ? 6 : spacing.lg, backgroundColor: colors.primary },
            dragStyle,
          ]}
        >
          <Animated.View
            key={toast.id}
            entering={FadeIn.duration(150).easing(EASE_OUT_FN)}
            exiting={FadeOut.duration(100)}
            style={styles.content}
          >
            {toast.waiting && <ActivityIndicator color={colors.onPrimary} />}
            <Text style={[typography.subhead, styles.text, { color: colors.onPrimary }]}>
              {toast.text}
            </Text>
            {toast.undo && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  hide();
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
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute", left: spacing.lg, right: spacing.lg },
  toast: {
    minHeight: 56,
    justifyContent: "center",
    paddingVertical: 6,
    paddingLeft: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
  },
  content: { flexDirection: "row", alignItems: "center", gap: spacing.md },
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
