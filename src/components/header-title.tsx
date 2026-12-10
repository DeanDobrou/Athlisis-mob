import { StyleSheet, type ColorValue } from "react-native";

import { Text } from "@/components/text";

/**
 * A screen's title in its header, for Android. The toolbar's own title grows with the phone's font
 * size without limit; drawn here, it stops at MAX_FONT_SCALE as the rest of the text does. It looks
 * as the toolbar's title does, on one line.
 */
export function headerTitle({ children, tintColor }: { children: string; tintColor?: ColorValue }) {
  return (
    <Text role="heading" aria-level={1} numberOfLines={1} style={[styles.title, { color: tintColor }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  // Material's toolbar title (Headline6): 20sp medium, spaced 0.0125em.
  title: { fontFamily: "sans-serif-medium", fontSize: 20, letterSpacing: 0.25 },
});
