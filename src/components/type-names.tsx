import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type TextStyle } from "react-native";

import { Text } from "@/components/text";
import type { ClassType } from "@/lib/contract";
import { spacing, useColors, useTypeColor } from "@/lib/theme";

const DOT = 8;
const ICON = 18;

/**
 * The drawings by the key the server sends: the web app's public/class-type-icons/<key>.svg as
 * 72px PNGs, transparent around the shape. PNG because SVG needs a native library, and so a store build.
 */
const ICONS = new Map<string, ImageSourcePropType>([
  ["squat", require("@/assets/images/class-types/squat.png")],
  ["arm", require("@/assets/images/class-types/arm.png")],
  ["body", require("@/assets/images/class-types/body.png")],
  ["lifter", require("@/assets/images/class-types/lifter.png")],
  ["heart", require("@/assets/images/class-types/heart.png")],
  ["engine", require("@/assets/images/class-types/engine.png")],
  ["rings", require("@/assets/images/class-types/rings.png")],
]);

/** A class's type names, each after its icon. */
export function TypeNames({
  types,
  stacked = false,
  ink,
  style,
}: {
  types: ClassType[];
  /** One name per line, rather than side by side as they fit. */
  stacked?: boolean;
  /** The names' colour. The icons keep their own, in the shade that shows on the same background. */
  ink: "text" | "textMuted" | "onPrimary";
  style: StyleProp<TextStyle>;
}) {
  const color = useColors()[ink];
  if (types.length === 0) return <Text style={[style, { color }]}>Μάθημα</Text>;

  return (
    <View style={[styles.names, stacked && styles.stacked]}>
      {types.map((t) => (
        <View key={t.id} style={styles.name}>
          <TypeIcon type={t} onPrimary={ink === "onPrimary"} />
          <Text style={[styles.text, style, { color }]}>{t.name}</Text>
        </View>
      ))}
    </View>
  );
}

export function TypeIcon({ type, onPrimary }: { type: ClassType; onPrimary: boolean }) {
  const color = useTypeColor(type.color_hex, onPrimary);
  const source = ICONS.get(type.icon ?? "");
  if (!source) return <View style={[styles.dot, { backgroundColor: color }]} />;
  return <Image source={source} tintColor={color} fadeDuration={0} style={styles.icon} />;
}

const styles = StyleSheet.create({
  names: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md, rowGap: 2 },
  stacked: { flexDirection: "column", flexWrap: "nowrap" },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  // A long name wraps beside its icon rather than running out of the row.
  text: { flexShrink: 1 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  icon: { width: ICON, height: ICON },
});
