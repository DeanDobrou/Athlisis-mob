import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { spacing, typography, useColors } from "@/lib/theme";

/** A screen whose data has not come yet: a spinner, or the error with Δοκίμασε ξανά. */
export function LoadingView({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const colors = useColors();

  return (
    <View style={styles.waiting}>
      {error ? (
        <>
          <Text selectable style={[typography.body, styles.center, { color: colors.textMuted }]}>
            {error}
          </Text>
          <TextLink label="Δοκίμασε ξανά" onPress={onRetry} />
        </>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  center: { textAlign: "center" },
});
