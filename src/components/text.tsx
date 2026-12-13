import type { ComponentPropsWithRef } from "react";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  useWindowDimensions,
  type TextInputInstance,
} from "react-native";
import Animated from "react-native-reanimated";

/**
 * How far text follows the phone's font size. Up to here every screen keeps its layout; past it a
 * one-line label breaks mid-word and a fixed box cuts its text, so the text stops growing instead.
 */
export const MAX_FONT_SCALE = 1.3;

/** React Native's Text, growing with the phone's font size up to MAX_FONT_SCALE. */
export function Text(props: ComponentPropsWithRef<typeof NativeText>) {
  return <NativeText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

/** React Native's TextInput, growing with the phone's font size up to MAX_FONT_SCALE. */
export function TextInput(props: ComponentPropsWithRef<typeof NativeTextInput>) {
  return <NativeTextInput maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

/** What a ref to a TextInput holds; named like the component, as React Native's own is. */
// eslint-disable-next-line @typescript-eslint/no-redeclare -- a type beside the value of the same name
export type TextInput = TextInputInstance;

/** Reanimated's Animated.Text, growing with the phone's font size up to MAX_FONT_SCALE. */
export function AnimatedText(props: ComponentPropsWithRef<typeof Animated.Text>) {
  return <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

/** How much larger text is drawn than its font size says, for a box that has to grow with it. */
export function useFontScale(): number {
  return Math.min(useWindowDimensions().fontScale, MAX_FONT_SCALE);
}
