import { useState, type Ref } from "react";
import { Pressable, StyleSheet, View, type TextInputProps } from "react-native";
import { SymbolView } from "expo-symbols";

import { Field, useFieldBox } from "@/components/field";
import { TextInput } from "@/components/text";
import { spacing, typography, useColors } from "@/lib/theme";

/**
 * A labelled text input, with the server's `error` for it underneath. With
 * `secret`, the value is hidden behind a show/hide toggle.
 */
export function TextField({
  label,
  secret = false,
  error,
  ref,
  onFocus,
  onBlur,
  ...input
}: TextInputProps & {
  label: string;
  secret?: boolean;
  error?: string | null;
  ref?: Ref<TextInput>;
}) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const box = useFieldBox({ error, focused });

  return (
    <Field label={label} error={error}>
      <View style={box}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          {...input}
          secureTextEntry={secret && !shown}
          style={[styles.input, typography.body, { color: colors.text }]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
            hitSlop={spacing.md}
            onPress={() => setShown((value) => !value)}
          >
            <SymbolView
              name={
                shown
                  ? { ios: "eye.slash", android: "visibility_off", web: "visibility_off" }
                  : { ios: "eye", android: "visibility", web: "visibility" }
              }
              size={22}
              tintColor={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, height: "100%" },
});
