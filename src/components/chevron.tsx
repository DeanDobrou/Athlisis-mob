import { SymbolView } from "expo-symbols";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { EASE_OUT } from "@/lib/motion";
import { useColors } from "@/lib/theme";

/** A down arrow that turns over while `open`, for something that opens in place. */
export function Chevron({ open, size }: { open: boolean; size: number }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      style={{
        transform: [{ rotate: open ? "180deg" : "0deg" }],
        transitionProperty: "transform",
        transitionDuration: reduceMotion ? 0 : 200,
        transitionTimingFunction: EASE_OUT,
      }}
    >
      <SymbolView
        name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
        size={size}
        tintColor={colors.textMuted}
      />
    </Animated.View>
  );
}
