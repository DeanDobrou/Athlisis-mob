import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";

export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
export const EASE_OUT_FN = Easing.bezier(0.23, 1, 0.32, 1);
export const SETTLE = LinearTransition.duration(200).easing(EASE_OUT_FN);
export const APPEAR = FadeIn.duration(200).easing(EASE_OUT_FN).reduceMotion(ReduceMotion.Never);
export const DISAPPEAR = FadeOut.duration(150).easing(EASE_OUT_FN).reduceMotion(ReduceMotion.Never);
export const WITH_SHEET = LinearTransition.duration(300)
  .easing(Easing.inOut(Easing.sin))
  .reduceMotion(ReduceMotion.Never);
export const DRAWER_FN = Easing.bezier(0.32, 0.72, 0, 1);
export function pressScale(pressed: boolean, reduceMotion: boolean) {
  return {
    transform: [{ scale: pressed && !reduceMotion ? 0.97 : 1 }],
    transitionProperty: "transform",
    transitionDuration: 120,
    transitionTimingFunction: EASE_OUT,
  } as const;
}
