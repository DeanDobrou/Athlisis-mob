import { router, Stack } from "expo-router";
import { useRef, useState } from "react";

import { FormMessage, ROOM_FOR_RULES, SettingsForm } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { PasswordRules } from "@/components/password-rules";
import type { TextInput } from "@/components/text";
import { TextField } from "@/components/text-field";
import { useAction, useGoBack } from "@/lib/action";
import { passwordRules } from "@/lib/password";
import { changePassword } from "@/lib/schedule";

export default function ChangePasswordScreen() {
  const newRef = useRef<TextInput>(null);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const { pending, error, run } = useAction();
  const goBack = useGoBack();

  const ready = current !== "" && passwordRules(password).every((rule) => rule.met);

  function submit() {
    if (!ready) return;
    void run(async () => {
      // Signed out meanwhile: the new token must not sign them back in.
      if (await changePassword(current, password)) goBack();
    });
  }

  return (
    <SettingsForm bottomOffset={ROOM_FOR_RULES}>
      <Stack.Screen
        options={{
          // Typed passwords are not swiped away by accident.
          gestureEnabled: current === "" && password === "",
          headerLeft: () => (
            <HeaderButton kind="cancel" onPress={() => router.back()} disabled={pending} />
          ),
          headerRight: () => (
            <HeaderButton kind="save" onPress={submit} disabled={!ready} pending={pending} />
          ),
        }}
      />
      <TextField
        label="Τρέχων κωδικός"
        secret
        value={current}
        onChangeText={setCurrent}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => newRef.current?.focus()}
      />
      <TextField
        ref={newRef}
        label="Νέος κωδικός"
        secret
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules="minlength: 8; required: upper; required: digit; required: special;"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <PasswordRules password={password} />

      <FormMessage error={error} />
    </SettingsForm>
  );
}
