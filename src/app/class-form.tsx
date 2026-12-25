import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DateField } from "@/components/date-field";
import { Chip, FilterChips } from "@/components/filter-chips";
import { FormHeader, FormMessage, ROOM_FOR_BUTTON, SettingsForm } from "@/components/form-screen";
import { LoadingView } from "@/components/loading-view";
import { StepperRow } from "@/components/rows";
import { Section, SectionTitle } from "@/components/section";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { showToast } from "@/components/toast";
import { TypeIcon } from "@/components/type-names";
import { useAction, useGoBack } from "@/lib/action";
import { useAdminData } from "@/lib/admin";
import { api } from "@/lib/api";
import type { ClassChoices, ClassDetail } from "@/lib/contract";
import { dayMonth, today, weekdayName } from "@/lib/dates";
import { spacing, typography, useColors } from "@/lib/theme";

const OTHER_TIME = "other";

/** A new class on `day`, or with `id` an existing one to edit, as a modal over the tabs. */
export default function ClassFormScreen() {
  const { id, day } = useLocalSearchParams<{ id?: string; day?: string }>();
  const choices = useAdminData<ClassChoices>("/api/admin/class-types");
  const lesson = useAdminData<ClassDetail>(id ? `/api/admin/sessions/${id}` : null);
  if (choices.data && (!id || lesson.data)) {
    return <ClassForm choices={choices.data} lesson={lesson.data} day={day} />;
  }
  return (
    <>
      <FormHeader title={id ? "Επεξεργασία μαθήματος" : "Νέο μάθημα"} />
      <LoadingView
        error={choices.error ?? lesson.error}
        onRetry={() => {
          void choices.refresh();
          void lesson.refresh();
        }}
      />
    </>
  );
}

/**
 * The day, a usual slot or another time, the places, the class types and a
 * note. The server's refusals show under their part: an overlap with another
 * class under the time.
 */
function ClassForm({
  choices: { types, slots, default: preset },
  lesson,
  day: givenDay,
}: {
  choices: ClassChoices;
  lesson: ClassDetail | null;
  day?: string;
}) {
  const goBack = useGoBack();
  const { pending, error, errorFor, run } = useAction(["day", "start_time", "end_time", "class_type_ids"]);
  // What the form opens with: the class, or a new one on `day` at the server's defaults.
  const first: Pick<ClassDetail, "day" | "start_time" | "end_time" | "capacity" | "types" | "notes"> =
    lesson ?? { ...preset, day: givenDay ?? today(), types: [], notes: null };
  const firstTypeIds = first.types.map((t) => t.id);
  const [day, setDay] = useState(first.day);
  const [start, setStart] = useState(first.start_time);
  const [end, setEnd] = useState(first.end_time);
  const usual = slots.some((s) => s.start === start && s.end === end);
  const [other, setOther] = useState(!usual);
  const [capacity, setCapacity] = useState(first.capacity);
  const [typeIds, setTypeIds] = useState(firstTypeIds);
  const [notes, setNotes] = useState(first.notes ?? "");
  const changed =
    day !== first.day ||
    start !== first.start_time ||
    end !== first.end_time ||
    capacity !== first.capacity ||
    notes !== (first.notes ?? "") ||
    typeIds.join() !== firstTypeIds.join();

  const slotKey = (s: { start: string; end: string }) => `${s.start}–${s.end}`;

  function save() {
    void run(async () => {
      const body = {
        day,
        start_time: start.trim(),
        end_time: end.trim(),
        capacity: String(capacity),
        notes: notes.trim(),
        class_type_ids: typeIds,
      };
      if (lesson) {
        await api(`/api/admin/sessions/${lesson.id}`, { method: "PATCH", body });
        goBack();
        showToast("Το μάθημα αποθηκεύτηκε.");
        return;
      }
      const made = await api<{ id: string; day: string }>("/api/admin/sessions", { body });
      goBack();
      showToast(`Το μάθημα προστέθηκε, ${weekdayName(made.day)} ${dayMonth(made.day)}.`);
    });
  }

  return (
    <SettingsForm bottomOffset={ROOM_FOR_BUTTON}>
      <FormHeader
        title={lesson ? "Επεξεργασία μαθήματος" : "Νέο μάθημα"}
        pending={pending}
        keep={changed}
        save={{
          onPress: save,
          disabled: typeIds.length === 0 || start.trim() === "" || end.trim() === "",
        }}
      />

      <DateField label="Ημέρα" value={day} onChange={setDay} error={errorFor("day")} />

      <View style={styles.block}>
        <SectionTitle>Ώρα</SectionTitle>
        <FilterChips
          options={[
            ...slots.map((s) => ({ key: slotKey(s), label: slotKey(s) })),
            { key: OTHER_TIME, label: "Άλλη ώρα" },
          ]}
          value={other ? OTHER_TIME : slotKey({ start, end })}
          onChange={(key) => {
            const slot = slots.find((s) => slotKey(s) === key);
            setOther(!slot);
            if (!slot) return;
            setStart(slot.start);
            setEnd(slot.end);
          }}
        />
        {other && (
          <View style={styles.times}>
            <View style={styles.grow}>
              <TextField
                label="Έναρξη"
                placeholder="18:30"
                value={start}
                onChangeText={setStart}
                maxLength={5}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={styles.grow}>
              <TextField
                label="Λήξη"
                placeholder="19:30"
                value={end}
                onChangeText={setEnd}
                maxLength={5}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        )}
        <Note error={errorFor("start_time") ?? errorFor("end_time")}>
          {usual
            ? "Οι συνηθισμένες ώρες του γυμναστηρίου."
            : "Εκτός των συνηθισμένων ωρών. Επιτρέπεται, αν αλλάξει το ωράριο."}
        </Note>
      </View>

      <Section title="Θέσεις">
        <StepperRow label="Χωρητικότητα" value={capacity} onChange={setCapacity} min={1} />
      </Section>

      <View style={styles.block}>
        <SectionTitle>Τύποι μαθήματος</SectionTitle>
        <View style={styles.types}>
          {types.map((t) => {
            const on = typeIds.includes(t.id);
            return (
              <Chip
                key={t.id}
                label={t.name}
                on={on}
                checkbox
                before={<TypeIcon type={t} onPrimary={on} />}
                onPress={() =>
                  setTypeIds((ids) => (on ? ids.filter((x) => x !== t.id) : [...ids, t.id]))
                }
              />
            );
          })}
        </View>
        <Note error={errorFor("class_type_ids")}>
          {types.length === 0
            ? "Δεν υπάρχουν ακόμη τύποι μαθημάτων. Πρόσθεσε έναν από τον υπολογιστή."
            : "Διάλεξε όσους καλύπτει το μάθημα, π.χ. Lower strength και Metcon."}
        </Note>
      </View>

      <TextField
        label="Σημείωση (προαιρετική)"
        placeholder="Εμφανίζεται μαζί με το μάθημα."
        value={notes}
        onChangeText={setNotes}
        maxLength={2000}
      />

      <FormMessage error={error} />
    </SettingsForm>
  );
}

/** A grey hint under part of the form, or in its place the server's `error` for that part, in red. */
function Note({ error, children }: { error: string | null; children: string }) {
  const colors = useColors();
  return (
    <Text
      accessibilityRole={error ? "alert" : undefined}
      style={[
        typography.footnote,
        styles.note,
        error ? { color: colors.destructive, fontWeight: "600" } : { color: colors.textMuted },
      ]}
    >
      {error ?? children}
    </Text>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
  note: { paddingHorizontal: spacing.lg, lineHeight: 18 },
  grow: { flex: 1 },
  times: { flexDirection: "row", gap: spacing.md },
  types: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
