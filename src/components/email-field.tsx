import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { Field, useFieldBox } from "@/components/field";
import { Text } from "@/components/text";
import { typography, useColors } from "@/lib/theme";

/** The account's email in a form, shaped like a field, opening the screen that changes it. */
export function EmailField({ email, href }: { email: string; href: Href }) {
  const colors = useColors();
  const router = useRouter();
  const box = useFieldBox({});

  return (
    <Field label="Email">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Email ${email}, αλλαγή`}
        onPress={() => router.push(href)}
        style={({ pressed }) => [box, pressed && { backgroundColor: colors.accent }]}
      >
        <Text numberOfLines={1} style={[typography.body, styles.grow, { color: colors.text }]}>
          {email}
        </Text>
        <Text style={[typography.subhead, styles.change, { color: colors.primary }]}>Αλλαγή</Text>
      </Pressable>
    </Field>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  change: { fontWeight: "600" },
});
