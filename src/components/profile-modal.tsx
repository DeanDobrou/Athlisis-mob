import { router, Stack, type Href } from "expo-router";
import { useRef, useState } from "react";
import type { TextInput } from "react-native";

import { DateField } from "@/components/date-field";
import { EmailField } from "@/components/email-field";
import { FormMessage, ROOM_FOR_BUTTON, SettingsForm } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { TextField } from "@/components/text-field";
import { useAction, useGoBack } from "@/lib/action";
import type { Profile } from "@/lib/contract";
import { today } from "@/lib/dates";
import { saveProfile, useSchedule } from "@/lib/schedule";

/**
 * The signed-in account's own details, as a modal: ✕ and ✓ in its nav bar,
 * closed by a save. `emailHref` is the email screen in the same stack.
 */
export function ProfileModal({ emailHref }: { emailHref: Href }) {
  const { profile } = useSchedule();
  return profile ? <ProfileForm profile={profile} emailHref={emailHref} /> : null;
}

function ProfileForm({ profile, emailHref }: { profile: Profile; emailHref: Href }) {
  const lastNameRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const [firstName, setFirstName] = useState(profile.first_name);
  const [lastName, setLastName] = useState(profile.last_name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [birth, setBirth] = useState(profile.date_of_birth);
  const { pending, error, run } = useAction();
  const goBack = useGoBack();

  const changed =
    firstName !== profile.first_name ||
    lastName !== profile.last_name ||
    phone !== (profile.phone ?? "") ||
    birth !== profile.date_of_birth;
  const ready = changed && firstName.trim() !== "" && lastName.trim() !== "";

  function save() {
    if (!ready) return;
    const details = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim() || null,
      date_of_birth: birth,
    };
    void run(async () => {
      await saveProfile(details);
      goBack();
    });
  }

  return (
    <SettingsForm bottomOffset={ROOM_FOR_BUTTON}>
      <Stack.Screen
        options={{
          // Edits are not swiped away by accident.
          gestureEnabled: !changed,
          headerLeft: () => (
            <HeaderButton kind="cancel" onPress={() => router.back()} disabled={pending} />
          ),
          headerRight: () => (
            <HeaderButton kind="save" onPress={save} disabled={!ready} pending={pending} />
          ),
        }}
      />
      <TextField
        label="Όνομα"
        value={firstName}
        onChangeText={setFirstName}
        maxLength={100}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => lastNameRef.current?.focus()}
      />
      <TextField
        ref={lastNameRef}
        label="Επώνυμο"
        value={lastName}
        onChangeText={setLastName}
        maxLength={100}
        autoCapitalize="words"
        autoComplete="family-name"
        textContentType="familyName"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => phoneRef.current?.focus()}
      />
      <TextField
        ref={phoneRef}
        label="Τηλέφωνο"
        value={phone}
        onChangeText={setPhone}
        maxLength={30}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      <DateField label="Ημερομηνία γέννησης" value={birth} onChange={setBirth} max={today()} />
      <EmailField email={profile.email} href={emailHref} />

      <FormMessage error={error} />
    </SettingsForm>
  );
}
