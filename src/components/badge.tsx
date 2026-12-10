import { StyleSheet } from "react-native";

import { Text } from "@/components/text";
import { spacing, typography, useColors, type Colors } from "@/lib/theme";

/**
 * How a badge looks: filled `primary` or `warning`, `warningSoft` in warning
 * ink on its soft tint, grey `neutral` or the fainter `muted`, or `outline`.
 */
export type BadgeTone = "primary" | "warning" | "warningSoft" | "neutral" | "muted" | "outline";

const TONES: Record<BadgeTone, (c: Colors) => { bg: string; fg: string; border?: string }> = {
  primary: (c) => ({ bg: c.primary, fg: c.onPrimary }),
  warning: (c) => ({ bg: c.warning, fg: c.onPrimary }),
  warningSoft: (c) => ({ bg: c.warningSoft, fg: c.warning }),
  neutral: (c) => ({ bg: c.chip, fg: c.text }),
  muted: (c) => ({ bg: c.chip, fg: c.textMuted }),
  outline: (c) => ({ bg: c.surface, fg: c.text, border: c.textMuted }),
};

/** A few words as a small tag. */
export function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  const colors = useColors();
  const { bg, fg, border = bg } = TONES[tone](colors);

  return (
    <Text
      numberOfLines={1}
      style={[
        typography.footnote,
        styles.badge,
        { backgroundColor: bg, color: fg, borderColor: border },
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    fontWeight: "700",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 6,
    overflow: "hidden",
  },
});
