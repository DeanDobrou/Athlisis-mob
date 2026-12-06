import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { Appearance, useColorScheme, type TextStyle } from "react-native";

import { headerTitle } from "@/components/header-title";

/**
 * Graphite: cool neutral greys with a near-black `primary`. `primarySoft` is
 * the soft grey behind the active tab.
 */
const light = {
  background: "#FFFFFF",
  groupedBackground: "#F1F3F5",
  surface: "#FFFFFF",
  text: "#14171A",
  textMuted: "#5A636E",
  border: "#E1E5EA",
  primary: "#14171A",
  onPrimary: "#FFFFFF",
  primarySoft: "#E3E7EC",
  accent: "#EEF1F4",
  destructive: "#E7000B",
  destructiveFill: "#E7000B",
  destructiveSoft: "#FEE2E2",
  /** A class that is filling up, and its soft chip behind. */
  warning: "#B45309",
  warningSoft: "#FEF3E2",
  /** A class with places, and its soft chip behind. */
  success: "#166534",
  successSoft: "#DCFCE7",
  /** A neutral chip: a full class, a past one of yours. */
  chip: "#E3E7EC",
  /** A switch that is on. */
  switchOn: "#14171A",
};

export type Colors = typeof light;

/**
 * Graphite dark: a near-black page under charcoal cards, with translucent
 * borders. Cards stay this dark so the class type colours keep 3:1 on them.
 */
const dark: Colors = {
  background: "#08090B",
  groupedBackground: "#08090B",
  surface: "#1A1E23",
  text: "#F4F6F8",
  textMuted: "#A8B1BB",
  border: "#FFFFFF29",
  primary: "#F4F6F8",
  onPrimary: "#14171A",
  // Light enough to mark the active tab against the dark background.
  primarySoft: "#4A545F",
  accent: "#262B31",
  destructive: "#FF6467",
  destructiveFill: "#DC2626",
  destructiveSoft: "#450A0A",
  warning: "#F5A524",
  warningSoft: "#3A2508",
  success: "#86EFAC",
  successSoft: "#12331F",
  chip: "#2E343B",
  // The light `primary` would hide the switch's white thumb, so iOS's own dark-mode green.
  switchOn: "#30D158",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Corner radius, from the admin panel's 10px base. */
export const radius = { lg: 10 } as const;

/** Text sizes, drawn in the phone's system font. */
export const typography = {
  largeTitle: { fontSize: 34, fontWeight: "700" },
  title: { fontSize: 22, fontWeight: "700" },
  headline: { fontSize: 17, fontWeight: "600" },
  body: { fontSize: 17 },
  subhead: { fontSize: 15 },
  footnote: { fontSize: 13 },
} as const satisfies Record<string, TextStyle>;

function useIsDark(): boolean {
  return useColorScheme() === "dark";
}

/** Stack options for screens of white cards on the grey grouped background. */
export function groupedScreenOptions(colors: Colors) {
  return {
    headerLargeTitleEnabled: true,
    contentStyle: { backgroundColor: colors.groupedBackground },
    // Android: the header matches the grouped background.
    ...(process.env.EXPO_OS === "android"
      ? {
          headerStyle: { backgroundColor: colors.groupedBackground },
          headerShadowVisible: false,
          // Its title stops growing with the phone's font size where the rest of the text does.
          headerTitle,
        }
      : {}),
  };
}

/** Options for a form that edits the account, over the tab with ✕ and ✓ in its nav bar. */
export const modalOptions = {
  presentation: "modal",
  // Android treats "modal" as a push and slides it in from the right like a page. Its own
  // modal motion instead: it rises a little as it fades in, and leaves with a short fade.
  // shortcut: the fade hides react-native-screens' empty-screen race on close (PR #5267); go back
  // to slide_from_bottom once a screens release with it is in a store build.
  animation: process.env.EXPO_OS === "android" ? "fade_from_bottom" : "default",
  headerLargeTitleEnabled: false,
  // Android puts titles on the left; iOS always centres them.
  headerTitleAlign: "center",
} as const;

/** Options for a screen shown as a bottom sheet sized to its content. */
export function sheetOptions(colors: Colors) {
  return {
    presentation: "formSheet",
    headerShown: false,
    sheetAllowedDetents: "fitToContents",
    sheetGrabberVisible: true,
    sheetCornerRadius: 24,
    contentStyle: { backgroundColor: colors.surface },
  } as const;
}

/** The colours for the phone's current light or dark setting. */
export function useColors(): Colors {
  return useIsDark() ? dark : light;
}

/** The same colours, for code outside a component that runs on demand. */
export function currentColors(): Colors {
  return Appearance.getColorScheme() === "dark" ? dark : light;
}

/** The navigation theme for headers and screen backgrounds, from the same colours. */
export function useNavigationTheme(): Theme {
  const isDark = useIsDark();
  const colors = isDark ? dark : light;
  const base = isDark ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}
