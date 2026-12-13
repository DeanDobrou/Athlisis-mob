import { View } from "react-native";

import { Text } from "@/components/text";
import { useColors } from "@/lib/theme";

/** A round badge with a person's initials. */
export function Avatar({ first, last, size }: { first: string; last: string; size: number }) {
  const colors = useColors();

  return (
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: colors.onPrimary, fontSize: size * 0.34, fontWeight: "700" }}>
        {(first.trim()[0] ?? "") + (last.trim()[0] ?? "")}
      </Text>
    </View>
  );
}
