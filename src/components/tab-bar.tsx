import type { TabTriggerSlotProps } from "expo-router/ui";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type PressableInstance,
} from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedText } from "@/components/text";
import { spacing, useColors } from "@/lib/theme";

/** The floating tab bar's size, and its gap above the bottom safe area. */
const TAB_SLOT = 120;
const TAB_BAR_HEIGHT = 62;
const TAB_BAR_PADDING = 5;
const TAB_BAR_GAP = spacing.sm;
const TAB_GAP = 4;
const DURATION = 220;
/** Eases out with a slight overshoot, so the bubble settles onto its tab. */
const SETTLE = cubicBezier(0.3, 1.25, 0.5, 1);

/** How far above the screen's bottom edge the floating tab bar ends, for what floats over it. */
export function useAboveTabBar(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_GAP + TAB_BAR_HEIGHT;
}

/** Room for what floats on the tab bar a while, such as the connection notice, set by the tabs' layout. */
export const OverTabBar = createContext(0);

/**
 * Bottom padding for a tab's scrolling content, so its end scrolls clear of
 * the floating tab bar and of anything floating on it. On iOS, scroll views
 * with automatic insets already clear the home indicator; Android's leave that to us.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  const over = useContext(OverTabBar);
  const safeArea = process.env.EXPO_OS === "ios" ? 0 : insets.bottom;
  return safeArea + TAB_BAR_GAP + TAB_BAR_HEIGHT + spacing.md + over;
}

/**
 * The floating bar, as the child of `<TabList asChild>`: 120 points a tab, narrower
 * to fit the screen, with the soft capsule sliding to the `active` tab. It steps
 * aside while `hidden`, for a sheet that opens under it on Android.
 */
export function TabBar({
  tabs,
  active,
  hidden,
  children,
}: {
  tabs: number;
  active: number;
  hidden: boolean;
  children: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { width: screen } = useWindowDimensions();
  const width = Math.min(TAB_SLOT * tabs, screen - spacing.md * 2);
  const tabWidth = (width - 2 - TAB_BAR_PADDING * 2 - TAB_GAP * (tabs - 1)) / tabs;

  return (
    <Animated.View
      accessibilityRole="tablist"
      aria-hidden={hidden}
      style={{
        ...styles.bar,
        width,
        bottom: insets.bottom + TAB_BAR_GAP,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? "none" : "auto",
        transitionProperty: "opacity",
        transitionDuration: 200,
      }}
    >
      <Animated.View
        style={[
          styles.bubble,
          {
            width: tabWidth,
            backgroundColor: colors.primarySoft,
            transform: [{ translateX: active * (tabWidth + TAB_GAP) }],
            transitionProperty: "transform",
            transitionDuration: reduceMotion ? 0 : DURATION,
            transitionTimingFunction: SETTLE,
          },
        ]}
      />
      {children}
    </Animated.View>
  );
}

/** One tab in the floating bar, over the bubble when active. */
export function TabButton({
  icon,
  focusedIcon = icon,
  label,
  dot,
  isFocused,
  ...props
}: Omit<TabTriggerSlotProps, "ref"> & {
  // expo-router types this ref as one to the View component, which React Native's types no longer allow.
  ref?: Ref<PressableInstance>;
  icon: SymbolViewProps["name"];
  focusedIcon?: SymbolViewProps["name"];
  label: string;
  /** A red dot on the icon and these words after the label, for something waiting in the tab. */
  dot?: string | false;
}) {
  const colors = useColors();
  const ink = isFocused ? colors.text : colors.textMuted;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={dot ? `${label}, ${dot}` : undefined}
      style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7 }]}
    >
      <View>
        <SymbolView name={isFocused ? focusedIcon : icon} size={22} tintColor={ink} />
        {dot && <View style={[styles.dot, { backgroundColor: colors.destructive }]} />}
      </View>
      <AnimatedText
        style={[
          styles.label,
          { color: ink, transitionProperty: "color", transitionDuration: DURATION },
        ]}
      >
        {label}
      </AnimatedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    height: TAB_BAR_HEIGHT,
    padding: TAB_BAR_PADDING,
    gap: TAB_GAP,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: 1,
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
  },
  bubble: {
    position: "absolute",
    top: TAB_BAR_PADDING,
    bottom: TAB_BAR_PADDING,
    left: TAB_BAR_PADDING,
    borderRadius: 26,
  },
  tab: {
    flex: 1,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dot: { position: "absolute", top: -1, right: -3, width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 10, fontWeight: "600" },
});
