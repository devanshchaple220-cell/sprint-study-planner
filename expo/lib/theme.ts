import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// StudySprint's idea: your week is a lap of a blue running track; every subject runs in its own lane.
// Figures and lane numbers are set in Barlow Condensed, the face of track signage; the motion verb is "run".
export const fonts = { figure: "BarlowCondensed_700Bold", figureMedium: "BarlowCondensed_600SemiBold" } as const;

export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#14181f",
    card: "#f3f5f8",
    cardForeground: "#14181f",
    primary: "#1f5fbf",
    primaryForeground: "#ffffff",
    secondary: "#eceef2",
    secondaryForeground: "#14181f",
    muted: "#eceef2",
    mutedForeground: "#5b6472",
    destructive: "#c4001a",
    destructiveForeground: "#ffffff",
    border: "#e2e5ea",
    input: "#eceef2",
    success: "#1b7f4b",
    track: "#1f5fbf",
    trackForeground: "#ffffff",
  },
  dark: {
    background: "#0d1117",
    foreground: "#f1f4f8",
    card: "#161b23",
    cardForeground: "#f1f4f8",
    primary: "#78a9f5",
    primaryForeground: "#0b1422",
    secondary: "#212835",
    secondaryForeground: "#f1f4f8",
    muted: "#212835",
    mutedForeground: "#9aa4b2",
    destructive: "#ff5d52",
    destructiveForeground: "#1a0605",
    border: "#2a313d",
    input: "#212835",
    success: "#5fcf93",
    track: "#1a4a94",
    trackForeground: "#ffffff",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
