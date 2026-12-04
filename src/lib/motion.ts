import { cubicBezier, Easing, LinearTransition } from "react-native-reanimated";

/** A strong ease-out, quick to answer and soft to land, for CSS transitions. */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
/** The same curve for layout animations, as `.easing()` on FadeIn and the rest. */
export const EASE_OUT_FN = Easing.bezier(0.23, 1, 0.32, 1);
/** How rows and cards slide into place when one near them opens, closes or leaves. */
export const SETTLE = LinearTransition.duration(200).easing(EASE_OUT_FN);
/** iOS's sheet curve, for something sliding up from the bottom edge. */
export const DRAWER_FN = Easing.bezier(0.32, 0.72, 0, 1);

/** On an Animated.View: shrinks a little while `pressed`, so a tap registers under the finger. */
export function pressScale(pressed: boolean, reduceMotion: boolean) {
  return {
    transform: [{ scale: pressed && !reduceMotion ? 0.97 : 1 }],
    transitionProperty: "transform",
    transitionDuration: 120,
    transitionTimingFunction: EASE_OUT,
  } as const;
}
