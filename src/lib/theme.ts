import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { Appearance, useColorScheme, type TextStyle } from "react-native";

import { headerTitle } from "@/components/header-title";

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
  warning: "#B45309",
  warningSoft: "#FEF3E2",
  success: "#166534",
  successSoft: "#DCFCE7",
  chip: "#E3E7EC",
  switchOn: "#14171A",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#08090B",
  groupedBackground: "#08090B",
  surface: "#1A1E23",
  text: "#F4F6F8",
  textMuted: "#A8B1BB",
  border: "#FFFFFF29",
  primary: "#F4F6F8",
  onPrimary: "#14171A",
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
  switchOn: "#30D158",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { lg: 10 } as const;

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

export function groupedScreenOptions(colors: Colors) {
  return {
    headerLargeTitleEnabled: true,
    contentStyle: { backgroundColor: colors.groupedBackground },
    ...(process.env.EXPO_OS === "android"
      ? {
          headerStyle: { backgroundColor: colors.groupedBackground },
          headerShadowVisible: false,
          headerTitle,
        }
      : {}),
  };
}

/**
 * For a tab's first screen that opens a sheet. Android does not repaint a header while a sheet covers
 * it, so a theme change then left it in the old colour; see-through, it shows the tab's background.
 */
export const headerUnderSheet =
  process.env.EXPO_OS === "android" ? { headerStyle: { backgroundColor: "transparent" } } : {};

export const modalOptions = {
  presentation: "modal",
  animation: process.env.EXPO_OS === "android" ? "slide_from_bottom" : "default",
  headerLargeTitleEnabled: false,
  headerTitleAlign: "center",
} as const;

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

export function useColors(): Colors {
  return useIsDark() ? dark : light;
}

/**
 * A class type's colour, or transparent when it has none. The gym picks it on a light page, so on a
 * dark background it gets 20% white, or it sinks in. `onPrimary` (a booked class, a chosen chip) is
 * the opposite of the page: dark in light mode, light in dark mode.
 */
export function useTypeColor(hex: string | null, onPrimary: boolean): string {
  const isDark = useIsDark();
  if (!hex) return "transparent";
  if (isDark === onPrimary) return hex;
  const lighter = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.8 + 51));
  return `rgb(${lighter.join(", ")})`;
}

export function currentColors(): Colors {
  return Appearance.getColorScheme() === "dark" ? dark : light;
}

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
